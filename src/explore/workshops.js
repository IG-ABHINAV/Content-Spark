// Handmade props. Heights are measured from the through-platform floor.
export const metal = '#294745', dark = '#372d2a', gold = '#d99a48', wood = '#a7663d',
  linen = '#fff1ca', red = '#ce481f', tile = '#c2aa89', pine = '#1d5e56'
const papers = [linen, '#ebb45b', '#89b0a0', '#f79a75']

export function analogue(g, x, y, z, radius) {
  const { drum, block } = g
  drum(x, y, z, radius, .13, dark, 'z', 24)
  drum(x, y, z + .08, radius * .92, .06, gold, 'z', 24)
  drum(x, y, z + .12, radius * .83, .034, linen, 'z', 24)
  for (let j = 0; j < 12; j++) {
    const a = j * Math.PI / 6
    block(x - radius * .69 * Math.sin(a), y + radius * .69 * Math.cos(a), z + .14,
      radius * .044, radius * (j % 3 ? .115 : .18), .02, dark, a)
  }
  block(x - radius * .19, y + radius * .11, z + .16, .044, radius * .48, .02, dark, 1.04)
  block(x + radius * .27, y + radius * .175, z + .17, .034, radius * .66, .02, red, -.99)
  drum(x, y, z + .19, radius * .065, .039, dark, 'z')
}

export function bench(g, x, z, dir = 1, width = 2.15) {
  const { block, wall } = g
  wall(x, z, width, .61)
  for (const k of [-1, 1]) {
    block(x + k * width * .4, .24, z, .1, .48, .48, metal)
    block(x + k * width * .4, .66, z, .085, .074, .63, metal)
    block(x + k * width * .4, .54, z - dir * .29, .095, .92, .087, metal)
  }
  for (let j = -1; j <= 1; j++) {
    block(x, .47, z + j * .18, width, .08, .17, wood)
    block(x, .84 + .12 * j, z - dir * .24, width, .103, .06, '#b57442')
  }
}

export function plant(g, x, z, s = 1) {
  const { wall, drum, orb, beam } = g
  wall(x, z, .48 * s, .48 * s)
  g.planter(x,z,s,()=>{
  drum(x, .24 * s, z, .22 * s, .49 * s, '#b44525', 'y', 9, 1.27)
  drum(x, .48 * s, z, .304 * s, .1 * s, '#d76b38')
  drum(x, .533 * s, z, .25 * s, .02, dark)
  drum(x, .042*s, z, .251*s, .053*s, '#733f2c', 'y', 16)
  for (const h of [.094,.31,.34])drum(x,h*s,z,(.229+h*.13)*s,.016*s,'#f0aa66','y',16)
  for(let i=0;i<13;i++){
    const a=i*2.39, r=s*(.23+(i%5)*.036)
    const dx=r*Math.cos(a), dz=r*Math.sin(a), ht=s*(.7+(i%4)*.13)
    beam(x,.5*s,z,x+dx,ht,z+dz,.013*s,'#284830')
    const yaw=Math.atan2(dx,dz)
    orb(x+dx,ht,z+dz,.163*s,.027*s,.42*s,['#637438','#274e3b','#9ca64f','#396747'][i%4],0,.34*Math.sin(i*4.5),yaw)
  }
  })
}

export function parcel(g, x, y, z, w, h, d, color = '#c28342') {
  g.block(x, y + h / 2, z, w, h, d, color)
  g.block(x,y+h+.004,z,w+.003,.012,d*.055,'#744829')
  for (const s of [-1,1]) {
    g.block(x+s*w*.326,y+h*.5,z,w*.058,h+.014,d+.016,'#542f21')
    g.block(x+s*w*.326,y+h*.49,z+d*.5+.009,w*.097,h*.204,.019,gold)
    g.block(x+s*w*.326,y+h*.49,z+d*.5+.022,w*.056,h*.12,.016,dark)
  }
  g.block(x,y+h*.524,z+d*.5+.011,w*.38,h*.42,.016,linen,.045)
  for (let i=0;i<3;i++) g.block(x-.016,y+h*(.61-.077*i),z+d*.5+.022,w*(.228-.047*i),.008,.005,dark,.045)
  g.block(x+w*.083,y+h*.47,z+d*.5+.027,w*.083,h*.132,.006,red,.045)
}

