// Deterministic, integer shelf-packing of the diffuse irradiance atlas.
// Distinct UVs per chart prevent the light bleeding through carriage walls.
export const size = 2048
export function allocate(groups, collect) {
  const shelves = new Map()
  let used = 0, stamp = 0
  function place(w, h) {
    const shelf = shelves.get(h)
    if (shelf && shelf.x + w <= size) {
      shelf.x += w
      return [shelf.x - w, shelf.y]
    }
    const y = used
    used += h
    shelves.set(h, { y, x:w })
    return [0,y]
  }
  const span = (p,a,b) => Math.round(1000 * Math.hypot(p[a]-p[b], p[a+1]-p[b+1], p[a+2]-p[b+2]))/1000
  for (const { geometry, actor, quads } of groups) {
    if (actor) continue
    const { position, lighting } = geometry.attributes
    const p = position.array
    for (let t = 0; t < p.length / 9; t++) {
      const k = t * 9
      const quad = quads[t]
      const u = span(p,k,k+6), v = span(p,k,k+3)
      const x = Math.abs(p[k]), z = Math.abs(p[k+2])
      const far = x > 22.95 || z > 15.9 || p[k+1] < -.3
      const density = far ? 1 : u > 16 || v > 16 ? 7 : (Math.min(u,v) < .11 ? 8 : p[k+1]>3.6 ? 10 : 19)
      const tiny = !quad || far || u * v < .008
      let w = tiny ? 1 : Math.max(1, Math.min(104, Math.round(u*density)))
      let h = tiny ? 1 : Math.max(1, Math.min(104, Math.round(v*density)))
      if(h > 14) h = Math.ceil(h/8)*8
      if(w > 14) w = Math.ceil(w/8)*8
      const [a,b] = place(w,h)
      const r = (a + .501) / size, s = (b + .501)/size
      const q = (a + w - .501) / size, l = (b + h - .501)/size
      lighting.setXY(t*3, r, s); lighting.setXY(t*3+1, r, l); lighting.setXY(t*3+2, q, s)
      if (quad) {
        lighting.setXY(t*3+3, r, l); lighting.setXY(t*3+4, q, l); lighting.setXY(t*3+5, q, s)
      }
      stamp = Math.imul((stamp ^ (a + 2048*b) ^ ((w << 19) | h) ^ ((p[k]*1000)|0)), 16777619)>>>0
      if (collect) collect({geometry,t,quad,a,b,w,h})
      if (quad) t++
    }
  }
  return { used, stamp }
}
