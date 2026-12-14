import { castDoors, installDoors } from './doors'
import { foundry } from './foundry'
import { stops } from './layout'
import { analogue, bench, dark, gold, linen, metal, parcel, pine, plant, red, tile, wood, workstation } from './workshops'

const cream = '#e5d2ac', iron = '#353232', slate = '#56716a'
const both = [-1, 1]
const pi = Math.PI

function coach(f, { name, x, color }, i) {
  const g = f.local(x)
  const { block, beam, drum, sign, near, wall } = g
  block(0, -.1, 0, 7.98, .2, 3.43, '#644634')
  block(0, -.41, 0, 7.8, .48, 3.21, iron)
  block(0, .003, 0, 7.81, .008, 1.53, '#946048')
  // Segmented barrel vault with oak ribs and a contrasting roof cap.
  for (const s of both) {
    block(0, 2.97, s * 1.4, 7.97, .18, .98, metal, 0, s * .36)
    block(0, 3.105, s * .73, 7.96, .155, .57, slate, 0, s * .15)
    block(0, 3.215, s * 1.33, 7.94, .062, .135, dark)
  }
  block(0, 3.155, 0, 7.97, .18, 1.06, metal)
  block(0, 3.27, 0, 6.87, .17, .95, '#4a615e')
  for (let j = -3; j <= 3; j++) {
    block(j, 3.005, 0, .071, .11, 2, wood)
    for (const s of both) {
      beam(j, 3.01, s * .91, j, 2.722, s * 1.69, .085, wood)
      if (s > 0 || j < 0 || j > 2) block(j, 2.48, s * 1.564, .08, .53, .074, wood)
    }
    if (!(j % 2)) {
      drum(j, 2.91, 0, .199, .11, gold)
      drum(j, 2.82, 0, .158, .091, '#ffedac')
    }
  }
  for (const s of both) {
    // A central gangway passes between coaches; the two outer ends close.
    const end = (i === 0 && s < 0) || (i === 3 && s > 0)
    block(s * 3.937, 2.65, 0, .11, .69, 3.27, pine)
    if (end) {
      g.solid(s * 3.933, 1.13, 0, .142, 2.36, 3.31, wood)
      sign(s * 3.844, 1.6, 0, 1.7, .44, 'END OF LINE', pine, linen, -s * pi / 2)
      for (const z of both) drum(s * 4.04, .66, z * 1.1, .145, .14, red, 'x')
    } else {
      for (const z of both) g.solid(s * 3.94, 1.15, z * 1.236, .118, 2.3, .875, wood)
    }
    block(s * 3.85, 2.323, 0, .11, .1, 1.68, gold)
    for (const z of both) block(s * 3.85, 1.18, z * .798, .113, 2.28, .085, gold)
    block(0, 2.597, s * 1.68, 7.88, .468, .158, i<2?'#174a41':'#792e21')
    block(0, 2.824, s * 1.725, 7.974, .113, .186, '#efad58')
    block(0, 2.333, s * 1.69, 7.964, .113, .15, '#a35b32')
    block(-1.8, 2.58, s * 1.773, 1.65, .38, .08, pine)
    sign(-1.8, 2.58, s * 1.823, 1.6, .352, '0' + (i + 1) + '   ' + name.toUpperCase(), pine, linen, s < 0 ? pi : 0)
    // Full-height double-sided doors between x=-2.59 and -1.01.
    for (const [p, w] of [[-3.3, 1.34], [1.51, 4.94]]) {
      wall(p, s * 1.68, w, .155)
      block(p, .499, s * 1.68, w, .999, .16, color)
      block(p, .111, s * 1.691, w, .11, .184, dark)
      block(p, .9, s * 1.695, w, .061, .167, gold)
      block(p, .864, s * 1.548, w, .155, .15, wood)
      block(p, .969, s * 1.657, w, .085, .24, metal)
    }
    for (const a of [-3.85, -2.697, -.916, .09, 2.78, 3.876]) {
      block(a, 1.631, s * 1.68, .154, 1.283, .163, color)
      block(a, 1.635, s * 1.774, .066, 1.31, .037, metal)
    }
    block(1.426, 1.634, s * 1.68, 2.76, 1.31, .16, color)
    if (s > 0) {
      sign(1.436, 1.665, 1.868, 2.46, .836, name, i > 1 ? '#8d2b17' : linen, i > 1 ? linen : dark)
      sign(1.436, 1.64, 1.579, 2.44, .644, 'CONTENT SPARK', metal, linen, pi)
    }
    if (s < 0) sign(1.436, 1.665, -1.868, 2.46, .836, name, pine, linen, pi)
    // Brass luggage-rail profiles and painted continuous waist band.
    for (const [p,w] of [[-3.3,1.34],[1.51,4.94]]) {
      block(p,.532,s*1.782,w,.682,.024,i<2?'#174a41':'#792e21')
      for(const y of [.19,.238,.834,.872,2.916]) block(p,y,s*1.798,w,.016,.021,gold)
      const panels=w>2?5:1
      for(let k=0;k<panels;k++){
        const t=p-w*.5+w*(k+.5)/panels
        block(t,.527,s*1.797,w/panels-.084,.493,.028,'#322822')
        block(t,.527,s*1.816,w/panels-.117,.458,.021,'#a46f3b')
        block(t,.527,s*1.832,w/panels-.142,.429,.026,i<2?'#183d36':'#68261e')
        near(11,()=>{
          for(const side of both)for(const vertical of both){
            const u=t+side*(w/panels*.5-.107), h=.527+.182*vertical
            drum(u,h,s*1.85,.017,.029,gold,'z',8)
            block(u,h,s*1.867,.019,.003,.008,dark,side*vertical*.61)
          }
        })
      }
    }
    for(const a of [-3.284,-.415,3.331]){
      block(a,1.034,s*1.782,1.055,.093,.134,'#623a26')
      block(a,1.071,s*1.853,1.058,.025,.053,gold)
      for(const u of both)block(a+.468*u,1.623,s*1.78,.05,1.11,.048,'#874727')
      for(let j=0;j<3;j++)block(a,2.133+j*.061,s*1.77,.925,.039,.081,'#2a3e3a',0,.346*s)
      for(const u of both)block(a+.473*u,2.206,s*1.78,.043,.204,.08,gold)
      near(9,()=>{
        for (let j=0;j<4;j++){
          const h=1.133+.313*j
          drum(a+.447,h,s*1.831,.021,.026,gold,'z',8)
        }
      })
    }
    for (const a of [-2.665,-.943]) {
      block(a,1.197,s*1.821,.203,2.39,.059,'#163935')
      for(const side of both)block(a+.078*side,1.198,s*1.855,.018,2.37,.019,gold)
      drum(a,1.132,s*1.965,.024,1.637,gold,'y',18)
      for(const h of [.288,.341,1.914,1.974]){
        drum(a,h,s*1.965,.039,.031,gold,'y',11)
        if(h===.288||h===1.974){
          drum(a,h,s*1.898,.023,.155,gold,'z',12)
          drum(a,h,s*1.853,.07,.039,'#c89b56','z',16)
        }
      }
    }
    block(-1.805,.028,s*1.723,1.48,.043,.141,'#372d2a')
    for(let j=0;j<17;j++)block(-2.481+.084*j,.053,s*1.723,.068,.019,.103,gold)
    near(11,()=>{
      for(let j=0;j<34;j++)drum(j*.229-3.782,2.817,s*1.826,.021,.038,'#c89b56','z',8)
      for(let j=0;j<4;j++) {
        block(-1.806,2.802+j*.041,s*1.812,2.257-j*.106,.019,.067,j%2?gold:metal)
        for(const k of both)block(-1.806+k*(.875-j*.038),2.552,s*1.828,.01,.27-.042*j,.012,gold)
      }
    })
    // Carved enamel surrounds, polished anchor plates and coach lanterns.
    block(1.436, 1.665, s * 1.793, 2.616, .996, .107, dark)
    block(1.436, 1.665, s * 1.842, 2.538, .928, .04, gold)
    for (const p of both) {
      for (const t of both) drum(1.436 + 1.266 * p, 1.665 + .442 * t, s * 1.866, .031, .038, gold, 'z', 7)
      block(-1.8 + p * 1.153, 2.551, s * 1.813, .192, .325, .14, dark)
      drum(-1.8 + p * 1.153, 2.568, s * 1.927, .103, .221, '#ffdc87', 'y', 8)
      drum(-1.8 + p * 1.153, 2.719, s * 1.927, .145, .11, metal, 'y', 8, .23)
      drum(-1.8 + p * 1.153, 2.419, s * 1.927, .123, .079, metal)
      for (const a of both) block(-1.8 + p * 1.153 + a * .079, 2.566, s * 1.979, .018, .239, .027, gold)
    }

    for (const a of [-2.665, -.943]) {
      block(a, 1.179, s * 1.69, .15, 2.356, .24, pine)
      drum(a, 1.084, s * 1.806, .02, 1.713, gold)
      for (const y of [.25, 1.915]) block(a, y, s * 1.784, .072, .052, .2, dark)
    }
    for (const k of both) {
      drum(k * 2.71, -.64, s * 1.42, .57, .28, iron, 'z', 16)
      drum(k * 2.71, -.64, s * 1.565, .31, .07, gold, 'z')
    }
    block(-1.8, -.027, s * 1.723, 1.6, .064, .46, gold)
    near(15, () => {
      for (let j = 0; j < 22; j++) {
        const p = j * .353 - 3.72
        if (p < -2.63 || p > -.947) {
          block(p, .473, s * 1.768, .019, .524, .015, '#af7041')
          drum(p, .177, s * 1.787, .029, .03, gold, 'z', 6)
        }
      }
      for (const a of [-3.27, -.42, 3.34]) {
        block(a, 2.104, s * 1.689, 1.061, .058, .193, metal)
        block(a, 2.209, s * 1.688, .045, .18, .186, metal)
      }
      for (let k = 0; k < 8; k++) {
        block(k * .84 - 3.16, .018, s * .67, .62, .01, .031, gold)
      }
    })
  }
  near(10, () => {
    for (let j = 0; j < 6; j++) {
      const t = 1.545 + j * .387
      block(t, .971, 1.384, .367, .454, .122, j % 2 ? '#226454' : '#256457')
      drum(t, 1.057, 1.314, .026, .039, gold, 'z', 6)
    }
    for (const t of [1.411, 3.588]) {
      block(t, .82, 1.106, .088, .298, .083, wood)
      block(t, .984, 1.239, .114, .063, .526, wood)
      beam(t, 1.983, 1.534, t, 2.187, 1.031, .063, gold)
    }
    for (const a of [-2.934, -.35, 3.074]) {
      for (const s of both) {
        block(a, 1.623, 1.527 * s, .16, 1.288, .076, '#ad492e')
        block(a, 1.57, 1.476 * s, .167, .08, .051, gold)
      }
    }
    for (const s of both) {
      for (let j = 0; j < 3; j++) block(0, 2.993 - j * .089, (1.025 + j * .24) * s, 7.87, .062, .065, gold)
      block(0, 2.983, .514 * s, 7.826, .112, .08, dark)
      for (let j = -3; j <= 3; j++) drum(j, 2.924, .518 * s, .053, .06, gold, 'y', 8)
      for (let j = -4; j <= 4; j++) block(.83 * j, .016, .606 * s, .387, .018, .026, '#dfa052')
    }
    block(0, .017, 0, 7.85, .014, 1.14, '#9a513d')
  })
  near(9,()=>{
    for(let j=0;j<4;j++){
      const sx=1.671+j*.554
      g.bevel(sx,.733,1.196,.535,.168,.605,.067,'#21463e')
      g.bevel(sx,1.039,1.406,.539,.527,.138,.06,'#25433a',0,-.104)
      for(const a of both)drum(sx+.112*a,1.085,1.334,.016,.026,gold,'z',8)
    }
    for(const a of [1.39,3.611]){
      block(a,.916,1.176,.086,.071,.642,'#623821')
      drum(a,.771,.932,.023,.32,gold)
      drum(a,.93,.932,.041,.058,gold)
    }
  })
  // Luggage rack and bench at the broad end, leaving the aisle open.
  g.solid(2.51, .36, 1.217, 2.23, .58, .591, '#8c4d30')
  block(2.51, .681, 1.19, 2.25, .187, .642, pine)
  block(2.51, .955, 1.485, 2.25, .65, .155, pine)
  block(2.36, 2.231, 1.29, 2.585, .062, .54, metal)
  parcel(g, 2.9, 2.269, 1.29, .85, .33, .434, '#904321')
  parcel(g, 1.873, 2.269, 1.29, .62, .265, .382, '#955221')
  sign(1.29, 2.593, -1.562, 2.29, .39, name.toUpperCase(), pine, linen)
  workstation(f.local(x + 1.265, -1.129), i)
}

