import assert from 'node:assert/strict'
import { bakeId } from '../src/explore/bake-id.js'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const result = await build({
  stdin: {
    contents: "export * from './src/explore/world.js';export * from './src/explore/layout.js'",
    resolveDir: fileURLToPath(new URL('../', import.meta.url)),
  },
  bundle: true, platform: 'node', write: false, format: 'cjs', external: ['three'],
})
const entry = { exports: {} }
new Function('module', 'require', result.outputFiles[0].text)(entry, createRequire(import.meta.url))
const { makeWorld, stops, blocked, destination, walk, currentStop } = entry.exports
let signs = 0
globalThis.document = {
  createElement: () => ({
    getContext: () => new Proxy({
      fillText() { signs++ },
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    }, { get: (obj, key) => obj[key] || (() => {}) }),
  }),
}
const { groups, walls, charts, pots } = makeWorld()
assert.equal(charts.stamp,bakeId,'The station layout changed: regenerate the light atlas')
assert.ok(charts.used<=2048)
assert.equal(pots.length,14)
for(const pot of pots)assert.ok(groups.some(group=>group.pot===pot))
console.log(charts)
assert.ok(signs < 48 && signs > 0)
for (let i = -1; i < stops.length; i++) {
  const position = destination(i)
  assert.equal(currentStop(position), i)
  assert.equal(blocked(walls, position.x, position.z), false)
}
const p = destination(-1)
for(let arm=.08;arm<2.471;arm+=.08)assert.equal(blocked(walls,p.x-Math.sin(p.yaw)*arm,p.z+Math.cos(p.yaw)*arm,.173),false,"Conductor needs clearance at spawn")
walk(walls, p, 7 * Math.sin(p.yaw), -7 * Math.cos(p.yaw))
assert.equal(currentStop(p), 1)
const q = destination(0)
q.z = 0
for (let i = 1; i < 4; i++) {
  walk(walls, q, 8, 0)
  assert.equal(currentStop(q), i)
}
walk(walls, q, 20, 0)
assert.equal(currentStop(q), 3, 'The closed end wall must stop the player')
for (let i = 4; i < stops.length; i++) {
  const s = stops[i]
  const side = Math.sign(s.z)
  const p = { x: s.x + (i === 7 ? .68 : 0), z: s.z - side * 4.16 }
  walk(walls, p, 0, side * 3)
  assert.equal(currentStop(p), i, s.name + ' needs a walkable entrance')
}
console.log({ signs, cells: groups.length, walls: walls.length,
  triangles: groups.reduce((total, group) => total + group.geometry.attributes.position.count / 3, 0) })
console.log('Passed: 9 start points, Draft boarding, four-car walk, end stop and four building entrances.')
