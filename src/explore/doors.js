// Platform 1 • travelling vestibule leaves. All dimensions in metres.
// Four pairs share two sets of tooling. No external geometry or image requests.
import * as T from 'three'
import { stops } from './layout.js'

const brass = '#d6ad6a', edge = '#ffdc8c', aged = '#90562b', seal = '#211b18'
const timber = '#88472c', shadow = '#49261b'
const varnish = ['#174a41', '#792e21']
export const doorZ = 1.68
export const thresholds = stops.slice(0, 4).map(s => s.x - 1.804)
const openAt = 2.37, closeAt = 2.95
const smooth = t => t*t*(3 - 2*t)
const clamp = t => Math.min(1, Math.max(0, t))

// Long lights cut through the steel rather than fake black painted panes.
// The arch, gasket and bead are concentric, with the same spring line.
function light(r, bottom) {
  const path = new T.Path()
  path.moveTo(-r,bottom)
  path.lineTo(-r,1.875)
  path.absarc(0,1.875,r,Math.PI,0,true)
  path.lineTo(r,bottom)
  path.closePath()
  return path
}

function shell(radius, bottom) {
  const contour = new T.Shape()
  if (radius) contour.curves = light(radius, bottom).curves
  else {
    contour.moveTo(-.374,.069)
    contour.lineTo(-.374,2.27)
    contour.lineTo(.374,2.27)
    contour.lineTo(.374,.069)
    contour.closePath()
  }
  return contour
}

// Flatten tiny fittings during movement: two arched leaves use the same
// draw material and UV sheet as the whole railway. No switch to a poster.
function relief(ctx, paint, side) {
  ctx.scale(side,1)
  function fill(x,y,w,h,ink) {
    ctx.fillStyle=ink
    ctx.fillRect(x-w/2,y-h/2,w,h)
  }
  fill(0,1.17,.8,2.23,seal)
  fill(0,1.17,.746,2.21,paint)
  for(const x of [-.316,.316]) {
    fill(x,1.18,.051,2.168,timber)
    fill(x+.019,1.17,.008,2.179,edge)
  }
  for(const [r,ink] of [[.289,shadow],[.282,brass],[.257,seal]]){
    ctx.fillStyle=ink
    ctx.beginPath()
    ctx.arc(0,1.875,r,0,Math.PI)
    ctx.lineTo(-r,1.298-r)
    ctx.lineTo(r,1.298-r)
    ctx.fill()
  }
  fill(0,.52,.583,.735,shadow)
  fill(0,.52,.553,.706,brass)
  fill(0,.52,.532,.683,paint)
  fill(0,.957,.632,.060,timber)
  fill(0,.987,.643,.014,edge)
  fill(0,.139,.72,.091,aged)
  fill(0,.174,.718,.015,brass)
  for(const y of [.553,.689])for(const sign of [-1,1]){
    ctx.save()
    ctx.translate(.018,y+sign*.027)
    ctx.rotate(-sign*.203)
    fill(0,0,.274,.019,brass)
    ctx.restore()
  }
  fill(-.321,1.242,.089,.412,aged)
  fill(-.321,1.242,.068,.325,seal)
  fill(-.322,1.242,.032,.277,edge)
  for(const y of [2.203,.221])fill(0,y,.62,.014,brass)
  for(let i=0;i<5;i++){
    fill(0,.282+i*.031,.401,.019,seal)
    fill(0,.290+i*.031,.407,.009,aged)
  }
  fill(0,1.17,.8,2.23,'rgba(21,11,7,.13)')
}