function ticketOffice(g) {
  const { block, solid, sign, drum } = g
  solid(0, .533, -1.838, 5.2, 1.066, .713, wood)
  block(0, 1.116, -1.82, 5.41, .126, .971, dark)
  for (let j = -1; j <= 1; j++) {
    const x = j * 1.65
    block(x, .565, -1.454, 1.515, .846, .048, '#76452d')
    block(x, .55, -1.421, 1.375, .721, .053, wood)
    block(x, 1.458, -1.832, .789, .126, .089, pine)
    for (let n = -4; n <= 4; n++) {
      const ht = Math.abs(n) >= 3 ? 1.045 : .487
      drum(x + n * .151, 2.247 - .5 * ht, -1.853, .015, ht, gold, 'y', 6)
    }
    block(x - .409, 1.205, -1.537, .476, .048, .289, linen, 0, 0, .12)
    block(x - .412, 1.244, -1.548, .38, .032, .025, red, 0, 0, -.278)
    block(x + .421, 1.202, -1.589, .308, .043, .252, metal)
    for (let n = -1; n <= 1; n++) drum(x + .421 + n * .076, 1.281, -1.589, .03, .088, gold)
    for (const s of both) drum(x + s * .811, 1.81, -1.863, .047, 1.325, gold)
    sign(x, 2.242, -1.762, 1.344, .33, ['TICKETS', 'ENQUIRY', 'PASSES'][j + 1], pine, linen)
    drum(x, 1.232, -1.595, .126, .115, gold)
  }
  block(0, 2.53, -1.844, 5.325, .155, .44, wood)
  analogue(g, 0, 3.35, -2.854, .656)
  for (const s of both) {
    block(2.683 * s, 3.075, -2.894, 3.299, 1.293, .102, dark)
    sign(2.683 * s, 3.447, -2.83, 2.97, .349, s > 0 ? 'DEPARTURES' : 'ARRIVALS', dark, '#fac672')
    for (let j = 0; j < 3; j++) sign(2.683 * s, 3.091 - .251 * j, -2.83, 2.878, .232,
      ['08:15   IDEA       P1', '10:30   DRAFT      P1', '13:50   EXPORT     P2'][j], dark, linen)
    bench(g, 3.614 * s, .526, -1, 1.8)
    plant(g, 4.354 * s, -2.174, 1.26)
  }
}

