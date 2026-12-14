// Profiles are sampled by projected size. The identical continuous surface
// drives the lacquered table lamps from far silhouette to the macro master.
export const tierSize = {
  silhouette: [16, 18], low: [32, 36], standard: [68, 80], high: [144, 128], master: [768, 384],
}
export function profileRadius(t, angle) {
  const base = .081 + .139 * Math.pow(1 - t, 1.6)
  const lip = .008 * Math.exp(-Math.pow((t - .034) / .022, 2))
  const rim = .007 * Math.exp(-Math.pow((t - .966) / .03, 2))
  const flute = (.0064 * Math.sin(Math.PI * t) + .0010) * Math.cos(angle * 24)
  // Thin drawn rings on the raised collars. No stack of floating cylinders.
  const thread = .0008 * Math.cos(t * 260) * (t < .1 || t > .89 ? 1 : .18)
  return base + lip + rim + flute + thread
}
export function lampShell(radial, rows) {
  const points = new Float32Array((radial + 1) * (rows + 1) * 3)
  let i = 0
  for (let y = 0; y <= rows; y++) {
    const t = y / rows
    for (let s = 0; s <= radial; s++) {
      const a = 2 * Math.PI * s / radial
      const r = profileRadius(t, a)
      points[i++] = r * Math.sin(a)
      points[i++] = .21 * t
      points[i++] = r * Math.cos(a)
    }
  }
  const indices = new (points.length / 3 > 65535 ? Uint32Array : Uint16Array)(radial * rows * 6)
  for (let y = 0, ptr = 0; y < rows; y++) {
    for (let x = 0; x < radial; x++) {
      const a = y * (radial + 1) + x
      indices[ptr++] = a; indices[ptr++] = a + 1; indices[ptr++] = a + radial + 1
      indices[ptr++] = a + 1; indices[ptr++] = a + radial + 2; indices[ptr++] = a + radial + 1
    }
  }
  return { points, indices }
}
export function budget(memory, cores, dataSaver = false) {
  if (dataSaver || memory <= 3 || cores <= 4) return 0
  return memory >= 8 && cores >= 8 ? 2 : 1
}
export function qualityLevel(tier, distance, diameter, ratio) {
  if (distance > 2.8 || diameter < 64 || ratio < .7 || !tier) return 'silhouette'
  if (distance > 1.45 || diameter < 135 || ratio < .85) return 'low'
  return tier > 1 && diameter > 250 && ratio >= 1 ? 'high' : 'standard'
}

// Bound the initial back buffer before the frame governor has measurements.
// Balanced/fine GPUs retain the full quality ceiling; CSS and touch sizes do not change.
export function initialRatio(width, height, dpr, light) {
  return Math.min(dpr, light ? 1.25 : 1.65, Math.sqrt((light ? 900000 : 1960000)/(width*height)))
}
