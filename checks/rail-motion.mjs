import assert from 'node:assert/strict';
import { autoRide, railContext, rideResolution } from '../src/components/railMotion.js';

// No GPU vendor string, core count, or available-memory API required.
assert.equal(autoRide(true, false, undefined), true);
assert.equal(autoRide(true, true, undefined), false);
assert.equal(autoRide(false, false, undefined), false);
assert.equal(autoRide(true, false, { saveData: true }), false);

for (const rejection of ['null', 'throw']) {
  const calls = [];
  const gl = {};
  const canvas = { getContext(type, options) {
    assert.equal(type, 'webgl2');
    calls.push(options);
    if (!options.antialias) return gl;
    if (rejection === 'throw') throw Error('Unavailable');
    return null;
  } };
  assert.equal(railContext(canvas), gl);
  assert.deepEqual(calls.map(c => c.antialias), [true, false]);
  assert.equal(calls[0].powerPreference, 'default');
}
assert.equal(railContext({ getContext: () => null }), null);
assert.equal(railContext({ getContext: () => ({ isContextLost: () => true }) }), null);
assert.equal(railContext({ getContext() { throw Error('No context'); } }), null);
assert.equal(railContext({ getContext: (_, opts) => !opts.antialias }, true), true);

const quality = rideResolution(1440, 900, 2, false);
assert.equal(quality(false), 1.5);
assert.equal(quality(true, 180), 1.5);
for (let i = 0; i < 100; i++) assert.equal(quality(true, 16), 1.5);
for (let i = 0; i < 7; i++) assert.equal(quality(true, 55), 1.5);
assert.ok(quality(true, 55) < 1.5);
for (let i = 0; i < 80; i++) assert.ok(quality(true, 55) >= .75);
assert.equal(quality(false), 1.5);
assert.equal(rideResolution(3840, 2160, 2, false)(false), 1);
assert.ok(rideResolution(1920, 1080, 2, true)(false) < .7);
console.log('PASS ride opt-outs, missing capabilities, context retry, pressure & native settling');