function building(f, { x, z, name, color }, i) {
  const dir = z > 0 ? -1 : 1
  const g = f.local(x, z, dir)
  const { block, beam, solid, near, drum, sign, wall } = g
  const w = i === 7 ? 5.1 : 3.55, h = i === 7 ? 4.5 : 3.54
  block(0, -.06, 0, w * 2, .124, 6, '#b38157')
  block(0, .013, .39, 2.28, .018, 4.95, i === 6 ? pine : '#ab5032')
  for (const s of both) {
    // Sides have open clerestory windows, dado rails and matching rear cornice.
    wall(s * w, 0, .16, 6.11)
    block(s * w, .61, 0, .17, 1.22, 6.115, cream)
    block(s * w, h / 2 + 1.31, 0, .175, h - 2.62, 6.114, cream)
    for (const p of [-2.633, -1.023, 1.023, 2.633]) {
      block(s * w, 1.92, p, .184, 1.435, .868, cream)
    }
    for (const p of [-1.846, 0, 1.846]) {
      block(s * w, 1.263, p, .285, .105, 1.362, wood)
      block(s * w, 1.93, p, .181, 1.429, .062, pine)
      block(s * w, 2.159, p, .205, .063, 1.23, pine)
    }
    for (const p of both) {
      block(s * (w - .016), h / 2, 2.962 * p, .313, h + .09, .326, color)
      for (let j = 0; j < 4; j++) block(s * (w - .016), j * .26 + .143, 2.962 * p, .4, .235, .397, tile)
    }
    block(s * w, h - .058, 0, .355, .187, 6.393, wood)
    block(s * .974, .027, .414, .06, .015, 4.84, gold)
    const panel = (w + 1.18) / 2
    solid(s * panel, h / 2, 3, w - 1.18, h, .18, cream)
    block(s * panel, .548, 3.102, w - 1.184, 1.099, .106, '#c2936d')
    block(s * panel, .56, 2.877, w - 1.196, 1.13, .12, wood)
    block(s * 1.16, 1.367, 3, .211, 2.737, .368, dark)
    block(s * panel, 1.875, 3.128, 1.421, 1.362, .128, pine)
    block(s * panel, 1.875, 3.206, 1.26, 1.188, .068, '#d29855')
    block(s * panel, 1.875, 3.25, .077, 1.188, .047, metal)
    block(s * panel, 1.874, 3.253, 1.31, .084, .047, metal)
    block(s * panel, 1.16, 3.235, 1.531, .114, .339, wood)
    block(s * panel, 1.834, 2.856, 1.269, 1.174, .093, pine)
    sign(s * panel, 1.834, 2.796, 1.191, .55, s < 0 ? 'PLATFORM' : 'TRAIN', pine, linen, pi)
    plant(g, s * (w - .545), 2.27, .875)
    // Pitched roof with exposed scissor trusses, rafters and a ridge beam.
    block(s * (w / 2 + .14), h + .67, 0, Math.hypot(w + .38, 1.57), .195, 6.91, color,
      -s * Math.atan(1.57 / (w + .38)))
    for (let j = -3; j <= 3; j++) {
      beam(0, h + 1.27, j, s * w, h - .166, j, .137, wood)
      if (j % 2 === 0) {
        beam(s * w, h - .203, j, 0, h - .203, j, .127, dark)
        beam(s * w * .54, h - .22, j, 0, h + 1.216, j, .09, wood)
      }
    }
    for (const p of [-3, 3]) {
      beam(0, h + 1.426, p, s * (w + .311), h - .05, p, .221, dark)
      for (let k = 0; k < 9; k++) {
        const ht = 1.41 - .155 * k
        block(s * (k + .5) * w / 9, h + ht * .5 - .024, p, w / 9, ht, .137, cream)
      }
    }
  }
  solid(0, h / 2, -3, w * 2, h, .18, cream)
  block(0, 1.046, -2.87, w * 2, .087, .167, wood)
  block(0, h + 1.383, 0, .233, .275, 6.82, wood)
  block(0, (h + 2.61) * .5, 3, 2.35, h - 2.61, .235, cream)
  block(0, 2.65, 3, 2.64, .182, .43, dark)
  block(0, 3.11, 3.187, 3.316, .652, .143, metal)
  sign(0, 3.11, 3.275, 3.22, .57, name.toUpperCase(), metal, linen)
  for (const p of [-1.531, 1.531]) {
    drum(0, h + .53, p, .039, 1.708, dark)
    drum(0, h - .386, p, .347, .319, pine, 'y', 16, .312)
    drum(0, h - .566, p, .276, .08, '#ffe193')
  }
  near(15, () => {
    for (let j = -9; j <= 9; j++) {
      block(0, .006, j * .315, w * 2 - .23, .007, .019, '#77442a')
      for (const s of both) block(s * (w - .121), .61, j * .315, .09, 1.2, .302, j % 2 ? wood : '#935132')
    }
    for (let j = -4; j <= 4; j++) {
      block(j * w * .203, .63, -2.884, w * .2, 1.08, .072, '#a46c3e')
    }
  })
  if (i === 7) ticketOffice(g)
  else {
    workstation(f.local(x, z - 2.316 * dir, dir), i)
    sign(0, 2.706, -2.884, 2.652, .47, name.toUpperCase(), color, linen)
    for (const s of both) {
      const sx = s * 2.463
      if (i === 5) {
        solid(sx, .978, -2.375, 1.532, 1.956, .75, wood)
        for (let j = 0; j < 12; j++) {
          const a = sx + (j % 3 - 1) * .46, b = .33 + Math.floor(j / 3) * .443
          block(a, b, -1.966, .43, .4, .104, '#724127')
          block(a, b, -1.892, .212, .091, .053, gold)
        }
        parcel(g, sx, 0, -.677, .863, .64, .686)
        wall(sx, -.677, .863, .686)
      } else if (i === 6) {
        analogue(g, sx, 2.172, -2.818, .567)
        solid(sx, .592, -2.36, 1.36, 1.184, .932, metal)
        block(sx, 1.287, -2.36, 1.45, .215, 1, dark)
        for (let j = 0; j < 6; j++) drum(sx - .51 + .205 * j, 1.434, -2.249, .064, .104, [red, gold, linen][j % 3])
      } else {
        solid(sx, .796, -2.439, 1.34, 1.594, .744, dark)
        for (let j = 0; j < 3; j++) {
          block(sx, .36 + j * .506, -2.04, 1.224, .46, .097, wood)
          block(sx, .363 + j * .506, -1.955, .4, .057, .126, gold)
          drum(sx + (j - 1) * .34, 1.886 + j * .107, -2.349, .124, .578 + .21 * j, [linen, pine, red][j])
        }
      }
    }
    if (i === 6) {
      // Windowed lantern tower, open sight lines on every side.
      block(0, 5.086, 0, 3.25, .415, 3.35, pine)
      block(0, 7.057, 0, 3.874, .29, 3.971, dark)
      drum(0, 7.865, 0, 2.712, 1.511, red, 'y', 8, .062)
      drum(0, 8.857, 0, .036, .59, gold)
      for (const s of both) {
        block(s * 1.519, 6.11, 0, .146, 1.856, 3.094, '#f5cb85')
        block(0, 6.11, s * 1.519, 3.094, 1.856, .147, '#f5cb85')
        for (let k = -2; k <= 2; k++) {
          block(k * .758, 6.11, 1.621 * s, .121, 1.961, .113, pine)
          block(1.621 * s, 6.11, k * .758, .113, 1.961, .121, pine)
        }
      }
    }
  }
}

