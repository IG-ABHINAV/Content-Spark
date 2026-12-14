// Potted Plant 04, James Ray Cock, Poly Haven (CC0). One shared GLB;
// the station keeps its original lit proxy until the real mesh is decoded.
import * as T from 'three'
import { release, softwareKit } from './conductor'

export function garden(canvas,world,scene,tier,wake) {
  const frustum=new T.Frustum(), matrix=new T.Matrix4(), sphere=new T.Sphere()
  let started=false, asset, software, quit=false
  const low=!scene||tier<2
  const lod=low?'low':'near'
  const sites=world.pots.map(pot=>{
    const matrix=new T.Matrix4().makeScale(4*pot.s,4*pot.s,4*pot.s)
    matrix.setPosition(pot.x,.011,pot.z)
    return {pot,matrix}
  })
  async function load(){
    started=true
    try {
      const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
      if(quit)return
      const gltf=await new GLTFLoader().loadAsync('/rail/plant-'+lod+'.glb')
      if(quit){release(gltf);return}
      if(scene){
        for (const site of sites){
          const model=gltf.scene.clone()
          model.applyMatrix4(site.matrix)
          model.visible=false
          scene.add(model)
          site.model=model
        }
      } else {
        gltf.scene.updateMatrixWorld(true)
        software=softwareKit(gltf.scene)
        for(const part of software)part.update()
        for(const site of sites)site.parts=software.map(part=>({...part,matrix:site.matrix}))
      }
      asset=gltf
      canvas.dataset.planters=lod
      wake?.()
    }catch(error){
      if(!quit)console.warn('Keeping station planter proxies.',error)
    }
  }
  return {
    present(camera){
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      const draw=[]
      for(const site of sites){
        const {pot,model}=site
        sphere.center.set(pot.x,.54*pot.s,pot.z)
        sphere.radius=.72*pot.s
        const seen=frustum.intersectsSphere(sphere)&&sphere.distanceToPoint(camera.position)<(low?7:12)
        if(seen&&!started)load()
        pot.hidden=!!asset&&seen
        if(model)model.visible=pot.hidden
        else if(pot.hidden&&site.parts)draw.push(...site.parts)
      }
      return draw.length?draw:null
    },
    dispose(){
      quit=true
      for(const site of sites)if(site.model)scene.remove(site.model)
      if(asset)release(asset)
    },
  }
}
