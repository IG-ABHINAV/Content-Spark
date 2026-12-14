import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, DoorOpen, Eye, Footprints, Map, MoveUp, RotateCcw, UserRound, X } from 'lucide-react'
import { drive } from './driver'
import { stops } from './layout'
import { instruments, toolState } from './instruments'
import './explore.css'

function Stick({ input }) {
  const thumb = useRef(null)
  const active = useRef(null)
  function move(event) {
    if (event.pointerId !== active.current) return
    const r = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - r.left - r.width / 2) / (r.width * .32)
    const y = (event.clientY - r.top - r.height / 2) / (r.height * .32)
    const limit = Math.max(1, Math.hypot(x, y))
    input.current?.joystick(x / limit, y / limit)
    thumb.current.style.transform = 'translate(' + (x / limit * r.width * .32) + 'px,' + (y / limit * r.height * .32) + 'px)'
  }
  function release(event) {
    if (event.pointerId !== active.current) return
    active.current = null
    input.current?.joystick(0, 0)
    thumb.current.style.transform = ''
  }
  return (
    <div className="walk-stick" aria-hidden="true" onPointerDown={e => {
      if (active.current !== null) return
      e.currentTarget.setPointerCapture(e.pointerId)
      active.current = e.pointerId
      move(e)
    }} onPointerMove={move} onLostPointerCapture={release}>
      {[0, 90, 180, 270].map(turn => <i key={turn} style={{ transform: 'rotate(' + turn + 'deg)' }}>⌃</i>)}
      <span ref={thumb}><Footprints size={19} /></span>
    </div>
  )
}

function Plan({ panel, pose, jump, close, punches }) {
  return (
    <dialog ref={panel} aria-labelledby="walk-heading" onClose={close} className="walk-plan">
      <div className="walk-plan-head">
        <div><small>CONTENT SPARK</small><h2 id="walk-heading">Station guide</h2></div>
        <button type="button" aria-label="Close guide" onClick={() => panel.current.close()}><X /></button>
      </div>
      <p>Aim at a workstation and tap the eye or press E to inspect an object. Doors slide open as you approach. Use the door control on Platform 1 to open them early, or choose a room below.</p>
      <div className="walk-diagram">
        <svg viewBox="-23 -16 46 32" aria-hidden="true">
          <path d="M-22 -15.5H22V15.5H-22Z" fill="#e4cfad" />
          <path d="M-23 0H23" stroke="#9e7551" strokeWidth="2.9" />
          <path d="M-22 -5H22 M-22 5H22 M-19 -13V13 M19 -13V13"
            stroke="#fff3de" fill="none" strokeWidth=".5" strokeDasharray="1 .7" />
          {stops.map(({ x, z, name }, i) => <rect key={name} fill="#c09562" x={x - (i === 7 ? 5 : 3.5)}
            y={z - (i < 4 ? 1.7 : 3)} width={i === 7 ? 10 : 7} height={i < 4 ? 3.4 : 6} rx=".28" />)}
          <g transform={'translate(' + pose.x + ' ' + pose.z + ') rotate(' + pose.yaw * 180 / Math.PI + ')'}>
            <circle r="1.35" fill="#fff7df" />
            <path d="M0 -1.2L.84 .82L0 .45L-.84 .82Z" fill="#b73614" />
          </g>
        </svg>
        {stops.map((s, i) => <button type="button" key={s.name} style={{
          left: (50 + s.x / 46 * 100) + '%', top: (50 + s.z / 32 * 100) + '%',
          backgroundColor: i < 4 ? '#aa3b19' : '#244a43',
        }} onClick={() => jump(i)}>{s.name}</button>)}
      </div>
      <section className="walk-ticket" aria-label="Carriage ticket">
        <small>{punches === 15 ? 'Journey complete · All four stops' : 'Board each carriage to punch this ticket'}</small>
        <div>{stops.slice(0, 4).map((stop, i) => {
          const punched = !!(punches & (1 << i))
          return <span key={stop.name} data-punched={punched}>
            <i aria-hidden="true">{punched ? '✓' : '0' + (i + 1)}</i>
            {stop.name}<span className="sr-only">{punched ? ', visited' : ', not visited'}</span>
          </span>
        })}</div>
      </section>
      <p className="walk-desktop">WASD to walk, Shift to run. Drag or use ← → and Page Up / Down to look. E opens the workspace. V switches camera. Q opens this guide.</p>
      <p className="walk-phone">Move with the left stick. Drag anywhere else to look around. Inside a room, tap its name to open the workspace.</p>
      <p className="walk-attribution"><a href="/rail/character-license.txt" target="_blank" rel="noreferrer">Conductor · Microsoft Rocketbox &amp; Rohit Biradar · MIT</a></p>
      <button type="button" className="walk-reset" onClick={() => jump(-1)}><RotateCcw size={16} /> Return to Platform 1</button>
    </dialog>
  )
}