function binders(g, x, y, z, count) {
  for (let i = 0; i < count; i++) {
    const a=x+i*.135, h=.356+(i*3%5)*.02, c=[pine,'#8d3229','#763e2b','#2f414f','#792e21'][i%5]
    // Paper block sits a little inside the boards; gilding wraps a convex spine.
    for(const k of [-1,1])g.block(a+k*.053,y+h*.5,z,.012,h,.303,c)
    g.block(a,y+h*.489,z-.012,.095,h-.022,.273,'#ddc29a')
    g.drum(a,y+h*.5,z+.111,.058,h,c,'y',14)
    for(const r of [.08,.133,.744,.786,.914])g.drum(a,y+h*r,z+.111,.06,.005,gold,'y',14)
    g.block(a,y+h*.61,z+.167,.077,.07,.009,'#401e18')
    for(const r of [.58,.62,.66])g.block(a,y+h*r,z+.175,.047,.004,.004,'#ffdc8c')
    g.near(4,()=>{for(let j=0;j<9;j++)g.block(a-.039+j*.0096,y+h-.012,z-.007,.001,.005,.26,'#b19471')})
  }
}

function lamp(g, x, z) {
  const {drum,orb,block}=g
  for(const [y,r,h,c] of [[.94,.168,.049,dark],[.971,.157,.022,gold],[.994,.131,.026,metal],
    [1.016,.082,.018,gold],[1.04,.059,.039,'#624525'],[1.275,.022,.46,gold],[1.093,.035,.039,gold],[1.371,.035,.037,gold]]){
    drum(x,y,z,r,h,c,'y',24)
  }
  orb(x,1.056,z,.1,.094,.1,'#c89b56')
  orb(x,1.407,z,.096,.098,.096,gold)
  // The coarse inner lining remains behind the distance-swapped shade.
  drum(x,1.57,z,.185,.207,'#185447','y',24,.35)
  drum(x,1.472,z,.223,.014,gold,'y',36)
  drum(x,1.459,z,.211,.013,'#ffecb5','y',36)
  drum(x,1.67,z,.09,.018,gold,'y',28)
  drum(x,1.693,z,.062,.031,metal,'y',20)
  orb(x,1.723,z,.047,.05,.047,gold)
  orb(x,1.438,z,.156,.094,.156,'#ffecb5')
  for(let i=0;i<9;i++)drum(x+.134,1.44-i*.026,z,.009,.025,gold,'y',7)
  orb(x+.134,1.194,z,.03,.062,.03,gold)
  for(let i=0;i<5;i++)block(x-.022*i,.925,z+.145-.021*i,.026,.011,.019,gold)
  g.lampSite(x,1.465,z)
}

