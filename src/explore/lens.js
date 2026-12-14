import * as T from 'three'
import { closestInstrument } from './instruments.js'

// The player never teleports to the prop. Interpolate only the view, so
// closing the lens or returning from a tool always restores the walking pose.
export function makeLens(camera, reduced, marker) {
  const point = new T.Vector3()
  const from = new T.Vector3(), to = new T.Vector3()
  const initial = new T.Quaternion(), desired = new T.Quaternion()
  const angles = new T.Euler(0, 0, 0, 'YXZ')
  let target = null, candidate = null, elapsed = 1

  function hide() {
    if (marker) marker.hidden = true
    candidate = null
  }

  function focus(item) {
    from.copy(camera.position)
    initial.copy(camera.quaternion)
    target = item
    hide()
    elapsed = reduced ? 1 : 0
  }

  return {
    get item() { return target },
    get near() { return candidate },
    get moving() { return elapsed < 1 },
    focus,
    apply(dt) {
      if (!target && elapsed >= 1) return
      elapsed = Math.min(1, elapsed + dt / .47)
      if (!target) {
        to.copy(camera.position)
        desired.copy(camera.quaternion)
      } else {
        const { x, y, z, dir } = target
        const distance = camera.aspect < .9 ? 1.17 : .94
        const lift = y > 1.6 ? .11 : .38
        to.set(x, y + lift, z + distance * dir)
        // Look a little below the object to leave the lower third for controls.
        desired.setFromEuler(angles.set(-Math.atan2(lift, distance) - .115, dir === 1 ? 0 : Math.PI, 0))
      }
      const mix = elapsed * elapsed * (3 - 2 * elapsed)
      camera.position.lerpVectors(from, to, mix)
      camera.quaternion.slerpQuaternions(initial, desired, mix)
    },
    track(index, pose) {
      if (!marker || target || elapsed < 1) return
      const next = closestInstrument(index, pose, camera, point)
      if (!next) { if (candidate) hide(); return }
      point.set(next.x, next.y, next.z).project(camera)
      if (candidate !== next) {
        marker.setAttribute('aria-label', 'Inspect ' + next.name)
        marker.title = 'Inspect ' + next.name
        const label = marker.querySelector('.walk-marker-name')
        if (label) label.textContent = marker.title
        marker.hidden = false
        candidate = next
      }
      marker.style.left = ((1 + point.x) * 50).toFixed(2) + '%'
      marker.style.top = ((1 - point.y) * 50).toFixed(2) + '%'
    },
  }
}
