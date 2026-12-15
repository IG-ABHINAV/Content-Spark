import * as T from 'three'
import { loadLight, enamel, flutedShades } from './finish'
import { verticesPerSpan, spanBounds, spanFrustum } from './spans'
import { budget } from './craft'
import { railContext } from '../components/railMotion'
import { conductor } from './conductor'
import { garden } from './garden'

// Offline fallback when a browser disables WebGL2. The same meshes, doors,
// collision and 360° cameras are kept; only shading quality is reduced.
// A depth buffer is essential for the window frames and overhead structure.
export function software(canvas, world, wake) {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('No available station drawing context')
  const atlas=world.atlas
  const human=conductor(canvas,null,0,wake)
  const flora=garden(canvas,world,null,0,wake)
  let lighting=null
  const cancel=loadLight(world, bitmap=>{
    const plate=document.createElement('canvas')
    plate.width=plate.height=2048
    const dc=plate.getContext('2d', {willReadFrequently:true})
    dc.drawImage(bitmap,0,0)
    if(canvas.dataset)canvas.dataset.bake=world.charts.stamp
    lighting=dc.getImageData(0,0,2048,2048).data
    plate.width=plate.height=1
    cache.clear()
    if(wake)wake()
  })
  const curve = new Uint8Array(65536)
  for(let c=0;c<=255;c++)for(let a=0;a<=255;a++){
    const v = ((c/255)**2.2*(a/142)**2*1.12)**1.048
    curve[c*256+a]=Math.min(255,Math.round(255*(v/(.91+.33*v))**(1/2.2)))
  }
  const image = atlas.getContext('2d').getImageData(0, 0, 2048, 2048)
  const signs = new Uint32Array(image.data.buffer)
  const m = new T.Matrix4()
  const sun = new T.Vector3(-.52, .77, .31).normalize()
  const axis = new T.Vector3()
  const rgb = new T.Color()
  const cache = new Map()
  // Reject stationary back faces before projecting, interpolating UVs and
  // clipping. Use the exact triangle plane, not the smooth vertex normal:
  // curved handrails and arches must retain their silhouettes. Allocate
  // lazily per visible cell. Actors and plants have their own transforms.
  const planes = new WeakMap()
  const spans = new WeakMap()
  const frustum = spanFrustum()
  const metrics = { submitted:0, rejected:0 }
  function facePlanes(group, pos) {
    if (group.actor || group.img) return null
    if (planes.has(group)) return planes.get(group)
    const result = new Float32Array(pos.length/3)
    for(let i=0,j=0;i<pos.length;i+=9,j+=3) {
      const ax=pos[i+3]-pos[i], ay=pos[i+4]-pos[i+1], az=pos[i+5]-pos[i+2]
      const bx=pos[i+6]-pos[i], by=pos[i+7]-pos[i+1], bz=pos[i+8]-pos[i+2]
      result[j]=ay*bz-az*by
      result[j+1]=az*bx-ax*bz
      result[j+2]=ax*by-ay*bx
    }
    planes.set(group,result)
    return result
  }
  const input = new Float64Array(21)
  const clipped = new Float64Array(28)
  let width, height, pixels, depth, frame, focal
  function resize(x, y, ratio) {
    const res = Math.min(1, ratio, Math.sqrt(390000 / (x * y)))
    width = canvas.width = Math.max(2, Math.floor(res * x))
    height = canvas.height = Math.max(2, Math.floor(res * y))
    frame = ctx.createImageData(width, height)
    pixels = new Uint32Array(frame.data.buffer)
    depth = new Float32Array(width * height)
  }
  function tint(group) {
    const { color, normal } = group.geometry.attributes
    const out = new Uint32Array(color.count / 3)
    for (let i = 0; i < color.count; i += 3) {
      // The baked pass has constant vertex colour across many adjacent
      // primitives. Avoid converting the same linear colour repeatedly.
      const j=i*3, a=color.array
      if (lighting && !group.actor && j && a[j]===a[j-9] && a[j+1]===a[j-8] && a[j+2]===a[j-7]) {
        out[i/3]=out[i/3-1]
        continue
      }
      const n = axis.fromBufferAttribute(normal, i)
      const k = lighting && !group.actor ? 1 : .47 + .17*n.y + Math.max(0,n.dot(sun)) * .64
      const c = rgb.fromBufferAttribute(color, i).multiplyScalar(k).getHex()
      out[i / 3] = 0xff000000 | ((c & 255) << 16) | (c & 65280) | (c >> 16)
    }
    cache.set(group, out)
    return out
  }
  // Clip against the eye plane before perspective divide.
  function clip() {
    let j = 0
    for (let i = 0, k = 14; i < 21; k = i, i += 7) {
      const a = input[i + 2], b = input[k + 2]
      if ((a > .045) !== (b > .045)) {
        const s = (.045 - b) / (a - b)
        for (let p = 0; p < 7; p++) clipped[j++] = input[k + p] + (input[i + p] - input[k + p]) * s
      }
      if (a > .045) for (let p = 0; p < 7; p++) clipped[j++] = input[i + p]
    }
    return j
  }
  function interp(off,f,g){
    const a=lighting[off], b=lighting[off+8192]
    return (.5+(a+(lighting[off+4]-a)*f)*(1-g)+(b+(lighting[off+8196]-b)*f)*g)|0
  }
  function triangle(a, b, c, ink, label, lit, img) {
    const x0 = clipped[a], x1 = clipped[b], x2 = clipped[c]
    const y0 = clipped[a + 1], y1 = clipped[b + 1], y2 = clipped[c + 1]
    const area = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
    if (area > -.025) return
    const minX = Math.max(0, Math.ceil(Math.min(x0, x1, x2)))
    const maxX = Math.min(width - 1, Math.floor(Math.max(x0, x1, x2)))
    const minY = Math.max(0, Math.ceil(Math.min(y0, y1, y2)))
    const maxY = Math.min(height - 1, Math.floor(Math.max(y0, y1, y2)))
    if (minX > maxX || minY > maxY) return
    const ax = (y1 - y2) / area, ay = (x2 - x1) / area
    const bx = (y2 - y0) / area, by = (x0 - x2) / area
    const z0 = clipped[a + 2], z1 = clipped[b + 2], z2 = clipped[c + 2]
    for (let y = minY; y <= maxY; y++) {
      let p = (minX - x2) * ax + (y - y2) * ay, q = (minX - x2) * bx + (y - y2) * by
      for (let x = minX, o = y * width + minX; x <= maxX; x++, o++, p += ax, q += bx) {
        if (p < -.00002 || q < -.00002 || p + q > 1.00002) continue
        const w0 = p * z0, w1 = q * z1, w2 = (1 - p - q) * z2
        const z = w0 + w1 + w2
        if (z <= depth[o]) continue
        depth[o] = z
        let pigment=ink
        if (img) {
          const u = (w0*clipped[a+3]+w1*clipped[b+3]+w2*clipped[c+3])/z
          const v = (w0*clipped[a+4]+w1*clipped[b+4]+w2*clipped[c+4])/z
          const t=img[((u*512|0)&511)+(((v*512|0)&511)<<9)]
          pigment=0xff000000|(((ink&255)*(t&255))>>8)|((ink&65280)*((t>>8)&255)>>8&65280)|(((ink>>16&255)*(t>>16&255)>>8)<<16)
        } else if (label) {
          const u = (w0 * clipped[a + 3] + w1 * clipped[b + 3] + w2 * clipped[c + 3]) / z
          const v = (w0 * clipped[a + 4] + w1 * clipped[b + 4] + w2 * clipped[c + 4]) / z
          const sample = signs[(u * 2048 | 0) + ((1 - v) * 2048 | 0) * 2048]
          if (v > .25) pigment = sample
          else {
            const t = sample & 255
            pigment = 0xff000000 | ((((ink & 0xff00ff) * t) >>> 8) & 0xff00ff) | ((((ink & 0xff00) * t) >>> 8) & 0xff00)
          }
        }
        if(lit) {
          const u=(w0*clipped[a+5]+w1*clipped[b+5]+w2*clipped[c+5])/z
          const v=(w0*clipped[a+6]+w1*clipped[b+6]+w2*clipped[c+6])/z
          const xf=u*2048-.5, yf=v*2048-.5
          const f=xf-(xf|0), g1=yf-(yf|0)
          const soft=width*height>120000 && z>.103 && area < -132 && xf<2047 && yf<2047
          const off=soft?((xf|0)+(yf|0)*2048)*4:((u*2048|0)+(v*2048|0)*2048)*4
          const r=curve[((pigment&255)<<8)+(soft?interp(off,f,g1):lighting[off])]
          const g=curve[(pigment&65280)+(soft?interp(off+1,f,g1):lighting[off+1])]
          const b1=curve[((pigment>>>8)&65280)+(soft?interp(off+2,f,g1):lighting[off+2])]
          pigment=0xff000000|r|(g<<8)|(b1<<16)
        }
        if(z<.105) {
          const t=Math.min(1,.022*(1/z-9.5))
          pigment=0xff000000|((pigment&255)*(1-t)+226*t)|((((pigment>>8)&255)*(1-t)+206*t)<<8)|((((pigment>>16)&255)*(1-t)+176*t)<<16)
        }
        pixels[o]=pigment
      }
    }
  }
  function draw(camera, groups, pose) {
    const kit=human.present(groups,pose)
    if(kit)groups=groups.concat(kit)
    const pots=flora.present(camera)
    if(pots)groups=groups.concat(pots)
    depth.fill(0)
    focal = height * .5 * camera.projectionMatrix.elements[5]
    for(let y=0;y<height;y++){
      const up=Math.max(0,Math.min(1,((height*.5-y)/focal-camera.matrixWorld.elements[9])*.97))
      const tint=0xff000000|(253-172*up)|((221-101*up)<<8)|((179-16*up)<<16)
      pixels.fill(tint,y*width,(y+1)*width)
    }
    metrics.submitted=metrics.rejected=0
    const eye=camera.position
    const left=width*.5/focal, top=height*.5/focal
    for (const group of groups) {
      if (!group.visible || group.pot?.hidden) continue
      const e = m.multiplyMatrices(camera.matrixWorldInverse, group.matrix).elements
      const pos = group.geometry.attributes.position.array
      const uv = group.geometry.attributes.uv.array
      const lightUV = group.geometry.attributes.lighting?.array
      let inks = group.inks || cache.get(group)
      let faces = planes.get(group)
      let boxes = null
      if (!group.actor && !group.img) {
        if (!spans.has(group)) spans.set(group,spanBounds(pos))
        boxes=spans.get(group)
        if (boxes) frustum.set(e,left,top)
      }
      const stride = boxes ? 3 * verticesPerSpan : pos.length
      for(let start=0, cell=0;start<pos.length;start+=stride,cell+=6) {
        const stop=Math.min(pos.length,start+stride)
        if (boxes && frustum.outside(boxes,cell)) {
          metrics.rejected+=(stop-start)/9
          continue
        }
        metrics.submitted+=(stop-start)/9
        if(!inks) inks=tint(group)
        if(faces===undefined) faces=facePlanes(group,pos)
        for (let i=start, k=start/3*2, q=start/3; i<stop; i+=9,k+=6,q+=3) {
          if(faces && faces[q]*(eye.x-pos[i])+faces[q+1]*(eye.y-pos[i+1])+faces[q+2]*(eye.z-pos[i+2]) < -1e-8) continue
          for (let j = 0, a = i, b = k; j < 21; j += 7, a += 3, b += 2) {
            const x = pos[a], y = pos[a + 1], z = pos[a + 2]
            input[j] = x * e[0] + y * e[4] + z * e[8] + e[12]
            input[j + 1] = x * e[1] + y * e[5] + z * e[9] + e[13]
            input[j + 2] = -(x * e[2] + y * e[6] + z * e[10] + e[14])
            input[j + 3] = uv[b]
            input[j + 4] = uv[b + 1]
            if(lightUV){ input[j+5]=lightUV[b];input[j+6]=lightUV[b+1] }
          }
          if (input[2] <= .045 && input[9] <= .045 && input[16] <= .045) continue
          // Frustum tests on entire cells are conservative near the aisle.
          // Skip a triangle only if all vertices lie outside the same plane.
          if ((input[0]<-left*input[2]&&input[7]<-left*input[9]&&input[14]<-left*input[16]) ||
              (input[0]>left*input[2]&&input[7]>left*input[9]&&input[14]>left*input[16]) ||
              (input[1]<-top*input[2]&&input[8]<-top*input[9]&&input[15]<-top*input[16]) ||
              (input[1]>top*input[2]&&input[8]>top*input[9]&&input[15]>top*input[16])) continue
          let n = 21
          if (input[2] > .045 && input[9] > .045 && input[16] > .045) clipped.set(input)
          else n = clip()
          for (let j = 0; j < n; j += 7) {
            const iz = 1 / clipped[j + 2]
            clipped[j] = width * .5 + focal * clipped[j] * iz
            clipped[j + 1] = height * .5 - focal * clipped[j + 1] * iz
            clipped[j + 2] = iz
          }
          const ink = inks[i / 9], label = uv[k] !== uv[k + 2] || uv[k] !== uv[k + 4]
          if (n >= 21) triangle(0, 7, 14, ink, label, lighting && lightUV, group.img)
          if (n === 28) triangle(0, 14, 21, ink, label, lighting && lightUV, group.img)
        }
      }
    }
    ctx.putImageData(frame, 0, 0)
  }
  return { draw, resize, metrics, gpu: false, dispose: () => { cancel();human.dispose();flora.dispose();cache.clear();lighting=null } }
}

