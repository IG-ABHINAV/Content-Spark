import * as T from 'three'
import { currentStop, blocked, destination, start, walk } from './layout'
import { doorController, doorVisible } from './doors'
import { makeLens } from './lens'
import { initialRatio } from './craft'
import { makeWorld } from './world'
import { createPainter } from './painter'

const limit = T.MathUtils.clamp
const storage = 'spark:walk:v1'
const keys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyV',
  'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ShiftLeft', 'ShiftRight', 'PageUp', 'PageDown'])
export function drive(canvas, compass, output, callbacks) {
  const world = makeWorld()
  const painter = createPainter(canvas, world, wake)
  const local = world.groups.find(g => g.actor === 'local')
  const camera = new T.PerspectiveCamera(67, 1, .045, 99)
  const volume = new T.Frustum()
  const clip = new T.Matrix4()
  const actor = new T.Matrix4()
  const rig={matrix:actor,arm:0,step:0,gait:0,sim:0}
  const temp = new T.Matrix4()
  const box = new T.Box3()
  const held = new Set()
  const listeners = new AbortController()
  const signal = listeners.signal
  const pose = { ...start }
  const stick = { x: 0, y: 0 }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const doors = doorController(world, reduced)
  const lens = makeLens(camera, reduced, callbacks.marker)
  let lastGate = -1, lastOpen = false
  let third = false, pause = false, look = null
  let frame, last = 0, sim = 0, gait = 0, step = 0, lastIdle = 0, dirty = true
  let previousStop = -2, lastStatus = '', viewWidth = 0, viewHeight = 0, ratio, maxRatio, late = 0
  let motionBudget = 0
  function save() {
    try { sessionStorage.setItem(storage, JSON.stringify({ ...pose, third })) } catch { /* disabled */ }
  }
  try {
    const stored = JSON.parse(sessionStorage.getItem(storage))
    if (stored && ['x', 'z', 'yaw', 'pitch'].every(k => Number.isFinite(stored[k]))
      && !blocked(world.walls, stored.x, stored.z)) {
      for (const k of Object.keys(pose)) pose[k] = stored[k]
      third = stored.third === true
    }
  } catch { /* private mode */ }
  function clear() {
    look = null
    held.clear()
    stick.x = stick.y = 0
    step = 0
  }
  function resize() {
    viewWidth = canvas.clientWidth
    viewHeight = canvas.clientHeight
    if (!viewWidth || !viewHeight) return
    maxRatio = initialRatio(viewWidth, viewHeight, devicePixelRatio || 1, painter.gpu && canvas.dataset.tier === 'light')
    motionBudget = 0
    late = 0
    ratio = maxRatio
    painter.resize(viewWidth, viewHeight, ratio)
    camera.aspect = viewWidth / viewHeight
    camera.fov = camera.aspect < .96 ? 79 : 66
    camera.updateProjectionMatrix()
    dirty = true
  }
  function move(dt) {
    const down = key => Number(held.has(key))
    const pan = down('ArrowRight') - down('ArrowLeft')
    const tilt = down('PageUp') - down('PageDown')
    if (pan || tilt) {
      pose.yaw += dt * 1.785 * pan
      pose.pitch = limit(pose.pitch + dt * 1.49 * tilt, -1.39, 1.39)
      dirty = true
    }
    const strafe = down('KeyD') - down('KeyA') + stick.x
    const forward = down('KeyW') - down('KeyS') + down('ArrowUp') - down('ArrowDown') - stick.y
    const speed = (down('ShiftLeft') || down('ShiftRight')) ? 4.83 : 2.981
    const amount = Math.hypot(strafe, forward)
    const scale = speed * dt / Math.max(amount, 1)
    if (amount > .02) {
      const c = Math.cos(pose.yaw), s = Math.sin(pose.yaw)
      walk(world.walls, pose, (c * strafe + s * forward) * scale, (s * strafe - c * forward) * scale)
      gait += Math.min(1, amount) * speed * dt * 3.926
      step = 1
      dirty = true
    } else if (step > 0) {
      step = Math.max(0, step - dt * 7)
      dirty = true
    }
  }
  function placeCamera(dt) {
    const { x, z, yaw, pitch } = pose
    const s = Math.sin(yaw), c = Math.cos(yaw)
    let arm = 0
    if (third) {
      for (let k = .08; k <= 2.473; k += .08) {
        if (blocked(world.walls, x - s * k, z + c * k, .173)) break
        arm = k
      }
    }
    // Do not let the back of the cap fill the frame at a wall. Pull into
    // eye level in tight corners; regain the trailing view once clear.
    if (arm < (camera.aspect < .8 ? 1.34 : 1.06)) arm = 0
    const offset = arm ? limit((2.22 - arm) * .4, .08, .34) : 0
    const dx = x - s * arm, dz = z + c * arm
    const shoulder = blocked(world.walls, dx + c * offset, dz + s * offset, .164) ? 0 : offset
    const bob = reduced ? 0 : step * .024 * Math.sin(gait * 2)
    const y = 1.533 + bob + arm * .239
    camera.position.set(dx + c * shoulder, y, dz + s * shoulder)
    camera.rotation.set(pitch - arm * .131, -yaw, 0, 'YXZ')
    lens.apply(dt)
    if (lens.item || lens.moving) arm = 0
    camera.updateMatrixWorld()
    volume.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    actor.makeRotationY(-yaw).setPosition(x, bob, z)
    Object.assign(rig,{ arm,step,gait,sim })
    if (doors.advance(pose, camera.position, dt)) dirty = true
    if (lastGate !== doors.focus || lastOpen !== doors.open) {
      lastGate = doors.focus
      lastOpen = doors.open
      callbacks.door?.(doors.focus,doors.open)
    }
    let visible = 0
    for (const g of world.groups) {
      if (g.actor === 'local') {
        g.matrix.makeTranslation((sim * 6.51 + 44) % 116 - 51, 0, -20.5)
      } else if (g.actor && !g.door) {
        if (!arm) {
          g.visible = false
          continue
        }
        g.matrix.copy(actor)
        if (g.actor !== 'porter') {
          const upper = g.actor.startsWith('arm')
          const s = Number(g.actor.slice(3))
          const swing = Math.sin(gait) * s * step * (upper ? -.44 : .59)
          g.matrix.multiply(temp.makeRotationX(swing).setPosition(0, upper ? 1.19 : .715, 0))
        }
      }
      if (g.door && !doorVisible(g.door,camera.position,!painter.gpu || canvas.dataset.tier==='light',
        !!(motionBudget || step || look || doors.moving))) {
        g.visible = false
        continue
      }
      const bounds = g.actor ? box.copy(g.bounds).applyMatrix4(g.matrix) : g.bounds
      // Keep walls, entrances, labels and moving actors. Small fixtures
      // beyond arm's reach yield first under sustained software pressure.
      const fixture = !g.actor && g.range <= 15
      const factor = painter.gpu ? 1 : (motionBudget && fixture ? motionBudget<=69000 ? .36 : .55 : .85)
      const reach = g.range * factor
      g.visible = volume.intersectsBox(bounds) && bounds.distanceToPoint(camera.position) <= reach
      if (g.visible) visible++
    }
    // Local diagnostics for testing visibility budget, never transmitted.
    canvas.dataset.cells = visible + '/' + world.groups.length
    canvas.dataset.camera = third ? 'third' : 'first'
  }
  function report() {
    const idx = currentStop(pose)
    lens.track(idx, pose)
    const area = idx >= 0 ? '' : Math.abs(pose.x) > 16 && Math.abs(pose.z) < 2.3 ? 'Crossing'
      : pose.z > 0 ? 'Platform 1' : 'Platform 2'
    if (idx !== previousStop || area !== lastStatus) {
      previousStop = idx
      lastStatus = area
      callbacks.area(idx, area)
    }
    const angle = ((Math.round(pose.yaw * 4 / Math.PI) % 8) + 8) % 8
    const bearing = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][angle]
    if (output.textContent !== bearing) output.textContent = bearing
    compass.style.transform = 'rotate(' + pose.yaw + 'rad)'
  }
  function tick(now) {
    frame = 0
    if (document.hidden || pause) return
    const elapsed = now - last
    // When standing still the only movement is the local train to the north.
    if (lens.moving) dirty = true
    const idle = !doors.moving && !motionBudget && !dirty && !held.size && !look && !step && !stick.x && !stick.y
    const trainVisible = !reduced && local.visible
    if (idle && (reduced || now - lastIdle < (trainVisible || (third && painter.gpu) ? (painter.gpu ? 41 : 101) : 295))) {
      if (!reduced) frame = requestAnimationFrame(tick)
      return
    }
    const dt = limit(elapsed / 1000, 0, .084)
    last = now
    if (!reduced) sim += Math.min(elapsed, 340) / 1000
    if (idle) {
      lastIdle = now
      // Only the local train moves in a settled first-person shot. Test
      // that one box against the last camera rather than re-test every
      // carriage, prop, light and marker while it is still out of shot.
      if (!trainVisible && !(third && painter.gpu)) {
        local.matrix.makeTranslation((sim * 6.51 + 44) % 116 - 51, 0, -20.5)
        if (!volume.intersectsBox(box.copy(local.bounds).applyMatrix4(local.matrix))) {
          frame = requestAnimationFrame(tick)
          return
        }
      }
    }
    move(dt)
    if (!painter.gpu) {
      // The software renderer has a separate 390k-pixel ceiling. A DPR
      // adjustment alone would have no effect on larger displays. Work in
      // pixels while walking or looking, then redraw the full view at rest.
      const active = !!(lens.moving || doors.moving && !reduced || look || step || stick.x || stick.y || held.size)
      if (active && motionBudget && elapsed > 62) late = Math.min(4, late + 1)
      else if (!active) late = 0
      const pixels = !active ? 0 : late >= 4 ? 69000 : 118000
      if (pixels !== motionBudget && viewWidth && viewHeight) {
        motionBudget = pixels
        ratio = pixels ? Math.min(maxRatio, Math.sqrt(pixels / (viewWidth * viewHeight))) : maxRatio
        painter.resize(viewWidth, viewHeight, ratio)
        dirty = true
      }
    } else {
      if (!idle && elapsed > 47 && elapsed < 190) late++
      else if (!idle) late = Math.max(late - 1, 0)
      if (late >= 8 && ratio > .7) {
        ratio = Math.max(.69, ratio * .8)
        painter.resize(viewWidth, viewHeight, ratio)
        late = 0
      }
    }
    placeCamera(dt)
    report()
    if (dirty || trainVisible || local.visible || (third && rig.arm && painter.gpu)) painter.draw(camera, world.groups,rig)
    dirty = false
    frame = requestAnimationFrame(tick)
  }
  function wake() {
    dirty = true
    if (!frame && !pause && !document.hidden) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  function toggleDoor() {
    if (doors.toggle()) wake()
  }
  function changeView() {
    third = !third
    callbacks.view(third)
    wake()
  }
  function jump(index) {
    clear()
    Object.assign(pose, destination(index))
    wake()
    save()
  }
  const observer = new ResizeObserver(() => { resize(); wake() })
  observer.observe(canvas)
  canvas.addEventListener('pointerdown', event => {
    if (look || pause || lens.item || event.button !== 0) return
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(event.pointerId)
    look = { x: event.clientX, y: event.clientY, id: event.pointerId }
    wake()
  }, { signal })
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== look?.id || pause) return
    const k = event.pointerType === 'mouse' ? .0058 : .0075
    pose.yaw += (event.clientX - look.x) * k
    pose.pitch = limit(pose.pitch - (event.clientY - look.y) * k, -1.39, 1.39)
    look.x = event.clientX
    look.y = event.clientY
    wake()
  }, { signal })
  canvas.addEventListener('lostpointercapture', event => { if (event.pointerId === look?.id) look = null }, { signal })
  window.addEventListener('keydown', e => {
    if (pause || lens.item || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !keys.has(e.code)) return
    if (e.target.closest?.('input,textarea,select,[contenteditable]')) return
    e.preventDefault()
    if (e.repeat) return
    if (e.code === 'KeyV') changeView()
    else if (e.code === 'KeyE') {
      if (doors.focus >= 0 && currentStop(pose) < 0) toggleDoor()
      else if (lens.near && callbacks.inspect) callbacks.inspect(lens.near)
      else callbacks.enter(currentStop(pose))
    }
    else if (e.code === 'KeyR') jump(-1)
    else if (e.code === 'KeyQ') callbacks.openMap()
    else held.add(e.code)
    wake()
  }, { signal })
  window.addEventListener('keyup', e => held.delete(e.code), { signal })
  window.addEventListener('blur', clear, { signal })
  document.addEventListener('visibilitychange', () => {
    clear()
    if (document.hidden) save()
    else wake()
  }, { signal })
  window.addEventListener('pagehide', save, { signal })
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); callbacks.lost() }, { signal })
  resize()
  callbacks.view(third)
  canvas.dataset.renderer = painter.gpu ? 'webgl2' : 'software'
  wake()
  return {
    changeView, jump, toggleDoor,
    inspect() { if (lens.near) callbacks.inspect?.(lens.near) },
    focus(item) { clear(); lens.focus(item); wake() },
    joystick(x, y) { if (lens.item) return; stick.x = x; stick.y = y; wake() },
    paused(flag) { clear(); pause = flag; if (!flag) wake() },
    position() { return { ...pose } },
    dispose() {
      save()
      listeners.abort()
      cancelAnimationFrame(frame)
      observer.disconnect()
      painter.dispose()
      for (const g of world.groups) g.geometry.dispose()
    },
  }
}