function typewriter(g) {
  const { block, drum, bevel, beam, sign } = g
  const ink='#152423', lacquer='#174a41', brass='#c89b56'
  // Rubber feet, lower casting, sloping bed, side cheeks and cast-rib carriage.
  for (const x of [-.43,.43])for(const z of [-.231,.25])drum(x,.929,z,.048,.04,dark)
  bevel(0,.996,0,1.051,.11,.673,.039,lacquer)
  block(0,1.052,.073,.923,.087,.473,ink,0,.205)
  bevel(0,1.162,-.183,1.015,.286,.322,.054,lacquer)
  for(const s of [-1,1]) {
    bevel(s*.49,1.088,.109,.079,.173,.476,.037,lacquer,0,.218)
    block(s*.49,1.171,.124,.043,.009,.399,brass,0,.218)
    drum(s*.583,1.344,-.191,.076,.115,ink,'x',20)
    drum(s*.642,1.344,-.191,.045,.01,brass,'x',16)
    for(let i=0;i<7;i++)drum(s*(.541+.012*i),1.344,-.191,.077,.004,'#49372d','x',16)
    block(s*.462,1.339,-.205,.05,.177,.183,'#182c29')
  }
  drum(0,1.343,-.199,.072,1.13,ink,'x',28)
  block(0,1.543,-.2,.623,.429,.009,'#fdf1d5',0,-.122)
  sign(0,1.682,-.209,.498,.084,'THE JOURNEY','#fdf1d5','#37211c')
  for(let j=0;j<6;j++)block(-.229+.013*(j%2)+.012*j,1.602-j*.025,-.199+j*.003,.052+.024*j,.004,.005,'#716650')
  for (const x of [-.358,.358])block(x,1.43,-.153,.023,.145,.027,brass)
  drum(0,1.42,-.135,.009,.787,brass,'x')
  for (const x of [-.222,.222])drum(x,1.42,-.135,.018,.096,ink,'x')
  block(-.55,1.419,-.185,.351,.022,.036,brass)
  beam(-.711,1.421,-.17,-.745,1.462,-.007,.017,brass)
  block(-.744,1.47,.015,.072,.024,.051,ink)
  sign(0,1.264,-.014,.31,.05,'SPARK',ink,'#f9cb76')
  for(let i=0;i<4;i++)for(let j=0;j<(i===3?8:10);j++){
    const x=(j-(i===3?3.5:4.5))*.087+.008*(i%2), z=.008+i*.073, y=1.194-i*.014
    drum(x,y-.034,z,.009,.086,brass,'y',7)
    drum(x,y+.004,z,.034,.016,brass,'y',12)
    drum(x,y+.014,z,.028,.009,i===2&&j===0?'#ad472e':'#fff1cc','y',12)
    block(x,y+.02,z,.01,.002,.005,ink)
  }
  bevel(0,1.102,.303,.582,.041,.047,.018,'#32251c')
}

function idea(g) {
  const { block, drum, stone } = g
  block(0, 1.74, -.385, 2, 1.29, .065, wood)
  block(0, 1.74, -.329, 1.91, 1.18, .055, '#bc7846')
  for (let j = 0; j < 8; j++) {
    const x = -.69 + j % 4 * .45, y = j < 4 ? 1.98 : 1.52
    block(x, y, -.27, .35, .38, .032, papers[j % 4], j % 2 ? .072 : -.13)
    drum(x, y + .12, -.24, .026, .05, red, 'z', 6)
    for (let n = 0; n < 3; n++) block(x, y + .026 - n * .055, -.245, .2 - n * .032, .013, .012, dark)
  }
  drum(.76, 1, .07, .14, .2, metal)
  for (let j = 0; j < 5; j++) block(.76, 1.16, .07, .032, .34, .032, papers[j % 4], -.35 + .18 * j)
  drum(-.67, 1.015, .09, .12, .23, gold)
  stone(-.67, 1.26, .09, .37, .43, .37, '#ffd358')
}

function calendar(g) {
  const { block, drum } = g
  block(-.19, 1.73, -.36, 1.75, 1.25, .1, linen)
  block(-.19, 2.22, -.30, 1.76, .26, .05, red)
  for (let j = 0; j < 28; j++) {
    block(-.91 + j % 7 * .24, 1.94 - Math.floor(j / 7) * .22, -.288, .193, .175, .055,
      j === 16 ? red : j % 7 === 0 ? gold : '#c6ad94')
  }
  for (let j = 0; j < 5; j++) drum(-.79 + .3 * j, 2.325, -.25, .036, .2, metal)
  analogue(g, 1.12, 1.83, -.41, .345)
  binders(g, .72, .92, .03, 4)
}

function dispatch(g) {
  const { drum, block } = g
  block(0, .98, 0, 2.37, .12, .77, dark)
  for (let j = -7; j <= 7; j++) drum(j * .151, 1.052, 0, .073, .76, tile, 'z', 9)
  parcel(g, -.72, 1.13, 0, .61, .48, .54)
  parcel(g, -.08, 1.13, 0, .62, .74, .62, '#d69453')
  parcel(g, .61, 1.13, 0, .65, .35, .48)
  for (const side of [-1, 1]) {
    block(side * .84, 2.045, -.36, .19, .055, .085, pine)
    block(side * .88, 2.045, -.36, .14, .045, .09, pine, side * .72)
  }
}

function boards(g) {
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * .81
    g.block(x, 1.74, -.36, .744, 1.11, .075, linen)
    g.block(x, 2 - j * .22, -.309, .62, .35, .058, [pine, red, gold][j])
    for (let k = 0; k < 3; k++) g.block(x, (j < 2 ? 1.48 : 2.13) - k * .067, -.287, .6 - k * .086, .023, .04, dark)
    g.block(-.43, .94 + .048 * j, .04, .76, .05, .54, papers[j], 0, 0, j * .14)
  }
}

