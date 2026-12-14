import assert from 'node:assert/strict'
import * as T from 'three'
import { makeLens } from '../src/explore/lens.js'
import { instruments, toolState } from '../src/explore/instruments.js'
import { destination, start } from '../src/explore/layout.js'
const label = { textContent:'' }
const marker = { hidden:true, style:{}, setAttribute(k,v){ this[k]=v },
  querySelector(selector){ assert.equal(selector,'.walk-marker-name'); return label } }
const camera = new T.PerspectiveCamera(60,1,.045,99)
const point = new T.Vector3()
let transitions=0
for (const [w,h] of [[320,648],[390,844],[768,1024],[1363,936],[844,390]]) {
  camera.aspect=w/h
  camera.fov=camera.aspect<.96 ? 79 : 66
  camera.updateProjectionMatrix()
  for (const reduced of [true,false]) {
    const lens=makeLens(camera,reduced,marker)
    for(const [i,choices] of instruments.entries()) {
      const pose=destination(i)
      function setCamera() {
        camera.position.set(pose.x,1.533,pose.z)
        camera.rotation.set(pose.pitch,-pose.yaw,0,'YXZ')
        lens.apply(.033)
        camera.updateMatrixWorld()
        lens.track(i,pose)
      }
      setCamera()
      assert.equal(lens.near?.i,i,'No target for stop '+i+' at '+w+'x'+h)
      assert.equal(marker.hidden,false)
      assert.match(marker['aria-label'], /^Inspect /)
      assert.equal(label.textContent, marker['aria-label'], 'Touch label names the same instrument')
      const q=camera.quaternion.clone(), p=camera.position.clone()
      for(const item of choices){
        lens.focus(item)
        assert.equal(marker.hidden,true)
        assert.equal(lens.near,null)
        assert.equal(lens.moving,!reduced)
        for(let frame=0;frame<16;frame++)setCamera()
        assert.equal(lens.moving,false)
        point.set(item.x,item.y,item.z).project(camera)
        assert.ok(Math.abs(point.x)<.01 && point.y>0 && point.y<.41 && point.z<1, item.name+' focus')
        assert.equal(toolState(item).fromWalk,true)
        transitions++
      }
      lens.focus(null)
      for(let frame=0;frame<16;frame++)setCamera()
      assert.ok(camera.position.distanceTo(p)<1e-7)
      assert.ok(camera.quaternion.angleTo(q)<1e-6)
      assert.equal(lens.near?.i,i)
    }
    lens.track(-1,start)
    assert.equal(lens.near,null)
    assert.equal(marker.hidden,true)
  }
}
assert.deepEqual(toolState(undefined), {fromWalk:true})
assert.deepEqual(toolState(instruments[2][1],new Date(2026,11,31)).railwaySchedule,{date:'2027-01-01',time:'09:00'})
assert.deepEqual(instruments[3].map(i=>toolState(i).railwayExport.format),['txt','json','csv'])
console.log('PASS:',transitions,'object camera inspections across five viewports, normal/reduced, all seven route presets, same-pose return and projected markers')
