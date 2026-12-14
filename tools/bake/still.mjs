import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { writeFileSync,readFileSync,mkdirSync } from 'node:fs'
import * as T from 'three'
const require=createRequire(import.meta.url)
const { createCanvas, Image,loadImage }=require('@napi-rs/canvas')
globalThis.document={createElement:()=>createCanvas(8,8)}
globalThis.Image=class extends Image {
 set src(url) {
   if(!url.startsWith('/rail/amber.jpg?'))throw Error('Unexpected atlas request: '+url)
   super.src=readFileSync('public/rail/amber.jpg')
 }
}
globalThis.self=globalThis
globalThis.ProgressEvent=class {constructor(type,opts){this.type=type;Object.assign(this,opts)}}
globalThis.createImageBitmap = async blob => loadImage(Buffer.from(await blob.arrayBuffer()))
const fetchNormal=globalThis.fetch
globalThis.fetch=(request,options)=>{
  const url=typeof request==='string'?request:request.url
  if(url.startsWith('blob:'))return fetchNormal(request,options)
  if(url.includes('conductor-mobile.glb'))return Promise.resolve(new Response(readFileSync('public/rail/conductor-mobile.glb')))
  if(url.includes('plant-low.glb'))return Promise.resolve(new Response(readFileSync('public/rail/plant-low.glb')))
  throw Error('Unexpected request in offline proof: '+url)
}
const oldRequest=globalThis.Request
globalThis.Request=class extends oldRequest {
 constructor(url,opts){super(typeof url==='string' && url.startsWith('/')?'http://localhost'+url:url,opts)}
}
const result=await build({stdin:{contents:"export * from './src/explore/world';export * from './src/explore/doors';export * from './src/explore/layout';export * from './src/explore/painter'",resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false,external:['three']})
const entry={exports:{}}
new Function('require','module',result.outputFiles[0].text)(require,entry)
const {makeWorld,software,destination}=entry.exports
const world=makeWorld()
const canvas=createCanvas(1024,640)
canvas.dataset={}
const camera=new T.PerspectiveCamera(66,1.6,.045,99)
let ready
const wait=new Promise(r=>{ready=r})
const paint=software(canvas,world,ready)
let timeout
await Promise.race([wait,new Promise(r=>{ timeout=setTimeout(r,120000) })])
clearTimeout(timeout)
if(!canvas.dataset.bake)throw Error('Irradiance atlas failed to load')
console.log(world.charts)
function frame(camera,moving=false){
  const clip=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const g of world.groups) {
    const bounds=g.door?g.bounds.clone().applyMatrix4(g.matrix):g.bounds
    g.visible=(!g.actor || !!g.door) && clip.intersectsBox(bounds) && bounds.distanceToPoint(camera.position)<g.range*.85
      && (!g.door || entry.exports.doorVisible(g.door,camera.position,true,moving))
  }
}
const destinationDir=process.env.STILL_DIR || 'qa'
mkdirSync(destinationDir,{recursive:true})
for(let i of (process.argv.length>2?process.argv.slice(2).map(Number):[-1,1,6,7])){
 const doors=entry.exports.doorController(world)
 let p=destination(i>7?-1:i)
 if(i===12)p={x:-3.61,z:6.63,yaw:-.363,pitch:-.065}
 if(i===9)p={x:-2.73,z:-.095,yaw:.05,pitch:-.238}
 const phone = i === 15 || i===18
 const w=phone?390:788, h=phone?844:492
 paint.resize(w,h,i===18?Math.sqrt(69000/(w*h)):1)
 camera.aspect=w/h
 camera.fov=phone?79:66
 camera.updateProjectionMatrix()
 if(i===13||i===14||i===16)p={x:i===16?2.19:-5.84,z:4.43,yaw:0,pitch:-.114}
 if(i===17)p={x:-5.57,z:2.13,yaw:-.61,pitch:-.124}
 camera.position.set(p.x,1.533,p.z)
 camera.rotation.set(p.pitch,-p.yaw,0,'YXZ')
 camera.updateMatrixWorld()
 doors.advance(p,camera.position,1)
 if(i===14) {if(!doors.open)doors.toggle();doors.advance(p,camera.position,.25)}
 frame(camera,i===14||i===18)
 if(i===10||i===11||i===12){
    const pose={arm:2.4,matrix:new T.Matrix4().makeRotationY(-p.yaw).setPosition(p.x,0,p.z),step:i===11?1:0,gait:1.04,sim:1}
    camera.position.set(p.x-Math.sin(p.yaw)*2.4,2.116,p.z+Math.cos(p.yaw)*2.4)
    camera.rotation.set(p.pitch-.314,-p.yaw,0,'YXZ')
    camera.updateMatrixWorld()
    doors.advance(p,camera.position,1)
    frame(camera)
    paint.draw(camera,world.groups,pose)
    for(let a=0;a<25&&!canvas.dataset.character;a++)await new Promise(r=>setTimeout(r,100))
    paint.draw(camera,world.groups,pose)
    console.log('Rig',canvas.dataset)
  }else paint.draw(camera,world.groups)
 writeFileSync(destinationDir+'/cinema-'+i+'.png',canvas.toBuffer('image/png'))
}