function archive(g) {
  for (let j = 0; j < 15; j++) {
    const x = j % 5 * .47 - .94, y = 1.2 + Math.floor(j / 5) * .43, z = j === 6 ? .13 : -.12
    g.block(x, y, z, .45, .41, .52, j % 2 ? wood : '#8a512c')
    g.block(x, y + .033, z + .265, .24, .17, .027, gold)
    g.block(x, y + .05, z + .284, .19, .078, .029, linen)
    g.block(x, y - .075, z + .29, .13, .05, .058, dark)
  }
}

function signal(g) {
  const { block, drum, bevel, sign, orb } = g
  block(0,1.76,-.307,2.585,.99,.214,'#462e23')
  block(0,1.76,-.185,2.521,.938,.045,'#815837')
  block(0,1.76,-.149,2.472,.882,.046,'#1d3839')
  for (let j = -1; j <= 1; j++) {
    const x=j*.801, c=['#db461e','#e8ad43','#349a74'][j+1]
    for(const [r,z,k] of [[.327,-.103,dark],[.311,-.061,gold],[.288,-.047,metal],[.269,-.019,'#d6ad6a'],[.255,.004,linen]])drum(x,1.813,z,r,.043,k,'z',44)
    for(let i=0;i<=32;i++){
      const a=(i-16)*.141
      block(x+.222*Math.sin(a),1.813+.222*Math.cos(a),.029,.007,i%4?.017:.04,.006,i>24?red:dark,-a)
    }
    sign(x,1.734,.032,.217,.049,['REACH','REPLIES','SAVES'][j+1],linen,dark)
    const angle=[-.92,.27,.8][j+1]
    block(x+.078*Math.sin(angle),1.813+.078*Math.cos(angle),.05,.015,.243,.011,c,-angle)
    drum(x,1.813,.061,.037,.022,gold,'z',14)
    drum(x,1.813,.079,.02,.013,dark,'z',10)
    for (const s of [-1,1])for(const v of [-1,1]){
      drum(x+s*.334,1.765+v*.358,-.116,.024,.041,gold,'z',8)
      block(x+s*.334,1.765+v*.358,-.094,.029,.007,.009,dark,s*.55)
    }
    bevel(x,.963,.149,.644,.099,.431,.035,metal)
    for(let k=-1;k<=1;k++){
      const u=x+k*.172
      block(u,1.016,.14,.076,.007,.29,dark)
      drum(u,1.027,.14,.048,.079,gold,'x')
      block(u,1.17,.14,.024,.306,.024,gold,0,k*.58)
      orb(u,1.322-Math.abs(k)*.031,.14+k*.09,.081,.106,.081,c)
    }
  }
}

// The same seven objects as the original cutaways, at walking scale.
export function workstation(g, i) {
  g.solid(0,.84,0,2.85,.14,.86,'#7d492c')
  g.block(0,.893,0,2.9,.042,.91,'#b87948')
  g.block(0,.859,.441,2.812,.016,.015,gold)
  g.block(0,.77,.391,2.695,.048,.07,'#503426')
  for(let j=-1;j<=1;j++){
    g.block(j*.728,.676,.373,.708,.16,.089,'#5b3425')
    g.block(j*.728,.678,.418,.636,.116,.014,'#8d5432')
    g.drum(j*.728,.681,.45,.037,.066,gold,'z',16,.83)
  }
  for (const side of [-1, 1]) {
    g.block(side * 1.21, .395, 0, .131, .81, .76, '#6f442c')
    g.block(side * 1.21, .093, 0, .25, .12, .78, dark)
  }
  g.block(0, .55, -.33, 2.44, .37, .1, '#7c452f')
  g.near(12, () => {
    ;[idea, typewriter, calendar, dispatch, boards, archive, signal][i](g)
    if (i === 1) binders(g, .71, .92, -.1, 5)
    if ([0, 1, 4].includes(i)) lamp(g, i === 1 ? -1.12 : 1.13, .09)
  })
}
