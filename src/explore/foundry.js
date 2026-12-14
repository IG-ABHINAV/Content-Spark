import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { allocate } from './chart'

// Bake the set into spatial cells once. Each cell shares vertex colours and
// one small enamel sign atlas, instead of issuing a draw for every rivet.
export function foundry() {
  const atlas = document.createElement('canvas')
  atlas.width = atlas.height = 2048
  const ctx = atlas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, 2048, 2048)
  // Four surface studies share the underside of the sign sheet. Variation is
  // fixed in object space, so paint flecks and timber grain stay put on turns.
  const plate = ctx.createImageData(2048, 512)
  let seed = 202603
  for (let y = 0; y < 512; y++) for (let x = 0; x < 2048; x++) {
    const a = x & 511, kind = x >> 9
    const rim = Math.min(a, 511 - a, y, 511 - y)
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = seed / 4294967296 - .5
    const grain = y + 2 * Math.sin(.042 * y + a * .017) + 3 * Math.sin(.088 * y - .0092 * a)
    const material = [
      237 + 10 * Math.sin(grain * .68) + 5 * Math.sin(grain * 2.62) + Math.sin(y * .079) * 8 + noise * 15,
      232 + (noise < -.46 ? -27 : noise * 15) + Math.sin(.038 * y + Math.sin(a * .032)) * 7,
      246 - y * .041 + Math.sin(a * .11) * 2 + noise * 17,
      219 + 21 * Math.sin(y * .035) + 9 * Math.sin(y * .29) + noise * 32,
    ][kind]
    const value = material * (rim < 9 ? .67 + rim * .031 : rim < 14 ? 1.11 : 1)
    const i = (y * 2048 + x) * 4
    plate.data[i] = plate.data[i + 1] = plate.data[i + 2] = value
    plate.data[i + 3] = 255
  }
  ctx.putImageData(plate, 0, 1536)
  const signs = new Map()
  const cells = new Map()
  const walls = [], lamps = [], pots = []
  const round = getRound()
  function getRound(){return new T.SphereGeometry(.5, 12, 9).toNonIndexed()}
  const shapes = new Map()
  const colors = new Map()
  const transform = new T.Matrix4()
  const scale = new T.Vector3()
  const q = new T.Quaternion()
  const v = new T.Vector3()
  const n = new T.Vector3()
  const rot = new T.Euler()
  const up = new T.Vector3(0, 1, 0)
  function get(name, make) {
    if (!shapes.has(name)) {
      const shape = make()
      shapes.set(name, shape.index ? shape.toNonIndexed() : shape)
    }
    return shapes.get(name)
  }
  const cube = get('cube', () => new T.BoxGeometry())
  const flat = get('flat', () => new T.PlaneGeometry())
  const rock = get('rock', () => new T.DodecahedronGeometry(.5))
  function local(px = 0, pz = 0, direction = 1, actor = '') {
    let range = 88, pot = null
    function planter(x, z, s, fn) {
      pot={x:px+x*direction,z:pz+z*direction,s}
      pots.push(pot)
      fn()
      pot=null
    }
    function near(distance, fn) {
      const prev = range
      range = distance
      fn()
      range = prev
    }
    function add(shape, x, y, z, w, h, d, color, orientation, rect) {
      const wx = px + x * direction, wz = pz + z * direction
      const key = actor || [Math.floor(wx / 7), Math.floor(wz / 7), range].join('/')
      if (!cells.has(key)) cells.set(key, { actor, range, points: [], normals: [], inks: [], uvs: [], quads: [], reflect: [], cuts: [] })
      const cell = cells.get(key)
      const { position, normal, uv } = shape.attributes
      if (pot) {
        const tail=cell.cuts.at(-1)
        if (tail && tail.pot===pot) tail.end+=position.count
        else cell.cuts.push({pot,start:cell.points.length/3,end:cell.points.length/3+position.count})
      }
      if (!colors.has(color)) colors.set(color, new T.Color(color))
      const ink = colors.get(color)
      const brass = ['#d99a48','#d6ad6a','#c89b56','#ffdc8c','#e4b761','#eabe74','#cca05c'].includes(color)
      const lamp = ['#ffecb5','#ffedac','#ffdc87','#ffe193','#ffdb85','#fff6d9','#ffdd94','#ffd358'].includes(color)
      const polished = ['#294745','#1d5e56','#0c3835','#25433a','#174a41','#293332','#792e21'].includes(color)
      const spec = brass ? 1 : lamp ? -1 : polished ? .42 : .082
      for(let a=0;a<position.count;a+=3) cell.quads.push((shape===cube||shape===flat) && a%6===0 ? 1:0)
      const textured = !rect && shape === cube && Math.max(w, d) < 16 && (w * h > .063 || w * d > .086 || h * d > .125)
      const type = ink.g > ink.r ? 2 : ink.r < .48 && ink.g > .059 ? 0 : ink.b > .17 ? 1 : 3
      const inset = textured ? Math.min(1.15, 1 + .03 * Math.max(w, h, d)) : 1
      transform.compose(v.set(x, y, z), orientation, scale.set(w, h, d))
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(transform)
        n.fromBufferAttribute(normal, i).divide(scale).normalize().applyQuaternion(orientation)
        cell.points.push(px + v.x * direction, v.y, pz + v.z * direction)
        cell.normals.push(n.x * direction, n.y, n.z * direction)
        const dim = rect ? 1 : inset * (y < .098 && n.y < .55 ? .72 : y < .3 && n.y < .55 ? .86 : 1)
        cell.reflect.push(spec)
        cell.inks.push(ink.r * dim, ink.g * dim, ink.b * dim)
        if (rect?.travel) {
          // Same arch cutout as the machined version. The lower LOD folds
          // the relief onto four unused strips of the existing sign atlas.
          cell.uvs.push((rect.x+508-(v.y-.069)*504/2.201)/2048,
            1-(1472+v.x*120/.78)/2048)
        } else if (rect) cell.uvs.push((rect[0] + 4 + uv.getX(i) * 504) / 2048,
          1 - (rect[1] + 4 + (1 - uv.getY(i)) * 120) / 2048)
        else if (textured) {
          const u = uv.getX(i), t = uv.getY(i)
          cell.uvs.push((type * 512 + 4 + (h > 2 * w ? t : u) * 504) / 2048,
            (4 + (h > 2 * w ? u : t) * 504) / 2048)
        } else cell.uvs.push(.1, .97)
      }
    }
    function block(x, y, z, w, h, d, color, rz = 0, rx = 0, ry = 0) {
      add(cube, x, y, z, w, h, d, color, q.setFromEuler(rot.set(rx, ry, rz)))
    }
    function wall(x, z, w, d) {
      const a = px + x * direction, b = pz + z * direction
      walls.push([a - w / 2, a + w / 2, b - d / 2, b + d / 2])
    }
    function solid(x, y, z, w, h, d, color) {
      block(x, y, z, w, h, d, color)
      wall(x, z, w, d)
    }
    function drum(x, y, z, r, h, color, axis = 'y', segments = 12, taper = 1) {
      const shape = get(segments + '/' + taper, () => new T.CylinderGeometry(.5 * taper, .5, 1, segments))
      add(shape, x, y, z, r * 2, h, r * 2, color,
        q.setFromEuler(rot.set(axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0)))
    }
    function stone(x, y, z, w, h, d, color, yaw = 0) {
      add(rock, x, y, z, w, h, d, color, q.setFromEuler(rot.set(0, yaw, 0)))
    }
    function beam(x, y, z, x2, y2, z2, w, color, depth = w) {
      v.set(x2 - x, y2 - y, z2 - z)
      const length = v.length()
      q.setFromUnitVectors(up, v.normalize())
      add(cube, (x + x2) / 2, (y + y2) / 2, (z + z2) / 2, w, length + .018, depth, color, q)
    }
    function sign(x, y, z, w, h, text, bg, fg, yaw = 0) {
      const key = [text, bg, fg, w / h].join('|')
      if (!signs.has(key)) {
        const i = signs.size + 1
        if (i >= 48) throw Error('Railway sign sheet full')
        const a = i % 4 * 512, b = Math.floor(i / 4) * 128
        ctx.fillStyle = bg
        ctx.fillRect(a, b, 512, 128)
        ctx.strokeStyle = ctx.fillStyle = fg
        ctx.lineWidth = 2.5
        ctx.strokeRect(a + 15, b + 11, 482, 106)
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.save()
        ctx.translate(a + 256, b + 67)
        ctx.scale(4.2 / (w / h), 1)
        ctx.font = /^(Draft|Idea|Schedule|Export)$/.test(text) ? 'bold 83px Georgia, serif' : 'bold 64px Georgia, serif'
        ctx.fillText(text, 0, 0, (w / h) * 103)
        ctx.restore()
        signs.set(key, [a, b])
      }
      add(flat, x, y, z, w, h, 1, '#ffffff', q.setFromEuler(rot.set(0, yaw, 0)), signs.get(key))
    }
    function orb(x,y,z,w,h,d,color, rz=0,rx=0,ry=0) {
      add(round,x,y,z,w,h,d,color,q.setFromEuler(rot.set(rx,ry,rz)))
    }
    function bevel(x,y,z,w,h,d,r,color,rz=0,rx=0,ry=0){
      const shape=get(['edge',w,h,d,r].join(':'),()=>new RoundedBoxGeometry(w,h,d,1,r))
      add(shape,x,y,z,1,1,1,color,q.setFromEuler(rot.set(rx,ry,rz)))
    }
    function travelling(profile,index,draw) {
      if (signs.size>=44) throw Error('Reserve four strips for door tooling')
      const x=index*512
      ctx.save()
      ctx.translate(x+508+.069*504/2.201,1472)
      ctx.transform(0,120/.78,-504/2.201,0,0,0)
      draw(ctx)
      ctx.restore()
      const shape=get('travel',()=>new T.ExtrudeGeometry(profile,{
        depth:.064,steps:1,curveSegments:5,bevelEnabled:false
      }))
      add(shape,0,0,-.032,1,1,1,'#ffffff',q.identity(),{travel:true,x})
    }
    function cast(name,profile,depth,bevel,color) {
      const shape=get('casting:'+name,()=>new T.ExtrudeGeometry(profile,{
        depth,steps:1,curveSegments:10,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel
      }))
      add(shape,0,0,-depth*.5,1,1,1,color,q.identity())
    }
    function lampSite(x,y,z){ lamps.push([px+x*direction, y, pz+z*direction]) }
    return { travelling, cast, block, wall, solid, drum, stone, beam, sign, near, orb, bevel, lampSite, planter }
  }
  function finish(collect) {
    const groups = []
    for (const { points, normals, inks, uvs, range, actor, quads, reflect, cuts } of cells.values()) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
      geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
      geometry.setAttribute('color', new T.Float32BufferAttribute(inks, 3))
      geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
      geometry.setAttribute('alloy', new T.Float32BufferAttribute(reflect,1))
      if(!actor) geometry.setAttribute('lighting', new T.BufferAttribute(new Float32Array(uvs.length),2))
      geometry.computeBoundingBox()
      geometry.computeBoundingSphere()
      groups.push({ geometry, range, actor, quads, cuts, bounds: geometry.boundingBox, matrix: new T.Matrix4(), visible: true })
    }
    cells.clear()
    shapes.forEach(shape => shape.dispose())
    const charts = allocate(groups,collect)
    // The light baker sees each complete prop (including its occlusion).
    // Split out fallback planters only AFTER packing, without copying vertices.
    const pieces=[]
    for(const g of groups) {
      delete g.quads
      const {cuts}=g
      delete g.cuts
      if(collect||!cuts.length) { pieces.push(g); continue }
      function piece(a,b,pot) {
        if(b<=a)return
        const geometry=new T.BufferGeometry()
        for(const [name,attr] of Object.entries(g.geometry.attributes)) {
          const d=attr.itemSize
          geometry.setAttribute(name,new T.BufferAttribute(attr.array.subarray(a*d,b*d),d))
        }
        geometry.computeBoundingBox()
        geometry.computeBoundingSphere()
        pieces.push({...g,geometry,bounds:geometry.boundingBox,pot})
      }
      let first=0
      for(const {pot,start,end} of cuts) {
        piece(first,start)
        piece(start,end,pot)
        first=end
      }
      piece(first,g.geometry.attributes.position.count)
    }
    return { groups:pieces, atlas, walls, lamps, pots, charts }
  }
  return { local, finish }
}
