const MAX_REQUEST = 8192;
const MAX_RESPONSE = 65536;
const ACTIONS = Object.freeze({ post: 1200, ideas: 1400, topics: 180 });
const decoder = new TextDecoder('utf-8', { fatal: true });
const cache = new Map();
const genericHeaders = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
};
const json = (status, payload, extra) => new Response(JSON.stringify(payload), {
  status, headers: { ...genericHeaders, ...extra },
});

function decode(text) {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) throw Error('invalid encoding');
  return Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
}
function issuerFrom(env) {
  const team = env.ACCESS_TEAM_DOMAIN;
  if (!/^[a-z0-9][a-z0-9-]{0,62}\.cloudflareaccess\.com$/.test(team ?? '')) return null;
  return 'https://' + team;
}
function configured(env) {
  return Boolean(issuerFrom(env) && env.ACCESS_AUD && env.OWNER_EMAIL &&
    typeof env.GEMINI_API_KEY === 'string' && env.GEMINI_API_KEY.length > 0 &&
    /^[a-z0-9][a-z0-9._-]{1,80}$/i.test(env.GEMINI_MODEL ?? '') &&
    typeof env.AI_RATE_LIMITER?.limit === 'function');
}
async function boundedJSON(message, maxBytes) {
  const stated = message.headers.get('content-length');
  if (stated && Number(stated) > maxBytes) throw Error('too large');
  const reader = message.body?.getReader();
  if (!reader) throw Error('empty body');
  const parts = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw Error('too large');
    }
    parts.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.byteLength;
  }
  return JSON.parse(decoder.decode(bytes));
}

async function accessIdentity(request, env, fetcher) {
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token || token.length > 8192) return null;
  try {
    const segments = token.split('.');
    if (segments.length !== 3) return null;
    const [header, body, sig] = segments;
    const keyInfo = JSON.parse(decoder.decode(decode(header)));
    const claims = JSON.parse(decoder.decode(decode(body)));
    const issuer = issuerFrom(env);
    const now = Math.floor(Date.now() / 1000);
    if (!issuer || keyInfo.alg !== 'RS256' || typeof keyInfo.kid !== 'string' ||
      claims.iss !== issuer || !Array.isArray(claims.aud) || !claims.aud.includes(env.ACCESS_AUD) ||
      !Number.isSafeInteger(claims.exp) || claims.exp <= now ||
      !Number.isSafeInteger(claims.iat) || claims.iat > now + 60 ||
      (claims.nbf !== undefined && (!Number.isSafeInteger(claims.nbf) || claims.nbf > now)) ||
      typeof claims.email !== 'string' || claims.email.toLowerCase() !== env.OWNER_EMAIL.toLowerCase() ||
      typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 256) return null;
    let keys = cache.get(issuer);
    if (!keys || keys.expiry < Date.now()) {
      const res = await fetcher(issuer + '/cdn-cgi/access/certs', {
        signal: AbortSignal.timeout(3000), redirect: 'error',
      });
      if (!res.ok) return null;
      const decoded = await boundedJSON(res, 32768);
      if (!Array.isArray(decoded.keys)) return null;
      keys = { expiry: Date.now() + 300000, jwks: decoded.keys };
      if (cache.size >= 8) cache.clear();
      cache.set(issuer, keys);
    }
    const jwk = keys.jwks.find(k => k.kid === keyInfo.kid && k.kty === 'RSA' &&
      (k.alg === undefined || k.alg === 'RS256') && (k.use === undefined || k.use === 'sig'));
    if (!jwk) return null;
    const pk = await crypto.subtle.importKey('jwk', jwk, {
      name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256',
    }, false, ['verify']);
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', pk, decode(sig),
      new TextEncoder().encode(header + '.' + body));
    return valid ? claims.sub : null;
  } catch {
    return null;
  }
}

export function makeWorker(fetcher = globalThis.fetch) {
  return {
    async fetch(request, env) {
      const u = new URL(request.url);
      if (!u.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
      const status = u.pathname === '/api/ai/status';
      const connect = u.pathname === '/api/ai/connect';
      const generate = u.pathname === '/api/ai/generate';
      if (!status && !connect && !generate) return json(404, { error: 'not_found' });
      if (request.method !== (generate ? 'POST' : 'GET')) {
        return json(405, { error: 'method_not_allowed' }, { Allow: generate ? 'POST' : 'GET' });
      }
      if (!configured(env)) return json(503, { enabled: false, error: 'ai_not_configured' });
      if (generate && (request.headers.get('Origin') !== u.origin ||
        ![null, 'same-origin'].includes(request.headers.get('Sec-Fetch-Site')))) {
        return json(403, { error: 'origin_rejected' });
      }
      const owner = await accessIdentity(request, env, fetcher);
      if (!owner) return json(401, { enabled: false, error: 'sign_in_required' });
      if (status) return json(200, { enabled: true });
      if (connect) return new Response(null, {
        status: 303, headers: {
          'Cache-Control': 'private, no-store',
          Location: u.searchParams.get('next') === 'suggestions' ? '/suggestions' : '/generator',
        },
      });
      if (request.headers.get('Content-Type')?.split(';', 1)[0]?.trim().toLowerCase() !== 'application/json') {
        return json(415, { error: 'json_required' });
      }
      let data;
      try {
        data = await boundedJSON(request, MAX_REQUEST);
      } catch {
        return json(400, { error: 'invalid_or_oversized_body' });
      }
      if (!data || typeof data !== 'object' || Array.isArray(data) ||
        Object.keys(data).length !== 2 || !Object.hasOwn(ACTIONS, data.action) ||
        typeof data.prompt !== 'string' || !data.prompt.trim() || data.prompt.length > 6000) {
        return json(400, { error: 'invalid_payload' });
      }
      try {
        const { success } = await env.AI_RATE_LIMITER.limit({ key: 'owner:' + owner });
        if (!success) return json(429, { error: 'rate_limited' }, { 'Retry-After': '60' });
        const upstream = await fetcher(
          'https://generativelanguage.googleapis.com/v1beta/models/' +
            encodeURIComponent(env.GEMINI_MODEL) + ':generateContent',
          { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(12000),
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
            body: JSON.stringify({
              contents: [{ parts: [{ text: data.prompt }] }],
              generationConfig: { maxOutputTokens: ACTIONS[data.action] },
            }),
          },
        );
        if (!upstream.ok) return json(502, { error: 'generation_unavailable' });
        const reply = await boundedJSON(upstream, MAX_RESPONSE);
        const parts = reply.candidates?.[0]?.content?.parts;
        const value = Array.isArray(parts) ? parts.filter(p => p && p.thought !== true && typeof p.text === 'string')
          .map(p => p.text).join('\n').trim() : '';
        return value && value.length <= 24000
          ? json(200, { text: value })
          : json(502, { error: 'generation_unavailable' });
      } catch {
        return json(502, { error: 'generation_unavailable' });
      }
    },
  };
}

export default makeWorker();
