import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { lampShell, tierSize } from '../../src/explore/craft.js'

const result = await build({
  entryPoints: ['src/explore/world.js'], platform: 'node', write: false, bundle: true, format: 'cjs', external: ['three'],
})
const entry = { exports: {} }
new Function('module', 'require', result.outputFiles[0].text)(entry, createRequire(import.meta.url))
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({
      createImageData: (w,h) => ({ data: new Uint8ClampedArray(w*h*4) }),
    }, { get: (o,k) => o[k] || (() => {}) }) }) }
const data=[]
const { groups, charts, lamps } = entry.exports.makeWorld(({ geometry,t,quad,a,b,w,h }) => {
  const { position, normal, alloy } = geometry.attributes
  const i=t*9
  data.push(...position.array.subarray(i,i+9),...normal.array.subarray(i,i+3), alloy.array[i/3],quad,a,b,w,h)
})
console.log(charts,'samples:',data.length/18,'lamps:',lamps)
assert(charts.used <= 2048, 'Reduce density for distant props before baking')
const root = process.argv[2] || '/tmp/spark-bake'
writeFileSync(root+'.src',Buffer.from(new Float32Array(data).buffer))
writeFileSync(root+'.stamp',String(charts.stamp))
const { points, indices } = lampShell(...tierSize.master)
assert(points.every(Number.isFinite))
assert(indices.every(i=>i>=0 && i<points.length/3))
writeFileSync(root+'.master.positions',Buffer.from(points.buffer))
writeFileSync(root+'.master.indices',Buffer.from(indices.buffer))
console.log('Fluted lamp authoring master',indices.length/3,'triangles')