export function castDoors(f) {
  for (const [style, paint] of varnish.entries()) for (const side of [-1, 1]) {
    const id = 'gate:' + style + ':' + side
    const travel = f.local(0,0,1,id+':travel')
    const silhouette = shell()
    silhouette.holes.push(light(.236,1.068))
    travel.travelling(silhouette,style*2 + Number(side>0),ctx=>relief(ctx,paint,side))
    travel.block(0,1.878,0,.486,.029,.056,brass)
    travel.block(0,2.001,0,.023,.248,.047,brass)
    const g = f.local(0,0,1,id)
    // The centre rubber seals compress against one another. The slide rail
    // fits inside the envelope of the original 155 mm thick coach wall.
    const frame = shell()
    frame.holes.push(light(.265,1.036))
    g.cast('body',frame,.054,.004,paint)
    for (const [name,r,b,ir,ib,depth,colour] of [
      ['recess',.289,1.009,.250,1.052,.067,shadow],
      ['brass',.282,1.017,.258,1.045,.076,brass],
      ['gasket',.256,1.048,.236,1.068,.056,seal],
    ]) {
      const section = shell(r,b)
      section.holes.push(light(ir,ib))
      g.cast(name,section,depth,.002,colour)
    }
    g.block(-side*.382,1.169,0,.021,2.203,.07,seal)
    g.block(side*.376,1.169,0,.032,2.203,.069,shadow)
    g.block(0,1.878,0,.486,.029,.056,brass)
    g.block(0,2.001,0,.023,.248,.047,brass)
    for (const face of [-1,1]) {
      const panel = (x,y,z,w,h,d,c,rz=0) => g.block(x*side,y,z*face,w,h,d,c,rz*side)
      for (const x of [-.316,.316]) {
        panel(x,1.18,.035,.051,2.168,.017,timber)
        panel(x+.019,1.17,.046,.008,2.179,.008,edge)
      }
      panel(0,.52,.036,.583,.735,.022,shadow)
      panel(0,.52,.049,.553,.706,.012,brass)
      panel(0,.52,.058,.532,.683,.013,paint)
      panel(0,.957,.041,.632,.060,.024,timber)
      panel(0,.987,.057,.643,.014,.011,edge)
      panel(0,.139,.040,.72,.091,.018,aged)
      panel(0,.174,.054,.718,.015,.013,brass)
      // Travel chevrons in beaten brass straddle the central seam.
      for(const y of [.553,.689]) for(const sign of [-1,1]){
        panel(.018,y+sign*.027,.068,.274,.019,.008,brass,-sign*.203)
      }
      // Guarded hand plate with inset shadow, bright escutcheon and grip.
      panel(-.321,1.242,.048,.089,.412,.026,aged)
      panel(-.321,1.242,.061,.068,.325,.012,seal)
      for(const y of [1.117,1.368]) panel(-.322,y,.073,.041,.045,.025,brass)
      g.drum(-side*.322,1.242,face*.086,.016,.277,edge,'y',9)
      for(const y of [2.203,.221])panel(0,y,.044,.62,.014,.015,brass)
    }
    // Separate range-clipped hardware batch: louvres, protective kick strip,
    // domed lock cups, screw slots, glazing fillets and tapered end caps.
    const d = f.local(0,0,1,id+':trim')
    for(const face of [-1,1]) {
      for(let i=0;i<5;i++){
        const y=.282+i*.031
        d.block(0,y,.065*face,.401,.019,.009,seal)
        d.block(0,y+.008,.073*face,.407,.009,.013,aged,0,.4*face)
      }
      for(const x of [-.266,.266])for(const y of [.137,.939,2.218]){
        d.drum(x,y,.056*face,.016,.017,brass,'z',7)
        d.block(x,y,.066*face,.021,.004,.006,shadow,1.97*y+x)
      }
      for(const y of [1.062,1.425]) {
        const x = -.322*side
        d.drum(x,y,.066*face,.019,.012,brass,'z',9)
        d.block(x,y,.074*face,.027,.004,.005,shadow,y+.27*face)
      }
      for (const y of [1.104,1.38]) d.drum(-side*.322,y,.086*face,.022,.024,aged,'y',11)
      for(const x of [-.246,.246]) d.block(x,1.477,.028*face,.009,.815,.008,edge)
      for(const dir of [-1,1]) d.beam(0,1.875,.013*face,dir*.174,2.049,.013*face,.012,brass)
    }
  }
}