function platform(f) {
  const g = f.local()
  const { block, drum, beam, wall, sign, near } = g
  // Platforms surround the track on both sides. The two boardwalk crossings
  // keep the route continuous even when a carriage is occupied.
  block(0, -1.365, 0, 166, .12, 160, '#8c955b')
  for (const s of both) {
    block(0, -.637, s * 8.866, 46, 1.271, 14.062, '#bda180')
    block(0, -.64, s * 1.863, 46, 1.28, .115, '#87624b')
    block(19.474 * s, -.057, 0, 6.884, .112, 3.703, '#9b744f')
    for (const z of both) {
      block(0, -1.14, .835 * z, 90, .177, .121, iron)
      block(0, -1.041, .835 * z, 90, .054, .19, '#7b7568')
      block(0, -1.17, -20.5 + .824 * z, 106, .19, .16, iron)
    }
    for (let j = -23; j <= 22; j++) {
      block(j + .5, .006, s * 2.102, .98, .014, .52, linen)
      block(j + .5, .009, s * 2.519, .971, .016, .229, '#e3a547')
      if (!(j % 2)) block(j, .003, s * 9.21, .032, .012, 13.26, '#9b8067')
      if (j % 2 === 0) {
        block(j, .689, s * 15.826, .12, 1.385, .128, metal)
        block(j, 1.4, s * 15.826, .173, .096, .173, gold)
      }
    }
    for (let j = 0; j < 11; j++) {
      block(0, .003, s * (3.1 + j * 1.17), 46, .012, .031, '#9b8067')
      near(10, () => {
        for (let k = -11; k < 11; k++) block(k * 2 + 1, .003, s * (3.685 + 1.17 * j),
          1.967, .012, 1.137, ['#dfc5a1', '#e3c8a2', '#dcc09d'][Math.abs(k + j) % 3])
      })
    }
    for (const y of [.441, 1.18]) {
      block(0, y, s * 15.826, 46, .088, .081, metal)
      block(s * 22.867, y, 0, .09, .09, 31.74, metal)
    }
    for (let j = -8; j <= 8; j++) block(s * 22.867, .673, j * 1.966, .136, 1.346, .131, metal)
    for (let j = -4; j <= 4; j++) block(s * (18.827 + j * .678), .003, 0, .65, .012, 3.63, '#b58756')
    near(14, () => {
      for (let j = -38; j < 38; j++) {
        block(j * .581, .009, s * (3.5 + (j % 5) * .316), .316, .01, .042, '#ccb28e')
      }
    })
  }
  near(11, () => {
    for (const s of both) {
      for (let i = -18; i < 18; i++) {
        block(i + .5, .026, s * 2.117, .955, .025, .38, tile)
        for (let n = 0; n < 5; n++) block(i + .115 + n * .192, .049, s * 2.114, .081, .025, .308, '#f0c16f')
      }
      for (const x of [-13.8, -5.8, 2.2, 10.2]) for (const a of both) {
        block(x + a * .264, .025, s * 3.294, .126, .024, .802, linen, 0, 0, a * .744 * s)
      }
    }
  })
  // Steel butterfly canopy. Glazed gaps light the departure boards below.
  for (let k = -2; k <= 2; k++) {
    const x = k * 8
    near(13,()=>{
      for(let j=0;j<12;j++){
        const a=j*pi/6
        drum(x+.144*Math.cos(a),1.907,5.693+.144*Math.sin(a),.014,2.221,'#0c3835','y',6)
      }
      for(const s of both) {
        beam(x,2.996,5.693,x+1.469*s,4.032,5.693,.107,metal)
        for(let j=0;j<5;j++) {
          const t=.241+j*.207
          block(x+t*s,3.519+t*.332,5.693,.039,.894-t*.627,.078,gold)
        }
      }
      for(const y of [.588,.667,.812,3.133,3.234,3.81])drum(x,y,5.693,.177,.026,gold,'y',20)
    })
    drum(x, .24, 5.693, .262, .48, metal)
    drum(x, 2.26, 5.693, .142, 4.41, pine)
    wall(x, 5.693, .497, .497)
    for (const y of [.48, .747, 3.038, 3.98]) drum(x, y, 5.693, .185, .123, gold)
    block(x, 4.039, 4.913, .182, .18, 5.2, metal)
    for (const s of both) {
      beam(x, 3.047, 5.693, x, 4.07, 5.693 + s * 1.483, .102, pine)
      beam(x, 4.094, 4.886 + 2.446 * s, x, 4.94, 4.886, .143, metal)
      beam(x, 4.057, 4.886 + s * 1.20, x, 4.946, 4.886, .073, gold)
    }
  }
  for (const s of both) {
    block(0, 4.336, 4.886 + s * 1.754, 32.662, .103, 1.666, '#47726a', 0, s * .335)
    block(0, 4.881, 4.886 + s * .26, 32.686, .127, .652, '#47726a', 0, s * .335)
    block(0, 4.079, 4.886 + s * 2.535, 32.73, .214, .164, metal)
    for (let j = -16; j <= 16; j++) {
      beam(j, 4.986, 4.886, j, 4.063, 4.886 + s * 2.477, .064, metal)
    }
  }
  for (const x of [-12, -4, 4, 12]) {
    block(x,3.001,5.816,1.714,.041,.244,'#ffdd94')
    block(x,2.979,5.813,1.755,.023,.262,gold)
    for(let k=-4;k<=4;k++)block(x+k*.194,3.001,5.816,.019,.087,.26,metal)
    block(x, 3.327, 5.843, 2.053, .66, .215, dark)
    for (const s of both) {
      drum(x + s * .737, 3.996, 5.843, .034, .797, gold)
      sign(x, 3.327, 5.957 + (s - 1) * .114, 1.961, .577, 'PLATFORM  1', pine, linen, s === 1 ? 0 : pi)
    }
  }
  for (const s of both) {
    bench(g, s * 7.348, -7.045)
    bench(g, s * 18.733, 7.8, -1)
    bench(g, s * 18.463, -7.931)
    for (const j of [0, 1]) {
      const x = (9.112 + j * .952) * s
      parcel(g, x, 0, -7.325, .907, .675, .84, j ? '#b5502b' : wood)
      wall(x, -7.325, .907, .84)
    }
    plant(g, s * 19.147, 4.022, 1.491)
    plant(g, s * 5.273, -7.264, 1.163)
    for (const a of both) {
      const x = 16.947 * s, z = 3.374 * a
      wall(x, z, .465, .387)
      drum(x, 1.494, z, .082, 3.044, metal)
      block(x, 2.569, z, .614, 1.52, .334, iron)
      for (let i = 0; i < 3; i++) {
        drum(x, 2.141 + i * .43, z + .179, .172, .102, [pine, '#f1aa36', red][i], 'z')
      }
    }
    for (const x of [-20.56, -12.23, -3.92, 3.916, 12.217, 20.542]) {
      const z = s > 0 ? 14.583 : -4.18
      drum(x, .28, z, .203, .547, metal)
      drum(x, 1.51, z, .069, 3.022, metal)
      drum(x, 2.928, z, .296, .127, gold)
      drum(x, 3.243, z, .257, .538, '#ffdb85', 'y', 8, 1.166)
      drum(x, 3.645, z, .416, .32, metal, 'y', 8, .108)
      wall(x, z, .353, .353)
    }
  }
  for (let j = -60; j <= 60; j++) {
    block(j * .711, -1.257, 0, .244, .148, 2.52, wood)
    block(j * .711, -1.257, -20.5, .244, .148, 2.52, wood)
  }
}

