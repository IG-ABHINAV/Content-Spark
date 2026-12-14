import * as T from 'three'
import { lampShell, tierSize, qualityLevel } from './craft'
import { bakeId } from './bake-id'

// Load after Explore mounts, never in the ordinary overview. Chart IDs are
// derived from the same geometry as the offline baker; stale bakes fail closed.
export function loadLight(world, receive) {
  if (world.charts.stamp !== bakeId || typeof Image === 'undefined') return () => {}
  const photo = new Image()
  photo.decoding = 'async'
  photo.onload = () => { if(photo.width===2048 && photo.height===2048) receive(photo) }
  const original = '/rail/amber.jpg?v=' + bakeId
  const lite = globalThis.navigator?.connection?.saveData || (globalThis.navigator?.deviceMemory || 8) <= 3
  // Both atlases share exact dimensions and chart UVs. The full JPEG stays
  // the default and also serves as a fallback for missing WebP decoders.
  if (lite) photo.onerror = () => { photo.onerror = null; photo.src = original }
  photo.src = lite ? '/rail/amber-lite.webp?v=' + bakeId : original
  return () => { photo.onload = photo.onerror = null }
}

export function enamel(map, cloth, tier, moving=false) {
  return new T.ShaderMaterial({
    defines: moving ? { MOVING_DOOR: 1 } : {},
    uniforms: { ink:{value:map}, bounce:{value:cloth}, ready:{value:0}, tier:{value:tier} },
    vertexShader: `
      #ifndef MOVING_DOOR
        attribute vec2 lighting;
      #endif
      attribute float alloy;
      attribute vec3 color;
      varying vec2 signUV, lightUV;
      varying vec3 pt, nrm, paint;
      varying float metal;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        pt=w.xyz; nrm=mat3(modelMatrix)*normal;
        paint=color; signUV=uv; metal=alloy;
        #ifdef MOVING_DOOR
          lightUV=vec2(0.);
        #else
          lightUV=lighting;
        #endif
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      uniform sampler2D ink, bounce;
      uniform float ready, tier;
      varying vec2 signUV, lightUV;
      varying vec3 pt, nrm, paint;
      varying float metal;
      float hash(vec2 q) {
        vec3 p = fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
        p += dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      void main() {
        vec3 n=normalize(nrm), eye=normalize(cameraPosition-pt);
        vec3 sun=normalize(vec3(.81,.52,.43));
        #ifdef MOVING_DOOR
          // The lamps are fixed to the doorway. Their pools of amber light
          // stay put as the moving panels slide underneath the housing.
          float dx = abs(mod(pt.x+1.804,8.)-4.);
          vec3 delta = vec3(1.153-dx,2.49-pt.y,2.102-pt.z);
          float lamp = max(0.,n.z)*.42*inversesqrt(.18 + dot(delta,delta));
          float edgeOcclusion = .68+.32*smoothstep(.08,.46,pt.y);
          float shade = 1.-.42*smoothstep(.69,.85,dx);
          vec3 power = (vec3(.51,.55,.54)+vec3(.28,.22,.12)*max(dot(n,sun),0.)
            + vec3(1.08,.64,.26)*lamp)*edgeOcclusion*shade;
        #else
          vec3 lux=texture2D(bounce,lightUV).rgb*(255./142.);
          vec3 power=mix(vec3(.54,.52,.49)+max(dot(n,sun),0.)*vec3(1.03,.82,.52), lux*lux, ready);
        #endif
        vec3 albedo = texture2D(ink,signUV).rgb * paint;
        float dist=distance(pt,cameraPosition);
        float alloyK=max(metal,0.);
        float gloss=dot(reflect(-eye,n),sun);
        float rim=pow(1.-clamp(dot(eye,n),0.,1.),3.);
        vec3 copper=mix(vec3(1.,.9,.72),vec3(1.,.61,.26),clamp((alloyK-.44)*2.,0.,1.));
        vec3 col=power*albedo;
        if(metal<0.) col=albedo*vec3(4.,3.,2.);
        if(dist<13. && tier>.5 && metal>=0.) {
          vec3 ray=reflect(-eye,n);
          float strip=smoothstep(.12,.18,ray.y)*(1.-smoothstep(.36,.55,ray.y));
          float speckle=(hash(floor(pt.xz*430.+pt.y*502.))-.5)*(1.-smoothstep(1.12,3.,dist));
          float shine=pow(max(0.,gloss),64.)*.68;
          vec3 env=vec3(.16,.206,.232)*(.30+max(0.,ray.y)) + copper*(strip*.112+shine);
          col += env*alloyK*(.31+rim)*min(1.,power.r+.25);
          col *= 1.+speckle*.052;
        }
        // Shoulder rolloff protects the enamel lettering from clipped highlights.
        col=pow(max(vec3(0.),col*1.12),vec3(1.048));
        col=col/(.91+col*.33);
        float haze = 1.-exp(-.00069*max(0.,dist-3.)*max(0.,dist-3.));
        col=mix(col,vec3(.758,.648,.51),haze);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
}

export function flutedShades(scene, sites, tier) {
  const geometries = new Map()
  const surface = new T.MeshStandardMaterial({color:0x185447,roughness:.27,metalness:.19,side:T.DoubleSide})
  const parts = sites.map(point => {
    const mesh=new T.Mesh(new T.BufferGeometry(),surface)
    mesh.position.set(...point)
    mesh.visible=false
    scene.add(mesh)
    return mesh
  })
  function meshFor(level){
    if(!geometries.has(level)){
      const { points,indices }=lampShell(...tierSize[level])
      const shape=new T.BufferGeometry()
      shape.setAttribute('position',new T.BufferAttribute(points,3))
      shape.setIndex(new T.BufferAttribute(indices,1))
      shape.computeVertexNormals()
      shape.computeBoundingSphere()
      geometries.set(level,shape)
    }
    return geometries.get(level)
  }
  const frustum=new T.Frustum(), matrix=new T.Matrix4(), bulb=new T.Sphere(new T.Vector3(), .252)
  return {
    select(camera,height,ratio){
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      for(const m of parts) {
        bulb.center.copy(m.position);bulb.center.y+=.103
        const dist=bulb.center.distanceTo(camera.position)
        const pixels=.223*height*camera.projectionMatrix.elements[5]/Math.max(dist,.05)
        const level=qualityLevel(tier,dist,pixels,ratio)
        m.visible=level!=='silhouette' && frustum.intersectsSphere(bulb)
        if(m.visible)m.geometry=meshFor(level)
      }
    },
    dispose(){ for(const g of geometries.values()) g.dispose(); surface.dispose() },
  }
}
