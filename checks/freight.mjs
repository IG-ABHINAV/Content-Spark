import { weighDraft, packFreight } from '../src/data/freight.js';
import { requestDownload } from '../src/data/download.js';

let count = 0;
function check(value, message) {
  if (!value) throw Error(message);
  count++;
}
function reject(fn) {
  try { fn(); } catch { count++; return; }
  throw Error('Invalid freight request accepted');
}
const empty = weighDraft('', 'youtube');
check(empty.used === 0 && empty.seconds === 0 && empty.words === 0, 'Empty copy');
const body = weighDraft('one two three four', 'linkedin');
check(body.words === 4 && body.seconds === 2 && body.characters === 18, 'Reading time');
check(weighDraft('a'.repeat(5000) + '😃', 'YouTube').overflow === 4, 'UTF-8, not JS string length');
check(weighDraft('a'.repeat(2199) + '😃', 'tiktok').overflow === 1, 'UTF-16 caption');
check(weighDraft('a'.repeat(2200), 'instagram').overflow === 0, 'At guide');
check(weighDraft('a'.repeat(3018), 'linkedin').overflow === 18, 'Exact excess');
check(weighDraft('a'.repeat(501), 'facebook').overflow === 1, 'Editorial goal');
check(weighDraft('a'.repeat(281), 'twitter').overflow === 1, 'X basic post');
check(weighDraft('https://example.com/a-long-link', 'X').used === 23, 'Link estimate');
check(weighDraft('汉😃', 'X').used === 4, 'Weighted text');
check(weighDraft('क', 'youtube').used === 3, 'Unicode');
check(weighDraft('one', '__proto__').limit === null, 'Unknown channel');

const rows = [
  { id: 77, topic: 'DO NOT PACK', description: 'Excluded' },
  { id: 77, topic: 'Two', type: 'draft', notes: 'PRIVATE', keywords: 'PRIVATE',
    titles: ['Safe title', { danger: 'PRIVATE' }], hashtags: ['#safe'], targetAudience: 'PRIVATE',
    description: '  =2+2, "hi"\nNext line', platform: 'youtube', internal: 'PRIVATE' },
  { id: 77, type: 'schedule', status: 'scheduled', dispatchDraftId: 77, notes: 'PRIVATE',
    title: 'Three', content: 'नमस्ते 🌼', scheduledDate: '2027-12-03', scheduledTime: '08:30' },
];
const before = JSON.stringify(rows);
for (const format of ['json', 'csv', 'txt']) {
  const file = packFreight(rows, [2, 1], format);
  check(!/PRIVATE|DO NOT PACK|Excluded|dispatchDraftId|"id"/.test(file.content), format + ' whitelist');
  check(file.content.includes('नमस्ते 🌼') && file.content.includes('08:30') &&
    file.content.includes('#safe') && file.content.indexOf('Three') < file.content.indexOf('Two'), format + ' order and text');
  if (format === 'json') check(JSON.parse(file.content)[1].description === rows[1].description, 'JSON fidelity');
  if (format === 'csv') check(file.content.includes("\"'  =2+2, \"\"hi\"\"\nNext line\""), 'CSV formula, quotes, newlines');
}
for (const v of ['=1', '+1','-1','@A1','\t=1','\u200b=1','＝1']) {
  check(packFreight([{ topic: v }], [0], 'csv').content.includes("\"'" + v + '"'), 'CSV guard');
}
check(JSON.stringify(rows) === before, 'Read-only');
for (const bad of [[], [0,0], [-1], [3], [1.1], ['0'], null]) reject(() => packFreight(rows, bad, 'json'));
reject(() => packFreight(rows, [1], 'html'));

if (typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
  const original = globalThis.document;
  const originalURL = globalThis.URL;
  let sent, clicked = false, removed = false;
  const fake = { download: '', click() { clicked = true; }, remove() { removed = true; } };
  const file = packFreight(rows, [1, 2], 'json');
  try {
    globalThis.document = { createElement: () => fake, body: { appendChild() {} } };
    globalThis.URL = { createObjectURL(blob) { sent = blob; return 'blob:freight'; } };
    check(requestDownload(file.content, file.mime, 'proof.json') && clicked && removed, 'Click and cleanup');
    check(await sent.text() === file.content && fake.download === 'proof.json', 'Exact requested bytes');
    globalThis.document = { createElement: () => ({ remove() {} }) };
    check(!requestDownload(file.content, file.mime, 'proof.json'), 'Blocked: offer manual copy');
  } finally {
    globalThis.URL = originalURL;
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
}
console.log('PASS: ' + count + ' draft and freight checks');
