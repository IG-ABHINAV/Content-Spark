// Optional CPU regression: node checks/paired-painter.mjs path/to/previous-release
// Needs @napi-rs/canvas available through NODE_PATH; operates completely offline.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { build } from 'esbuild'
import { setTimeout as wait } from 'node:timers/promises'
const require = createRequire(import.meta.url)
const T = require('three')
const { createCanvas, Image } = require('@napi-rs/canvas')
const load = async root => {
  const js = await build({ stdin:{ contents:["painter","world","layout","doors"].map(id=>"export * from './src/explore/"+id+".js'").join(';'), resolveDir:root },
    bundle:true, write:false, platform:'node', format:'cjs', external:['three'], nodePaths:[resolve('node_modules')] })
  const entry={exports:{}}
  new Function('module','require',js.outputFiles[0].text)(entry,require)
  return entry.exports
}
globalThis.document = {createElement:()=>createCanvas(2,2)}
globalThis.Image = class extends Image {
  set src(path) { assert.ok(path.startsWith('/rail/amber.jpg?')); super.src=readFileSync('public/rail/amber.jpg') }
}
// Retain the unstreamed plant proxies in both runs to isolate static cost.
globalThis.fetch = () => new Promise(()=>{})
const old = await load(resolve(process.argv[2]))
const next = await load(process.cwd())
const world = next.makeWorld()
const frames=[]
let loaded=0
for (const renderer of [old,next]) {
  const canvas=createCanvas(2,2)
  canvas.dataset={}
  const painter=renderer.software(canvas,world,()=>{loaded++})
  frames.push({canvas,painter})
}
while(loaded<2) await wait(15)
const camera=new T.PerspectiveCamera(67,1,.045,99), frustum=new T.Frustum(), clip=new T.Matrix4(), box=new T.Box3()
const doors=next.doorController(world,true)
const sum=p=>p.reduce((a,b)=>a+b,0)
const pct=(a,p=.5)=>Math.round(a.slice().sort((a,b)=>a-b)[Math.ceil(a.length*p)-1]*100)/100
const results=[]
const setpose=(pose,budget)=>{
  camera.position.set(pose.x,1.533,pose.z)
  camera.rotation.set(pose.pitch,-pose.yaw,0,'YXZ')
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  doors.advance(pose,camera.position,.1)
  let count=0
  for (const g of world.groups) {
    g.visible=false
    if(g.actor==='local')g.matrix.makeTranslation(-7,0,-20.5)
    else if(g.actor&&!g.door)continue
    if(g.door&&!next.doorVisible(g.door,camera.position,true,!!budget))continue
    const bounds=g.actor ? box.copy(g.bounds).applyMatrix4(g.matrix) : g.bounds
    const fixture=!g.actor && g.range<=15
    const reach=g.range*(budget&&fixture ? budget<=69000?.36:.55 : .85)
    g.visible=frustum.intersectsBox(bounds)&&bounds.distanceToPoint(camera.position)<=reach
    if(g.visible)count+=g.geometry.attributes.position.count/3
  }
  return count
}
const digest=canvas=>createHash('sha256').update(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data).digest('hex')
for(const [w,h] of [[390,844],[320,648],[844,390],[768,1024],[1440,900]]) {
  camera.aspect=w/h
  camera.fov=camera.aspect<.96 ?79:66
  camera.updateProjectionMatrix()
  const samples=[]
  for(let i=0;i<14;i++) {
    const budget=i<6?118000:i<13?69000:0
    if(i===0||i===6||!budget)for(const {painter} of frames)painter.resize(w,h,budget?Math.sqrt(budget/(w*h)):1)
    const t=i<10?i/9:0
    const pose=i<10 ? {x:-6.58+t*.82,z:6.45-t*6.3,yaw:.1315+t*.41,pitch:-.065-t*.075} : next.destination([3,5,6,1][i-10])
    const before=setpose(pose,budget)
    const times=[]
    for(const f of i%2?[1,0]:[0,1]){
      const start=performance.now(), cpu=process.cpuUsage()
      frames[f].painter.draw(camera,world.groups)
      const used=process.cpuUsage(cpu)
      times[f]=[performance.now()-start,(used.user+used.system)/1000]
    }
    assert.equal(digest(frames[0].canvas),digest(frames[1].canvas),'render difference: '+w+' frame '+i)
    const {submitted,rejected}=frames[1].painter.metrics
    assert.equal(submitted+rejected,before)
    const item=[before,submitted,...times.flat()]
    samples.push(item); results.push(item)
  }
  console.log(w+'x'+h,samples.length+' identical frames, medians [raw triangles, processed triangles, old wall, old cpu, new wall, new cpu]',samples[0].map((_,i)=>pct(samples.map(s=>s[i]))))
}
for(const {painter} of frames)painter.dispose()
console.log('TOTAL',results.length,'rejected %',(100-100*sum(results.map(s=>s[1]))/sum(results.map(s=>s[0]))).toFixed(1))
console.log('p50/p95',results[0].map((_,i)=>[pct(results.map(s=>s[i])),pct(results.map(s=>s[i]),.95)]))
console.log('paired cpu change %',pct(results.map(s=>(s[5]/s[3]-1)*100)))
