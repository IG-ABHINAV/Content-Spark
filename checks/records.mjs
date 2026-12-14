import assert from 'node:assert/strict';
import { readCollection, readList, writeSaved } from '../src/data/records.js';
import { requestDownload } from '../src/data/download.js';

const store = new Map();
globalThis.localStorage = {
  getItem(key) { return store.get(key) ?? null; },
  setItem(key, value) { store.set(key, value); },
};
const put = (key, value) => store.set(key, JSON.stringify(value));
assert.deepEqual(readList('contentHistory'), []);
assert.equal(readCollection('exportStats').value, null);
assert.equal(store.size, 0);

const stamp = '2026-01-01T00:00:00.000Z';
const good = { id: 'a', topic: 'Valid entry', createdAt: stamp, hashtags: ['#one'], titles: ['A'] };
put('contentHistory', [good]);
put('savedDrafts', [null, [], 8, '', { topic: {} }, good,
  { id: 'a', topic: { invalid: true }, titles: 'Title A\nTitle B', hashtags: '#one, #two #three', platform: {}, savedAt: {} },
  { title: 'Short title', hashtags: [null, '#four', {}], description: [], savedAt: Date.parse(stamp) }]);
put('bookmarkedTemplates', [1, 'custom-a', {}, null]);
put('scheduledPosts', [null, { title: 'Today', scheduledDate: {}, scheduledTime: null, status: {}, hashtags: '#test' }]);
put('customTemplates', [null, { template: null }, { name: [], template: { title: 'Recover', hashtags: '#one #two' } }]);
put('exportStats', { totalExports: 9, lastExport: { bad: true } });
const snapshot = [...store];
assert.equal(readCollection('contentHistory').damaged, false);
assert.equal(readCollection('savedDrafts').damaged, true);
const drafts = readList('savedDrafts');
assert.equal(drafts.length, 3);
assert.deepEqual(drafts[0], good);
assert.equal(new Set(drafts.map(d => d.id)).size, 3);
assert.deepEqual(drafts[1].titles, ['Title A', 'Title B']);
assert.deepEqual(drafts[1].hashtags, ['#one', '#two', '#three']);
assert.deepEqual(drafts[2].hashtags, ['#four']);
assert.equal(drafts[2].savedAt, stamp);
assert.deepEqual(readList('bookmarkedTemplates'), [1, 'custom-a']);
assert.equal(readList('customTemplates')[0].name, 'Recover');
assert.deepEqual(readList('customTemplates')[0].template.hashtags, ['#one', '#two']);
assert.equal(readList('scheduledPosts')[0].scheduledDate, '');
assert.equal(readCollection('exportStats').value.totalExports, 9);
assert.deepEqual(snapshot, [...store], 'reads must not rewrite storage');
writeSaved('savedDrafts', drafts.slice(0, 1));
assert.equal(store.get('savedDrafts'), new Map(snapshot).get('savedDrafts'));
assert.deepEqual(readList('savedDrafts'), [good]);
writeSaved('savedDrafts', []);
assert.deepEqual(readList('savedDrafts'), []);
assert.equal(store.get('savedDrafts'), new Map(snapshot).get('savedDrafts'));
store.set('spark:recovered:v1:savedDrafts', '{');
assert.throws(() => writeSaved('savedDrafts', [good]));
assert.equal(store.get('spark:recovered:v1:savedDrafts'), '{');
store.clear();
for (const bad of ['{', 'null', '"old"', '{}', '42', '[null]']) {
  store.clear();
  store.set('savedDrafts', bad);
  put('contentHistory', [good]);
  assert.deepEqual(readList('savedDrafts'), []);
  assert.deepEqual(readList('contentHistory'), [good]);
  writeSaved('savedDrafts', [good]);
  assert.equal(store.get('savedDrafts'), bad);
  assert.deepEqual(readList('savedDrafts'), [good]);
}
Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('Blocked'); } });
assert.deepEqual(readList('contentHistory'), []);
assert.equal(readCollection('savedDrafts').damaged, true);
assert.throws(() => writeSaved('savedDrafts', []));
assert.equal(requestDownload('test', 'text/plain', 'test.txt'), false);
console.log('PASS: cold, mixed, blocked, non-array, corrupt JSON, recovered edits, fallback download and untouched originals.');