function valley(f) {
  const g = f.local()
  const { block, drum, beam, stone, near } = g
  let seed = 312867
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  for (let i = 0; i < 36; i++) {
    const a = i / 36 * 2 * pi
    const r = 48 + rnd() * 24
    const h = 12 + rnd() * 22
    stone(Math.sin(a) * r, -4, Math.cos(a) * r, 28, h, 22, ['#8d9d88', '#96a68e', '#78948a'][i % 3], a)

  }
  for (let j = 0; j < 132; j++) {
    const x = 78 * (rnd() - .5), z = 70 * (rnd() - .5)
    if ((Math.abs(x) < 23.61 && Math.abs(z) < 17.43) || Math.abs(z) < 3 || Math.abs(z + 20.5) < 2.66) continue
    const h = 2.41 + rnd() * 5.621
    drum(x, h * .263 - 1.3, z, .16, h * .67, '#644126', 'y', 6)
    for (let n = 0; n < 5; n++) drum(x,h*(.35+n*.117)-.542,z,h*(.257-n*.029),h*.416,['#214435','#355744','#3e6749','#447550','#76945d'][n],'y',8,.031)
    near(21, () => {
      for (let n = 0; n < 4; n++) stone(x + 1.25 * Math.sin(n * 4), -.985, z + 1.25 * Math.cos(n * 4), 1.04, .94, 1.117, '#637744')
    })
  }
  for (const s of both) {
    const x = s * 29
    for (const t of both) {
      block(x, 1.34, t * 3.28, 2.424, 5.284, 2.496, '#997656')
      for (let j = 0; j < 7; j++) block(x - s * 1.257, j * .66 - .78, t * 2.47, .672, .611, .977, tile)
    }
    block(x, 4.94, 0, 2.443, 2.06, 9.171, '#997656')
    block(x, 6.07, 0, 2.72, .275, 9.536, '#714a32')
    block(x + s, 1.487, 0, .41, 5.662, 4.83, '#251d1b')
    for (let k = 0; k < 13; k++) {
      const a = (k + .5) / 13 * pi
      block(x - 1.241 * s, 3.169 + 2.37 * Math.sin(a), 2.369 * Math.cos(a), .732, .56, .692, tile, 0, -a)
    }
    stone(s * 35, -.4, 0, 11, 15.7, 21, '#8e934a')
  }
  // Iron water tower, ladder and banded cedar tank.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    beam(25 + x * 1.9, -1.3, -11 + z * 1.9, 25 + x * 1.335, 5.8, -11 + z * 1.335, .222, metal)
    beam(25 + x * 1.8, -.61, -11 + z * 1.8, 25 - x * 1.33, 5.73, -11 + z * 1.33, .111, metal)
  }
  drum(25, 7.169, -11, 2.379, 3.063, wood, 'y', 20)
  for (let j = 0; j < 4; j++) drum(25, 5.844 + .871 * j, -11, 2.427, .148, metal, 'y', 20)
  drum(25, 9.447, -11, 2.742, 1.568, red, 'y', 20, .067)
  for (const x of [-.33, .33]) block(25 + x, 3.64, -8.52, .072, 10.01, .085, metal)
  for (let j = 0; j < 19; j++) block(25, -.794 + j * .516, -8.52, .68, .051, .062, metal)
}