// Moving leaves are excluded from the irradiance atlas. Copy only their
// transform/bounds metadata for the second coach of each colour.
export function installDoors(world) {
  for (const group of world.groups.slice()) {
    if (!group.actor.startsWith('gate:')) continue
    const [,style,side,kind] = group.actor.split(':')
    const index = Number(style)*2
    group.door = { index, side:Number(side), trim:kind==='trim', travel:kind==='travel' }
    group.range = group.door.trim ? 5.8 : 44
    group.matrix.makeTranslation(thresholds[index]+Number(side)*.392,0,doorZ)
    world.groups.push({ ...group, matrix:new T.Matrix4().makeTranslation(thresholds[index+1]+Number(side)*.392,0,doorZ), door:{ ...group.door, index:index+1 } })
  }
  return world
}

// One representation per leaf, not one copy per frame. Select before mesh
// submission, and independently of the static lighting/botanical passes.
export function doorVisible(door, camera, low, moving) {
  const dx = camera.x - thresholds[door.index], dz = camera.z - doorZ
  const dist2 = dx*dx + dz*dz
  const travel = low ? moving || dist2>26 : dist2>77
  if (door.travel) return travel
  if (travel) return false
  return !door.trim || dist2 < (low?14:32)
}
export function doorController(world, reduced=false) {
  const pairs = thresholds.map(x => ({ x, progress:0, open:false }))
  const slides = world.groups.filter(g => g.door)
  function place() {
    for(const g of slides) {
      const { index,side } = g.door, pair = pairs[index]
      g.matrix.makeTranslation(pair.x + side*(.392+.807*smooth(pair.progress)), 0, doorZ)
    }
  }
  place()
  return {
    focus:-1, open:false, moving:false,
    toggle() {
      if (this.focus<0) return false
      const pair = pairs[this.focus]
      this.open = pair.open = !pair.open
      this.moving = true
      return true
    },
    // Use the nearest point on the full aperture, not a small trigger at
    // the centre. A trailing camera passing the door also keeps it parked.
    advance(pose,camera,dt) {
      let changed = false
      this.focus = -1
      this.open = this.moving = false
      for (const [i,pair] of pairs.entries()) {
        const dx = pair.x - pose.x, dz = pose.z - doorZ
        const dist = Math.hypot(Math.max(0,Math.abs(dx)-.78),dz)
        const eye = Math.hypot(Math.max(0,Math.abs(camera.x-pair.x)-.78),camera.z-doorZ)
        const span = Math.min(dist,eye)
        const ahead = (Math.sin(pose.yaw)*dx+Math.cos(pose.yaw)*dz)/Math.max(.001,Math.hypot(dx,dz))
        const facing = dz>0 && Math.abs(dx)<3.5 && dist<5.3 && ahead>.79 && Math.abs(pose.pitch)<.84
        // Hysteresis stops a door rattling at the trigger line. The camera
        // cannot trap the user inside when entering from the rear platform.
        if (dist<openAt || eye<1.40) pair.open = true
        else if (dist>closeAt && !facing && eye>1.5) pair.open = false
        if (facing && dist>=openAt && eye>=1.40) {
          this.focus=i
          this.open=pair.open
        }
        const goal = Number(pair.open)
        const previous = pair.progress
        const step = dt * (goal ? 1.97 : 1.42)
        pair.progress = reduced ? goal : clamp(previous + (goal?step:-step))
        // Even on slow frames, sprint or position restore, the moving leaves
        // are guaranteed clear of the visitor as they reach the doorway.
        pair.progress = Math.max(pair.progress,clamp((1.40-span)/.91))
        if(pair.progress!==previous) changed = true
        if(pair.progress!==goal) this.moving = true
      }
      if(changed) place()
      return changed
    },
  }
}
