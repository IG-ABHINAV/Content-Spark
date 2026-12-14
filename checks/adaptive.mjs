import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { PerspectiveCamera } from 'three'
import { budget, initialRatio } from '../src/explore/craft.js'
import { spanBounds, spanFrustum } from '../src/explore/spans.js'
import { bakeId } from '../src/explore/bake-id.js'
const sizes=[[320,648],[390,844],[844,390],[768,1024],[1440,900],[3840,2160]]
for(const [w,h] of sizes) {
  const fine=initialRatio(w,h,3,false)
  const light=initialRatio(w,h,3,true)
  assert.equal(fine,Math.min(1.65,Math.sqrt(1960000/(w*h))))
  assert.ok(Math.ceil(light*light*w*h)<900002)
  assert.ok(light<=fine)
  console.log('raster',w,h,'light',Math.floor(w*light),Math.floor(h*light),'fine',Math.floor(w*fine),Math.floor(h*fine))
}
assert.equal(budget(8,8),2)
assert.equal(budget(2,8),0)
assert.equal(budget(12,12,true),0)
const lite=readFileSync('public/rail/amber-lite.webp')
assert.equal(lite.subarray(8,12).toString(),'WEBP')
assert.ok(lite.byteLength<readFileSync('public/rail/amber.jpg').byteLength*.6)
const src=await build({entryPoints:['src/explore/finish.js'],platform:'node',bundle:true,write:false,format:'cjs',external:['three']})
const mod={exports:{}}
new Function('require','module',src.outputFiles[0].text)(createRequire(import.meta.url),mod)
let image
globalThis.Image=class {constructor(){image=this}}
for(const [memory,saveData,ext] of [[2,false,'webp'],[8,true,'webp'],[8,false,'jpg']]) {
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{deviceMemory:memory,connection:{saveData}}})
  let decoded=0
  const cancel=mod.exports.loadLight({charts:{stamp:bakeId}},()=>decoded++)
  assert.ok(image.src.includes('.'+ext+'?'))
  if(ext==='webp')image.onerror()
  assert.ok(image.src.includes('.jpg?'))
  image.width=image.height=2048; image.onload(); assert.equal(decoded,1)
  cancel(); assert.equal(image.onload,null); assert.equal(image.onerror,null)
}
const camera=new PerspectiveCamera(), planes=spanFrustum(), points=new Float32Array(49*9)
let seed=73
function next(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
let rejected=0, accepted=0
for(const [w,h] of sizes)for(let n=0;n<160;n++){
  camera.position.set(10*next()-5,1.533,11*next()-5)
  camera.rotation.set(next()*2-1,next()*6.28,0,'YXZ')
  camera.updateMatrixWorld()
  const e=camera.matrixWorldInverse.elements, top=Math.tan((w/h<.96?79:66)*Math.PI/360),left=w/h*top
  planes.set(e,left,top)
  const center=[next()*30-15,next()*6-2,next()*20-10]
  for(let j=0;j<points.length;j++)points[j]=center[j%3]+next()*2-1
  const boxes=spanBounds(points)
  for(const j of [0,6]){
    const skipped=planes.outside(boxes,j)
    if(!skipped){accepted++;continue}
    rejected++
    for(let t=j?432:0;t<(j?441:432);t+=9){
      let common=31
      for(let k=t;k<t+9;k+=3){
        const x=points[k],y=points[k+1],z=points[k+2]
        const u=x*e[0]+y*e[4]+z*e[8]+e[12]
        const v=x*e[1]+y*e[5]+z*e[9]+e[13]
        const d=-(x*e[2]+y*e[6]+z*e[10]+e[14])
        common &= (d<=.045?1:0)|(u<-left*d?2:0)|(u>left*d?4:0)|(v<-top*d?8:0)|(v>top*d?16:0)
      }
      assert.notEqual(common,0,'visible or clipping triangle rejected')
    }
  }
}
assert.ok(rejected>0&&accepted>0)
console.log('PASS full and low raster budgets, WebP→JPEG fallback, six camera profiles:',rejected,'rejected spans,',accepted,'retained')
