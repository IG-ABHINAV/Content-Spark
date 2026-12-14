// Metres. +Z points towards the southern entrance, +X towards the water tower.
export const stops = [
  { name: 'Idea', path: '/suggestions', x: -12, z: 0, color: '#f4dfba' },
  { name: 'Draft', path: '/generator', x: -4, z: 0, color: '#f3cf9e' },
  { name: 'Schedule', path: '/calendar', x: 4, z: 0, color: '#df4c20' },
  { name: 'Export', path: '/export', x: 12, z: 0, color: '#ab3520' },
  { name: 'Templates', path: '/templates', x: -13, z: 10, color: '#ad4d28' },
  { name: 'Depot', path: '/history', x: 13, z: 10, color: '#995831' },
  { name: 'Signal Tower', path: '/insights', x: 0, z: -10, color: '#344e4b' },
  { name: 'Ticket hall', x: 0, z: 10, color: '#90351f' },
]
export const start = { x: -6.58, z: 6.45, yaw: .1315, pitch: -.065 }
export const bounds = { x: 22.55, z: 15.5 }

export function destination(i) {
  if (i < 0) return start
  const { x, z } = stops[i]
  return i < 4 ? { x: x - .904, z: .597, yaw: .909, pitch: -.12 }
    : { x: x - .23, z: z + (z > 0 ? -1.58 : 1.58), yaw: z > 0 ? Math.PI : 0, pitch: -.08 }
}

export function currentStop({ x, z }) {
  if (Math.abs(z) < 1.71 && Math.abs(x) < 16) return Math.floor((x + 16) / 8)
  return stops.findIndex((s, i) => i >= 4 && Math.abs(s.x - x) < (i === 7 ? 5.1 : 3.55) && Math.abs(s.z - z) < 3.07)
}

// Signed clearance to the nearest wall. A narrow walking radius and per-axis
// sliding keep doorways usable, even on a diagonally held thumbstick.
export function blocked(walls, x, z, r = .207) {
  if (Math.abs(x) > bounds.x || Math.abs(z) > bounds.z) return true
  for (const [left, right, front, back] of walls) {
    if (x > left - r && x < right + r && z > front - r && z < back + r) return true
  }
  return false
}

export function walk(walls, pose, dx, dz) {
  const count = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .11)
  for (let i = 0; i < count; i++) {
    if (!blocked(walls, pose.x + dx / count, pose.z)) pose.x += dx / count
    if (!blocked(walls, pose.x, pose.z + dz / count)) pose.z += dz / count
  }
}