export function createPainter(canvas, world, wake) {
  const tier=budget(navigator.deviceMemory||6,navigator.hardwareConcurrency||6,navigator.connection?.saveData)
  const low=tier===0
  canvas.dataset.tier=['light','balanced','fine'][tier]
  const gl = railContext(canvas, low)
  if (!gl) return software(canvas, world, wake)
  const renderer = new T.WebGLRenderer({ canvas, context: gl })
  const scene = new T.Scene()
  const human = conductor(canvas,scene,tier,wake)
  const flora=garden(canvas,world,scene,tier,wake)
  scene.fog = new T.Fog('#e4d2b7', 9, 49)
  scene.background = new T.Color('#b7d9e0')
  const sky = new T.Mesh(new T.SphereGeometry(82, 24, 12), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 ray;
      void main(){
        vec3 d = normalize(ray);
        float s = max(0.,dot(d,normalize(vec3(.81,.52,.43))));
        vec3 color = mix(vec3(1.,.81,.58),vec3(.109,.255,.41),smoothstep(-.10,.65,d.y));
        gl_FragColor=vec4(color + vec3(1.,.85,.53)*(pow(s,64.)*.39+smoothstep(.998,.999,s)),1.);
        #include <colorspace_fragment>
      }`,
  }))
  sky.renderOrder = 1
  const light = new T.DirectionalLight('#ffebcc', 2.06)
  light.position.set(19, 16, 12)
  scene.add(light, new T.HemisphereLight('#ccdfff', '#d19a74', 1.49), sky)
  const shades=flutedShades(scene,world.lamps,tier)
  const map = new T.CanvasTexture(world.atlas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
  const cloth=new T.Texture()
  cloth.generateMipmaps=false
  cloth.flipY=false
  cloth.magFilter=T.LinearFilter
  cloth.minFilter=T.LinearFilter
  const paint=enamel(map,cloth,tier)
  const gatePaint = enamel(map,cloth,tier,true)
  const actorPaint = new T.MeshStandardMaterial({ map, vertexColors: true, roughness:.59 })
  const cancel=loadLight(world, image=>{
    cloth.image=image
    cloth.needsUpdate=true
    paint.uniforms.ready.value=1
    canvas.dataset.bake=world.charts.stamp
    wake()
  })
  for (const g of world.groups) {
    const mesh = g.mesh = new T.Mesh(g.geometry, g.door ? gatePaint : g.actor ? actorPaint : paint)
    mesh.matrixAutoUpdate = false
    mesh.matrix = g.matrix
    mesh.receiveShadow = false
    scene.add(mesh)
  }
  return {
    gpu: true,
    resize(w, h, ratio) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
    },
    draw(camera, groups, pose) {
      human.present(groups,pose)
      flora.present(camera)
      sky.position.copy(camera.position)
      for (const g of groups) {
        g.mesh.visible = g.visible && !g.pot?.hidden
        if (g.actor) g.mesh.matrixWorldNeedsUpdate = true
      }
      shades.select(camera,canvas.height,renderer.getPixelRatio())
      renderer.render(scene, camera)
    },
    dispose() {
      paint.dispose()
      gatePaint.dispose()
      map.dispose()
      actorPaint.dispose()
      human.dispose()
      cancel()
      flora.dispose()
      shades.dispose()
      cloth.dispose()
      sky.material.dispose()
      sky.geometry.dispose()
      renderer.dispose()
    },
  }
}