export default function Explore() {
  const canvas = useRef(null), compass = useRef(null), bearing = useRef(null)
  const input = useRef(null), panel = useRef(null)
  const navigate = useNavigate()
  const marker = useRef(null), lens = useRef(null)
  const [object, setObject] = useState(null)
  const inspect = useCallback(item => {
    if (!input.current) return
    input.current.focus(item)
    setObject(item)
    if (!lens.current.open) lens.current.showModal()
  }, [])
  function cycle(step) {
    const choices = instruments[object.i]
    inspect(choices[(object.slot + step + choices.length) % choices.length])
  }
  const [view, setView] = useState(false)
  const [gate, setGate] = useState({ index:-1, open:false })
  const [area, setArea] = useState({ index: -1, name: 'Platform 1' })
  const [origin, setOrigin] = useState({ x: 0, z: 0, yaw: 0 })
  const [punches, setPunches] = useState(() => {
    try { return Number(sessionStorage.getItem('spark:ticket:v1')) & 15 } catch { return 0 }
  })
  useEffect(() => {
    if (area.index >= 0 && area.index < 4) setPunches(previous => previous | (1 << area.index))
  }, [area.index])
  useEffect(() => {
    try { sessionStorage.setItem('spark:ticket:v1', String(punches)) } catch { /* no storage */ }
  }, [punches])
  const [failed, setFailed] = useState(false)
  const [hint, setHint] = useState(true)
  const [retry, setRetry] = useState(0)
  const enter = useCallback((i, item) => {
    if (stops[i]?.path) navigate(stops[i].path, { state: toolState(item) })
  }, [navigate])
  const openMap = useCallback(() => {
    if (!input.current) return
    setOrigin(input.current.position())
    input.current.paused(true)
    panel.current.showModal()
  }, [])
  useEffect(() => {
    try {
      input.current = drive(canvas.current, compass.current, bearing.current, {
        marker: marker.current, inspect,
        door: (index, open) => setGate({ index, open }),
        view: setView, area: (index, name) => setArea({ index, name }), enter, openMap, lost: () => setFailed(true),
      })
      canvas.current.focus({ preventScroll: true })
    } catch (error) {
      console.error('Unable to open station walk', error)
      setFailed(true)
    }
    const timeout = setTimeout(() => setHint(false), 8200)
    return () => {
      clearTimeout(timeout)
      input.current?.dispose()
      input.current = null
    }
  }, [enter, inspect, openMap, retry])
  const station = stops[area.index]
  return (
    <main className="walk" aria-label="Explore the Timeline Railway">
      <canvas className="walk-scene" ref={canvas} key={retry} tabIndex={0}
        aria-label="Railway walking view. Use WASD to move and drag to look. Q opens the guide." />
      <button ref={marker} hidden type="button" className="walk-marker" onClick={() => input.current?.inspect()}>
        <Eye size={17} aria-hidden="true" /><kbd className="walk-desktop" aria-hidden="true">E</kbd><span className="walk-phone walk-marker-name" aria-hidden="true" />
      </button>
      <nav className="walk-top" aria-label="Walking controls">
        <Link to="/" aria-label="Back to railway overview"><ArrowLeft /> <span className="walk-wide">Overview</span></Link>
        <div className="walk-tools">
          <button type="button" onClick={() => input.current?.changeView()} title="Switch camera (V)"
            aria-label={view ? 'Switch to first person' : 'Switch to third person'}>
            {view ? <UserRound /> : <Eye />} <span>{view ? 'Third' : 'First'} person</span>
          </button>
          <button type="button" onClick={openMap} aria-label="Station guide" title="Station guide (Q)"><Map /> Map</button>
        </div>
      </nav>
      <div className="walk-locator" aria-live="polite">
        <span className="walk-bearing"><MoveUp ref={compass} /><b ref={bearing}>N</b></span>
        {station ? station.name : area.name}
        {area.index >= 0 && area.index < 4 &&
          <small className="walk-stamp">{punches.toString(2).split('1').length - 1}/4</small>}
      </div>
      {hint && !station && <div className="walk-hint">
        <span className="walk-desktop">WASD to walk · Drag to look · Q for map</span>
        <span className="walk-phone">Left stick to walk · Drag to look · Tap nearby actions</span>
      </div>}
      <Stick input={input} />
      {!station && gate.index >= 0 && <button className="walk-enter walk-gate" type="button" onClick={() => input.current?.toggleDoor()}>
        <kbd className="walk-desktop">E</kbd>
        <DoorOpen size={18} aria-hidden="true" />
        {(gate.open ? 'Close ' : 'Open ') + stops[gate.index].name + ' doors'}
      </button>}
      {station && <button className="walk-enter" type="button" onClick={() => station.path ? enter(area.index) : openMap()}>
        {!station.path && <kbd className="walk-desktop">Q</kbd>}
        {station.path ? 'Open ' + station.name : 'Station guide'} <ArrowUpRight size={19} />
      </button>}
      <dialog ref={lens} className="walk-lens" aria-labelledby="instrument-name" onClose={() => {
        input.current?.focus(null)
        setObject(null)
        canvas.current?.focus({ preventScroll: true })
      }} onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          cycle(event.key === 'ArrowRight' ? 1 : -1)
        }
      }}>
        {object && <>
          <div className="walk-lens-caption" aria-live="polite">
            <small>{stops[object.i].name} · {object.slot + 1} / {instruments[object.i].length}</small>
            <h2 id="instrument-name">{object.name}</h2>
            <p>{object.hint}</p>
          </div>
          <button type="button" className="walk-lens-close" aria-label="Return to walk" onClick={() => lens.current.close()}><X size={19} /></button>
          <div className="walk-lens-actions">
            <button type="button" aria-label="Previous object" onClick={() => cycle(-1)}><ArrowLeft size={18} /></button>
            <button type="button" aria-label="Next object" onClick={() => cycle(1)}><ArrowLeft size={18} style={{ transform: 'rotate(180deg)' }} /></button>
            <button className="walk-lens-cta" type="button" onClick={() => enter(object.i, object)}>Open workspace <ArrowUpRight size={17} /></button>
          </div>
        </>}
      </dialog>
      <Plan panel={panel} punches={punches} pose={origin} jump={i => {
        input.current?.jump(i)
        panel.current.close()
      }} close={() => {
        input.current?.paused(false)
        canvas.current?.focus({ preventScroll: true })
      }} />
      {failed && <section className="walk-failure" role="alert">
        <h2>The walk was interrupted.</h2>
        <button type="button" onClick={() => { setFailed(false); setRetry(t => t + 1) }}>Try again</button>
        <Link to="/">Return to overview</Link>
      </section>}
    </main>
  )
}
