import * as T from 'three'
// Adapted Microsoft Rocketbox/Rohit Biradar. The complete MIT notices are
// shipped next to the two LODs: /rail/character-license.txt.
export function release(gltf) {
  const textures = new Set()
  gltf.scene.traverse(o => {
    if (!o.isMesh) return
    o.geometry.dispose()
    for (const m of [o.material].flat()) {
      for (const tex of Object.values(m)) if (tex?.isTexture) textures.add(tex)
      m.dispose()
    }
    if(o.skeleton)o.skeleton.dispose()
  })
  for(const t of textures){ t.dispose();t.image?.close?.() }
}

// CPU skinning keeps the authored silhouette and actual walk cycle on the
// software path. Skin each unique vertex once; expand only at raster time.
export function softwareKit(root) {
  const parts=[], temp=new T.Vector3(), a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const keyLight=new T.Vector3(.7,.64,.38).normalize()
  root.traverse(obj=>{
    if(!obj.isMesh)return
    const {position,uv}=obj.geometry.attributes, idx=obj.geometry.index.array
    const deformed = new Float32Array(position.count*3)
    const pix=document.createElement('canvas')
    pix.width=pix.height=512
    const dc=pix.getContext('2d')
    const photo=obj.material.map?.image
    if(photo)dc.drawImage(photo,0,0,512,512)
    else {dc.fillStyle='#f4e9d8';dc.fillRect(0,0,512,512)}
    const img=new Uint32Array(dc.getImageData(0,0,512,512).data.buffer)
    const base=obj.material.color.clone().convertLinearToSRGB()
    const coords=new Float32Array(idx.length*2)
    const expanded=new Float32Array(idx.length*3)
    const inks=new Uint32Array(idx.length/3)
    for(let j=0;j<idx.length;j++){
      coords[j*2]=uv.getX(idx[j]);coords[j*2+1]=uv.getY(idx[j])
    }
    parts.push({actor:'human',visible:true,matrix:new T.Matrix4(),img,inks,
      geometry:{attributes:{position:{array:expanded},uv:{array:coords}}},
      update(){
        for(let j=0;j<position.count;j++)obj.getVertexPosition(j,temp).applyMatrix4(obj.matrixWorld).toArray(deformed,j*3)
        for(let j=0;j<idx.length;j+=3){
          a.fromArray(deformed,idx[j]*3).toArray(expanded,j*3)
          b.fromArray(deformed,idx[j+1]*3).toArray(expanded,j*3+3)
          c.fromArray(deformed,idx[j+2]*3).toArray(expanded,j*3+6)
          const t=.694+Math.max(0,b.sub(a).cross(c.sub(a)).normalize().dot(keyLight))*.338
          inks[j/3]=0xff000000|Math.min(255,base.r*t*255)|(Math.min(255,base.g*t*255)<<8)|(Math.min(255,base.b*t*255)<<16)
        }
      }})
  })
  return parts
}

export function conductor(canvas, scene, tier, wake) {
  const pivot = new T.Group()
  scene?.add(pivot)
  let pending=false, kit=null, ended=false, mixer, idle, walk, body, actor, feet, discarded=false
  const computeNew = new T.Quaternion(), tr = new T.Vector3(), scale = new T.Vector3()
  const faceNorth = new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI)
  async function load(){
    pending=true
    const lod=scene&&tier>0?'near':'mobile'
    try {
      const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
      if(discarded)return
      const gltf=await new GLTFLoader().loadAsync('/rail/conductor-'+lod+'.glb')
      if(discarded){ release(gltf);return }
      actor=gltf
      pivot.add(gltf.scene)
      mixer=new T.AnimationMixer(gltf.scene)
      walk=mixer.clipAction(gltf.animations.find(c=>c.name==='walk')).setEffectiveWeight(0).play()
      idle=mixer.clipAction(gltf.animations.find(c=>c.name==='idle')).setEffectiveWeight(1).play()
      body=gltf.scene.getObjectByName('Body')
      if(!scene)kit=softwareKit(gltf.scene)
      if(scene) {
        // Stable contact under the shoes; avoids updating a station-sized
        // shadow map with every footstep.
        const shadow=new T.Mesh(new T.PlaneGeometry(1.24,.85),new T.ShaderMaterial({
          transparent:true,depthWrite:false,
          vertexShader:'varying vec2 st;void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:'varying vec2 st;void main(){gl_FragColor=vec4(.035,.021,.017,.56*(1.-smoothstep(.08,.47,length(st))));}',
        }))
        shadow.rotation.x=-Math.PI/2
        shadow.position.y=.046
        pivot.add(shadow)
        feet=shadow
      }
      canvas.dataset.character='conductor-'+lod
    }catch(error){
      if(discarded)return
      ended=true
      if(actor){pivot.remove(actor.scene);release(actor);actor=null}
      canvas.dataset.character='simplified'
      console.warn('Detailed uniform unavailable; retaining the lightweight conductor.',error)
    }
    if(!discarded)wake()
  }
  return {
    present(groups, pose) {
      const shown=pose?.arm>0
      pivot.visible=shown
      if(!shown)return null
      if(!pending)load()
      if(ended)return null
      for (const g of groups) if (g.actor && !g.door && g.actor !== 'local') g.visible=false
      if(!actor)return null
      pose.matrix.decompose(tr,computeNew,scale)
      pivot.position.set(tr.x,.017,tr.z)
      pivot.quaternion.copy(computeNew).multiply(faceNorth)
      walk.setEffectiveWeight(pose.step)
      idle.setEffectiveWeight(1-pose.step)
      walk.time=(pose.gait/(Math.PI*2) % 1)*walk.getClip().duration
      idle.time=pose.sim%idle.getClip().duration
      mixer.update(0)
      if(body?.morphTargetInfluences) {
        const i=pose.sim%4.73, closing=i>4.51?Math.sin((i-4.51)/.22*Math.PI):0
        body.morphTargetInfluences[0]=body.morphTargetInfluences[1]=closing
      }
      if(kit) {
        pivot.updateMatrixWorld(true)
        for(const part of kit)part.update()
      }
      return kit
    },
    dispose(){
      discarded=true
      if(actor){mixer.stopAllAction();mixer.uncacheRoot(actor.scene);release(actor)}
      if(feet){feet.material.dispose();feet.geometry.dispose()}
      scene?.remove(pivot)
      kit=null
    },
  }
}
