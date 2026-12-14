import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextRailTree, railChoice, tracksidePilot } from '../src/components/railTree.js';

for (const variant of ['spruce', 'pine']) {
  const data = readFileSync('public/rail/rail-' + variant + '.glb');
  assert.equal(data.readUInt32LE(0), 0x46546c67);
  assert.equal(data.readUInt32LE(4), 2);
  assert.equal(data.readUInt32LE(8), data.length);
  assert.ok(data.length < 160 * 1024);
  const doc = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)));
  assert.ok(doc.asset.copyright.includes('SamG-Coder'));
  assert.ok(doc.buffers.every(b => !b.uri));
  assert.ok(doc.images.every(i => i.bufferView != null && !i.uri));
  const parts = doc.meshes.flatMap(m => m.primitives);
  const triangles = parts.reduce((n, part) => n + doc.accessors[part.indices].count / 3, 0);
  assert.ok(triangles > 0 && triangles <= 2600);
  for (const part of parts) {
    const { min, max } = doc.accessors[part.attributes.POSITION];
    assert.ok(min[1] >= -0.01 && max[1] <= 2.41);
    for (const axis of [0, 2]) assert.ok(max[axis] - min[axis] <= 1.5);
  }
  console.log(variant, data.length, 'bytes', triangles, 'triangles');
}

const query = '?keep=yes&rail-tree=spruce';
assert.equal(railChoice('/', query, {}), 'spruce');
assert.equal(railChoice('/export', query, {}), null);
for (const search of ['', '?rail-tree=no', '?rail-tree=constructor', '?rail-tree=../other']) {
  assert.equal(railChoice('/', search, {}), null);
}
for (const device of [{ connection: { saveData: true } }, { connection: { effectiveType: '2g' } },
  { deviceMemory: 2 }, { hardwareConcurrency: 2 }]) assert.equal(railChoice('/', query, device), null);
assert.equal(nextRailTree(query, 'spruce'), '?keep=yes&rail-tree=pine');
assert.equal(nextRailTree(query, 'pine'), '?keep=yes&rail-tree=off');
assert.equal(nextRailTree(query, 'off'), query);

const visible = new Set();
const original = { visible: true, parent: { add: t => visible.add(t) }, position: {} };
const jobs = [];
let status, closed = 0, refreshed = 0;
const model = () => ({
  position: { copy: pos => assert.equal(pos, original.position) },
  traverse(fn) {
    fn({ isMesh: true, geometry: { dispose() {} },
      material: { map: { image: { close() { closed++; } }, dispose() {} }, dispose() {} } });
  },
  removeFromParent() { visible.delete(this); },
});
const pilot = tracksidePilot(original, () => refreshed++, state => { status = state; },
  (key, signal) => new Promise((resolve, reject) => jobs.push({ key, signal, resolve, reject })));
const tick = async () => new Promise(resolve => setImmediate(resolve));
pilot.select('spruce');
pilot.select('spruce');
assert.equal(jobs.length, 1);
assert.equal(status, 'loading');
assert.equal(original.visible, true);
pilot.select('pine');
assert.equal(jobs[0].signal.aborted, true);
jobs[1].resolve(model());
await tick();
assert.equal(status, 'pine');
assert.equal(original.visible, false);
jobs[0].resolve(model()); // late decoder must not replace the current tree
await tick();
assert.equal(closed, 1);
assert.equal(visible.size, 1);
assert.equal(status, 'pine');
pilot.select('off');
assert.equal(visible.size, 0);
assert.equal(original.visible, true);
pilot.select('spruce');
jobs[2].reject(new Error('missing'));
await tick();
assert.equal(status, 'failed');
assert.equal(original.visible, true);
pilot.select('pine');
pilot.dispose();
jobs[3].resolve(model());
await tick();
assert.equal(visible.size, 0);
assert.equal(closed, 3);
assert.equal(refreshed, 3);
console.log('Passed: opt-in, constrained devices, native GLBs, race, restore, failure and teardown.');