function actors(f) {
  const train = f.local(0, 0, 1, 'local')
  for (let j = 0; j < 3; j++) {
    const x = -j * 6.12
    train.block(x, .635, 0, 5.935, 2.837, 2.61, j ? pine : red)
    train.block(x, 2.124, 0, 6, .243, 2.69, dark)
    train.block(x, .133, 1.32, 5.935, .128, .052, gold)
    for (let k = -2; k <= 2; k++) train.block(x + k, 1.198, 1.317, .835, .949, .051, linen)
    for (const s of both) train.drum(x + s * 2, -.766, 1.103, .462, .417, iron, 'z')
  }
  const g = f.local(0, 0, 1, 'porter')
  g.drum(0, .957, 0, .214, .6, pine, 'y', 9, 1.172)
  g.drum(0, .74, 0, .229, .075, dark)
  g.drum(0, 1.243, 0, .199, .107, red)
  g.block(.135, 1.126, .21, .104, .295, .057, red, .217)
  g.stone(0, 1.469, 0, .436, .467, .457, '#bb7952')
  g.stone(0, 1.473, .055, .45, .432, .411, '#4a2c22')
  g.drum(0, 1.623, 0, .236, .162, pine, 'y', 12, 1.14)
  g.drum(0, 1.565, 0, .241, .052, gold)
  g.block(0, 1.552, -.215, .37, .047, .252, dark)
  g.block(0, 1.018, .234, .044, .701, .047, wood, -.652)
  g.block(-.125, .788, .224, .326, .279, .146, '#87412a')
  g.block(-.125, .823, .306, .325, .108, .036, wood)
  g.block(-.125, .781, .332, .071, .065, .031, gold)
  for (const s of both) {
    g.drum(.079 * s, 1.468, -.194, .02, .028, dark, 'z', 7)
    const arm = f.local(0, 0, 1, 'arm' + s)
    arm.drum(.253 * s, -.236, 0, .087, .485, pine, 'y', 7)
    arm.drum(.253 * s, -.435, 0, .092, .047, gold, 'y', 7)
    arm.stone(.253 * s, -.542, 0, .179, .206, .173, '#bf774c')
    const leg = f.local(0, 0, 1, 'leg' + s)
    leg.block(.106 * s, -.313, 0, .172, .638, .19, '#303c3f')
    leg.block(.106 * s, -.632, -.04, .183, .15, .295, dark)
  }
}

export function makeWorld(collect) {
  const f = foundry()
  platform(f)
  stops.forEach((s, i) => i < 4 ? coach(f, s, i) : building(f, s, i))
  valley(f)
  actors(f)
  if (!collect) castDoors(f)
  const world = f.finish(collect)
  return collect ? world : installDoors(world)
}
