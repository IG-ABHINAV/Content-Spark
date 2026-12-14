import assert from 'node:assert/strict'
import * as T from 'three'
import { doorController, doorVisible, installDoors, doorZ, thresholds } from '../src/explore/doors.js'
import { start } from '../src/explore/layout.js'

function mockWorld() {
  const groups = []
  for (const i of [0,1]) for(const side of [-1,1]) for(const kind of ['base','travel','trim']) {
    groups.push({actor:'gate:'+i+':'+side+':'+kind, matrix:new T.Matrix4()})
  }
  return installDoors({groups})
}
const world=mockWorld()
const doors=doorController(world)
function width(i) {
  const centres = world.groups.filter(g=>g.door.index===i&&!g.door.trim&&!g.door.travel).map(g=>g.matrix.elements[12])
  assert.equal(centres.length,2)
  return Math.abs(centres[1]-centres[0])-.784
}
doors.advance(start,start,1)
assert.equal(doors.focus,1)
assert.ok(doors.toggle())
doors.advance(start,start,.22)
assert.ok(width(1)>.4&&width(1)<1)
doors.advance(start,start,.34)
assert.ok(width(1)>1.60)
assert.ok(doors.toggle())
doors.advance(start,start,1)
assert.ok(Math.abs(width(1))<.001)

for (const [i,x] of thresholds.entries()) {
  const pose={x,z:6.45,yaw:0,pitch:0}
  doors.advance(pose,pose,1)
  assert.equal(doors.focus,i)
  for(let j=0;j<18;j++){
    pose.z-=.084*4.83
    doors.advance(pose,pose,.084)
    if(Math.abs(pose.z-doorZ)<.49) {
      assert.ok(width(i)>1.60)
      assert.ok(!doors.toggle())
    }
  }
  pose.z=6.45
  pose.yaw=Math.PI
  doors.advance(pose,{x,z:doorZ},1)
  assert.ok(width(i)>1.60,'trailing camera holds aperture')
  doors.advance(pose,pose,1)
  assert.ok(width(i)<.01,'automatic departure')
  const close={x,z:doorZ}
  for(const moving of [true,false])for(const low of [true,false]){
    const visible=world.groups.filter(g=>g.door.index===i && doorVisible(g.door,close,low,moving))
    assert.equal(visible.length,low&&moving?2:4)
    assert.equal(visible.every(g=>g.door.travel),low&&moving)
  }
  const distant={x,z:14}
  assert.equal(world.groups.filter(g=>g.door.index===i&&doorVisible(g.door,distant,false,false)).length,2)
}
const instant=doorController(world,true)
instant.advance(start,start,0)
instant.toggle()
instant.advance(start,start,0)
assert.ok(width(1)>1.60)
assert.equal(instant.moving,false)
console.log('Passed: 4 apertures, manual reversal, sprint, trailing camera, idle closure, near/far/moving LOD, reduced motion.')
