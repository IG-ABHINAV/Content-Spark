/* global Buffer */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeWorker } from './index.js';

const team = 'example.cloudflareaccess.com';
const base = 'https://spark-unit.invalid';
const owner = 'owner@example.invalid';
const aud = 'spark-aud-fixture';
const mockKey = 'SYNTHETIC_MOCK_DO_NOT_USE';
const keys = await crypto.subtle.generateKey({
  name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256',
}, true, ['sign', 'verify']);
const key = { ...await crypto.subtle.exportKey('jwk', keys.publicKey), kid: 'test-known', alg: 'RS256', use: 'sig' };
async function jwt(overrides = {}, options = {}) {
  const b64 = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const parts = [b64({ alg: 'RS256', kid: 'test-known', ...options }), b64({
    iss: 'https://' + team, aud: [aud], exp: now + 900, iat: now,
    email: owner, sub: 'owner-test-id', ...overrides,
  })];
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', keys.privateKey, new TextEncoder().encode(parts.join('.')));
  return parts.join('.') + '.' + Buffer.from(sig).toString('base64url');
}
function fixture({ allow = true, throwUpstream = false, upstreamFail = false } = {}) {
  const calls = [];
  const env = {
    ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: aud, OWNER_EMAIL: owner, GEMINI_API_KEY: mockKey,
    GEMINI_MODEL: 'gemini-synthetic-fixture',
    AI_RATE_LIMITER: { limit: async ({ key }) => {
      assert.equal(key, 'owner:owner-test-id');
      return { success: allow };
    }},
    ASSETS: { fetch: async () => new Response('public 3D shell') },
  };
  const worker = makeWorker(async (url, opts) => {
    calls.push(url);
    if (url === 'https://' + team + '/cdn-cgi/access/certs') return Response.json({ keys: [key] });
    assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-synthetic-fixture:generateContent');
    assert.equal(opts.headers['x-goog-api-key'], mockKey);
    assert.equal(opts.redirect, 'error');
    assert.ok(opts.signal instanceof AbortSignal);
    if (throwUpstream) throw Error('opaque simulated provider error ' + mockKey);
    if (upstreamFail) return new Response('provider debug ' + mockKey, { status: 500 });
    const request = JSON.parse(opts.body);
    assert.ok([1200, 1400, 180].includes(request.generationConfig.maxOutputTokens));
    assert.equal(request.contents[0].parts[0].text, 'fixture topic');
    return Response.json({ candidates: [{ content: { parts: [{ text: 'mock result' }] } }] });
  });
  return { worker, env, calls };
}
function req(path, token, { method = 'GET', origin = base, payload, contentType = 'application/json' } = {}) {
  const headers = {};
  if (token) headers['Cf-Access-Jwt-Assertion'] = token;
  if (method === 'POST') Object.assign(headers, { Origin: origin, 'Content-Type': contentType });
  const body = payload === undefined ? undefined : JSON.stringify(payload);
  return new Request(base + path, { headers, method, body });
}

test('3D remains public and API is off with no Worker Secret', async () => {
  const { worker, env, calls } = fixture();
  assert.equal(await (await worker.fetch(req('/explore'), env)).text(), 'public 3D shell');
  assert.equal((await worker.fetch(req('/api/ai/status'), { ...env, GEMINI_API_KEY: '' })).status, 503);
  assert.equal(calls.length, 0);
});

test('anonymous and forged assertions cannot access AI', async () => {
  const { worker, env, calls } = fixture();
  assert.equal((await worker.fetch(req('/api/ai/status'), env)).status, 401);
  const signed = await jwt();
  const [h, p, s] = signed.split('.');
  const corrupted = [h, p, (s[0] === 'A' ? 'B' : 'A') + s.slice(1)].join('.');
  for (const t of [corrupted, await jwt({ email: 'other@example.invalid' }), await jwt({ aud: ['other'] }),
    await jwt({ exp: 0 }), await jwt({ iss: 'https://fake.cloudflareaccess.com' }),
    await jwt({}, { alg: 'none' })]) {
    assert.equal((await worker.fetch(req('/api/ai/status', t), env)).status, 401);
  }
  assert.ok(calls.every(u => u.includes('/cdn-cgi/access/certs')));
});

test('valid owner gets no-cache capability and a safe same-origin sign-in redirect', async () => {
  const { worker, env } = fixture(), t = await jwt();
  const response = await worker.fetch(req('/api/ai/status', t), env);
  assert.deepEqual(await response.json(), { enabled: true });
  assert.ok(response.headers.get('cache-control').includes('no-store'));
  const redirect = await worker.fetch(req('/api/ai/connect?next=https://evil.invalid', t), env);
  assert.equal(redirect.status, 303);
  assert.equal(redirect.headers.get('location'), '/generator');
});

test('owner Generator, Suggestions, and explicit topic hints use the private proxy', async () => {
  const { worker, env, calls } = fixture(), t = await jwt();
  for (const action of ['post', 'ideas', 'topics']) {
    const r = await worker.fetch(req('/api/ai/generate', t, {
      method: 'POST', payload: { action, prompt: 'fixture topic' },
    }), env);
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { text: 'mock result' });
  }
  assert.equal(calls.filter(u => u.includes('googleapis.com')).length, 3);
});

test('cross-origin, malformed, oversized, forbidden payload and non-POST never call Gemini', async () => {
  const { worker, env, calls } = fixture(), t = await jwt();
  const valid = { action: 'post', prompt: 'fixture topic' };
  for (const [opts, code] of [
    [{ method: 'GET' }, 405],
    [{ method: 'POST', origin: 'https://evil.invalid', payload: valid }, 403],
    [{ method: 'POST', payload: { ...valid, upstream: 'https://evil.invalid' } }, 400],
    [{ method: 'POST', payload: { action: 'constructor', prompt: valid.prompt } }, 400],
    [{ method: 'POST', payload: { action: 'post', prompt: 'z'.repeat(10000) } }, 400],
    [{ method: 'POST', payload: valid, contentType: 'text/plain' }, 415],
  ]) {
    assert.equal((await worker.fetch(req('/api/ai/generate', t, opts), env)).status, code);
  }
  assert.ok(calls.every(u => !u.includes('googleapis.com')));
});

test('rate cap blocks upstream; provider errors never expose secrets or details', async () => {
  const t = await jwt();
  const request = () => req('/api/ai/generate', t, {
    method: 'POST', payload: { action: 'post', prompt: 'fixture topic' },
  });
  const limited = fixture({ allow: false });
  assert.equal((await limited.worker.fetch(request(), limited.env)).status, 429);
  assert.ok(limited.calls.every(u => !u.includes('googleapis.com')));
  for (const config of [{ upstreamFail: true }, { throwUpstream: true }]) {
    const { worker, env } = fixture(config);
    const r = await worker.fetch(request(), env);
    assert.equal(r.status, 502);
    assert.deepEqual(await r.json(), { error: 'generation_unavailable' });
  }
});
