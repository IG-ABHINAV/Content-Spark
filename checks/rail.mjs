import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lampShell, tierSize, qualityLevel, budget } from '../src/explore/craft.js'
import { bakeId } from '../src/explore/bake-id.js'
const read = name => readFileSync(new URL('../public/rail/'+name, import.meta.url))
assert.ok(bakeId > 0)
assert.equal(read('amber.jpg').readUInt16BE(),0xffd8)
assert.ok(read('amber.jpg').length<1024*1024)
for(const id of ['conductor-mobile','conductor-near','plant-low','plant-near']){
  const glb = read(id+'.glb')
  assert.equal(glb.readUInt32LE(0),0x46546c67)
  assert.equal(glb.readUInt32LE(4),2)
  assert.equal(glb.readUInt32LE(8),glb.length)
  const doc=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
  if(id.startsWith('conductor')){
    for(const name of ['idle','walk'])assert.ok(doc.animations.find(c=>c.name===name))
    assert.ok(doc.skins.length && doc.skins[0].joints.length>=20)
  }
  assert.ok(doc.images.every(i=>i.bufferView!==undefined))
  const tris=doc.meshes.flatMap(mesh=>mesh.primitives).reduce((total,p)=>total+doc.accessors[p.indices].count/3,0)
  console.log(id,glb.length,'bytes',tris,'triangles')
}
assert.equal(budget(16,8,true),0)
assert.equal(budget(3,8),0)
assert.equal(budget(8,4),0)
assert.equal(budget(6,6),1)
assert.equal(budget(8,8),2)
assert.equal(qualityLevel(0,1,510,2),'silhouette')
assert.equal(qualityLevel(2,5,510,2),'silhouette')
assert.equal(qualityLevel(2,1,510,.65),'silhouette')
assert.equal(qualityLevel(1,2,120,1),'low')
assert.equal(qualityLevel(1,1,300,1),'standard')
assert.equal(qualityLevel(2,1,300,1),'high')
for(const [name,tier] of Object.entries(tierSize)){
  const mesh=lampShell(...tier)
  assert.equal(mesh.indices.length/3,tier[0]*tier[1]*2)
  assert.ok(mesh.points.every(Number.isFinite))
  assert.ok(mesh.indices.every(id=>id<mesh.points.length/3))
  console.log(name,mesh.indices.length/3,'triangles')
}
