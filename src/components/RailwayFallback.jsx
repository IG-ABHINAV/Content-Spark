import { memo, useId, useLayoutEffect, useRef, useState } from 'react';
import RailwayBranchRooms from './RailwayBranchRooms';
import './RailwayFallback.css';

const names = ['Idea', 'Draft', 'Schedule', 'Export'];
const paint = [
  ['#fff7e8', '#e5ceb1', '#b79d83'],
  ['#fffdf6', '#eadac5', '#bca78e'],
  ['#ee7341', '#b33716', '#862e18'],
  ['#d95732', '#9e2f1b', '#73251b'],
];

const trees = [
  [720, 168, .65], [750, 159, .8], [781, 170, .54], [675, 197, .86],
  [1141, 238, .83], [1178, 224, 1], [1198, 258, .73], [1104, 219, .56],
  [580, 405, .72], [613, 408, .46], [652, 415, .88], [637, 402, .48],
  [56, 637, .86], [96, 605, .6], [146, 623, 1.05], [181, 606, .74],
  [756, 718, 1.2], [792, 731, .7], [827, 703, 1.35], [869, 726, .95],
  [911, 708, 1.18], [579, 758, .83], [624, 750, 1.33], [661, 735, .77],
  [394, 866, 1.6], [435, 880, 1.16], [473, 851, .98], [336, 846, .82],
  [696, 1048, 1.3], [754, 1074, 1.4], [780, 1054, .86], [875, 918, .94],
  [1260, 473, 1.32], [1306, 455, .82], [1338, 464, 1.16],
  [1157, 610, .8], [1197, 584, 1.32], [1218, 649, .94], [1090, 772, 1.46],
];

// The track is projected from a flat plane. Repeating strokes form the
// sleepers, ballast and paired steel rails without hundreds of SVG nodes.
function Track({ id, route }) {
  return (
    <g transform="scale(1 .55)" fill="none" strokeLinejoin="round">
      <defs><path id={id} d={route} /></defs>
      <use href={'#' + id} stroke="#845a30" strokeOpacity=".12" strokeWidth="99" />
      <use href={'#' + id} stroke="#bd9e7c" strokeWidth="83" />
      <use href={'#' + id} stroke="#d1bca4" strokeWidth="76" />
      <use href={'#' + id} stroke="#5e4939" strokeWidth="66" strokeDasharray="12 8" />
      <use href={'#' + id} stroke="#95765b" strokeWidth="65" strokeDasharray="9 11" />
      <use href={'#' + id} stroke="#423833" strokeWidth="52" />
      <use href={'#' + id} stroke="#e6cd9e" strokeWidth="48" />
      <use href={'#' + id} stroke="#534437" strokeWidth="43" />
      <use href={'#' + id} stroke="#c8b198" strokeWidth="37" />
      <use href={'#' + id} stroke="#705746" strokeWidth="37" strokeDasharray="12 8" />
      <use href={'#' + id} stroke="#95765b" strokeWidth="37" strokeDasharray="9 11" />
    </g>
  );
}

function Station({ id }) {
  return (
    <g transform="translate(940 338) skewY(11)">
      <ellipse cx="20" cy="-6" rx="209" ry="63" fill={id('shade')} />
      <path d="M-135 0V-106L0-187 135-106V0Z" fill={id('stone')} />
      <path d="M135 0l48-40v-106l-48 40Z" fill="#c4a98e" />
      <path d="M-136-27H135V0H-136Z" fill="#d6b899" />
      <path d="M135-27l48-40v27L135 0Z" fill="#ad8d70" />
      <path d="M149-75l22-18v-26l-22 18Z" fill="#675244" stroke="#f8e4c8" strokeWidth="4" />
      {[-82, 0, 82].map((x) => (
        <g key={x} transform={'translate(' + x + ' 0)'}>
          <path d="M-33 0V-36a33 33 0 0 1 66 0V0" fill="#49372b" stroke="#e9cbaa" strokeWidth="8" />
          <path d="M-31 0V-36Q-31-64 5-68L-13-51V-15Z" fill="#886849" />
          <path d="M-13-15V-41a23 23 0 0 1 45-8V-15Z" fill="#332720" />
          <path d="M-32 0L-13-15H31V0Z" fill="#685242" />
          <path d="M-42-24h10m-10 10h10m64-10h10m-10 10h10" stroke="#b08b6e" />
        </g>
      ))}
      <text y="-86" textAnchor="middle" fontSize="21" fontWeight="700" fill="#37271e">Content Spark</text>
      <path d="M0-154Q3-134 19-132Q3-130 0-110Q-3-130-19-132Q-3-134 0-154" fill="#c34b28" />
      <path d="M-150-106L0-193L150-106V-95L0-179L-150-95Z" fill="#843521" />
      <path d="M-150-106L0-193L48-233L-102-146Z" fill="#e4734a" />
      <path d="M0-193L48-233L198-146L150-106Z" fill={id('tiles')} />
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i} transform={'translate(' + i*10.7 + ' ' + i*6.2 + ')'} d="M0-193l48-40" stroke="#8e341d" strokeWidth="1.6" opacity=".38" />
      ))}
      <path d="M0-193L48-233M-150-106L0-193L150-106" fill="none" stroke="#f19162" strokeWidth="4" />
      <path d="M150-106l48-40v11l-48 40Z" fill="#8a321d" />
    </g>
  );
}

const Landscape = memo(function Landscape({ prefix, siteX, siteY }) {
  const id = (name) => 'url(#' + prefix + name + ')';
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id={prefix + 'clay'} gradientUnits="userSpaceOnUse" x1="450" y1="-440" x2="600" y2="1030">
          <stop offset=".15" stopColor="#f6eee6" /><stop offset=".6" stopColor="#f1e5d8" /><stop offset="1" stopColor="#e5d2bb" />
        </linearGradient>
        <linearGradient id={prefix + 'stone'} x2=".7" y2="1">
          <stop stopColor="#fffaf1" /><stop offset="1" stopColor="#e6cfb3" />
        </linearGradient>
        <linearGradient id={prefix + 'tiles'} x2=".45" y2="1">
          <stop stopColor="#ff9869" /><stop offset="1" stopColor="#b53e1c" />
        </linearGradient>
        <radialGradient id={prefix + 'shade'}>
          <stop stopColor="#51301d" stopOpacity=".52"/><stop offset=".52" stopColor="#643823" stopOpacity=".25"/><stop offset="1" stopColor="#6c4a38" stopOpacity="0"/>
        </radialGradient>
        <g id={prefix + 'pine'}>
          <ellipse rx="48" ry="14" cx="10" cy="1" fill={id('shade')}/>
          <path d="M-4 0v-29h8V0Z" fill="#614735"/>
          {[0, 16, 28].map((h, i) => (
            <g key={h} transform={'translate(0 ' + -h + ') scale(' + (1-i*.19) + ')'}>
              <path d="M-24-13Q0 0 24-13L0-62Z" fill="#626444"/>
              <path d="M-24-13L0-62L-5-9Z" fill="#a4a373"/>
              <path d="M-5-9L0-62L12-10Z" fill="#898b5c" />
            </g>
          ))}
        </g>
        <g id={prefix + 'lamp'}>
          <ellipse cx="8" rx="24" ry="7" fill={id('shade')}/>
          <path d="M-10 0v-6l6-5v-8H4v8l6 5v6Z" fill="#3e332c"/>
          <path d="M0-16v-56" stroke="#352b23" strokeWidth="5"/>
          <path d="M-5-69l-4-18H9L5-69Z" fill="#ffdc94" stroke="#463a30" strokeWidth="3"/>
          <path d="M-13-86L0-101 13-86Z" fill="#352b23"/>
        </g>
        <pattern width="93" height="67" patternUnits="userSpaceOnUse" id={prefix+'grain'}>
          <path d="M7 11h2m22 10h1m13 27h3m24-39h1m9 33h2M13 56h1" stroke="#6c4224" strokeOpacity=".13" strokeWidth="1.5"/>
          <path d="M21 2h2m22 26h4m21 20h2M2 38h3" stroke="#fff8ec" strokeOpacity=".53" strokeWidth="2"/>
        </pattern>
      </defs>
      <rect x="-2100" y="-2100" width="5400" height="5200" fill={id('clay')} />
      <g fill="none" stroke="#bc9b7a" strokeOpacity=".32" strokeWidth="2">
        <path d="M544 213Q597 210 615 179T730 130T931 109Q995 89 1280 93M500 455Q549 425 605 444T705 406T811 405M-10 573Q101 533 175 564T365 525T547 497M149 800Q260 686 404 701T721 653T982 649T1220 545M1033 774Q1042 691 1145 690T1280 615" />
      </g>
      <rect x="-2100" y="-2100" width="5400" height="5200" fill={id('grain')} />
      <Track id={prefix+'branch'} route="M400 3320C340 2410 996 2340 1077 1480C1088 1244 991 1176 783 1104L584 1052" />
      <Track id={prefix+'loop'} route="M-2020 2240C-1530 1820-410 1740-80 1610C133 1536 156 1279 318 1200L1090 824C1231 755 1197 567 1054 530C886 487 589 603 686 431C738 340 966 350 1294 125C1660-125 2200-146 3250-250" />
      {trees.filter(([x,y]) => siteX == null || Math.abs(x - siteX) > 150 ||
        y < siteY - 55 || y > siteY + 195).map(([x,y,scale]) => (
        <use key={x} href={'#'+prefix+'pine'} transform={'translate('+x+' '+y+') scale('+scale+')'} />
      ))}
      <Station id={id}/>
      <use href={'#'+prefix+'lamp'} transform="translate(740 306) scale(.91)" />
      <use href={'#'+prefix+'lamp'} transform="translate(781 399)" />
      {siteX == null && <g transform="translate(1110 627)">
        <ellipse rx="31" ry="12" fill={id('shade')} />
        <path d="M0 0v-94" stroke="#413931" strokeWidth="7" />
        <rect x="-10" y="-10" width="20" height="12" rx="3" fill="#302822"/>
        <rect x="-17" y="-119" width="34" height="65" rx="14" fill="#352b23" stroke="#705c4c" strokeWidth="4"/>
        <circle cy="-103" r="9" fill="#dd3920" stroke="#261b15" strokeWidth="4"/>
        <circle cy="-103" r="4" fill="#ffaf79"/>
        <circle cy="-72" r="9" fill="#736543" stroke="#201712" strokeWidth="4"/>
      </g>}
    </g>
  );
});

const icons = [
  'M-6 9C-6 1-14 0-14-9A14 14 0 1 1 14-9C14 0 6 1 6 9ZM-5 15H5M-2 20H2M0 8V0L-4-4M0 0L4-4',
  'M-13-19H6L14-11V18H-13ZM6-19V-11H14M-7-5H7M-7 2H7M-7 9H2',
  'M-16-14H16V16H-16ZM-16-5H16M-9-19V-10M9-19V-10M-9 2H-7M-1 2H1M7 2H9M-9 9H-7M-1 9H1M7 9H9',
  'M0-18a18 18 0 1 0 .01 0M-8 0L-2 6L9-7',
];

function DeskProp({ index }) {
  if (index === 0) return (
    <g>
      <rect x="-28" y="-35" width="54" height="29" rx="1" fill="#bb7848" stroke="#70442e" strokeWidth="2"/>
      <path d="M-21-26L-3-17L15-28M-19-14L1-23L16-13" stroke="#fbdeb0" fill="none"/>
      <rect x="-8" y="-31" width="15" height="21" fill="#fff9dc"/>
      <path d={icons[0]} transform="translate(-.5 -20) scale(.34)" fill="none" stroke="#922f11" strokeWidth="3.6"/>
      {[-24, 10].map(x => <g key={x}>
        <rect x={x} y="-31" width="10" height="7" fill="#f9dc91"/>
        <rect x={x+1} y="-18" width="10" height="7" fill="#f99366"/>
      </g>)}
      <path d="M-18 0H9L21 6H-6Z" fill="#fffce4"/>
      <path d="M10 1L21 3" stroke="#764d2b" strokeWidth="2"/>
    </g>
  );
  if (index === 1) return (
    <g>
      <rect x="-18" y="-35" width="33" height="19" fill="#fffdf0"/>
      <path d="M-13-30H10M-13-26H4" stroke="#886349" strokeWidth="1.6"/>
      <rect x="-28" y="-22" width="53" height="6" rx="2" fill="#392d26"/>
      <path d="M-21-17H19L25-4V6H-25V-4Z" fill="#657454" stroke="#3d4d32"/>
      <circle cx="-12" cy="-11" r="4.5" fill="#403b30"/>
      <circle cx="10" cy="-11" r="4.5" fill="#403b30"/>
      <path d="M-20-3H20M-17 1H17" stroke="#fff0d2" strokeDasharray="3 1.5" strokeWidth="2.5"/>
      <path d="M-9 4H9" stroke="#fff0d2" strokeWidth="2"/>
    </g>
  );
  if (index === 2) return (
    <g>
      <rect x="-22" y="-34" width="43" height="33" fill="#fff9e0" stroke="#70402c" strokeWidth="1.5"/>
      <rect x="-22" y="-34" width="43" height="8" fill="#b23413"/>
      <path d="M-13-36V-30M11-36V-30" stroke="#483b31" strokeWidth="2.5"/>
      <path d="M-16-21H16M-16-15H16M-16-9H16" stroke="#795f49" strokeDasharray="3 3" strokeWidth="2.4"/>
      <circle cx="3.5" cy="-15" r="4.5" fill="none" stroke="#ce441e" strokeWidth="2"/>
      <path d="M-15 4H18" stroke="#c33515" strokeWidth="2"/>
    </g>
  );
  return (
    <g>
      <rect x="-31" y="-2" width="60" height="9" rx="4" fill="#5a4a3e"/>
      <path d="M-27 2H27" stroke="#e1c393" strokeWidth="4" strokeDasharray="4 3"/>
      <path d="M-19-23L-9-29H22L12-23Z" fill="#eccda0"/>
      <path d="M12-23L22-29V-8L12-2Z" fill="#a6673f"/>
      <rect x="-19" y="-23" width="31" height="21" fill="#d69d62"/>
      <path d="M-4-2V-23L6-29" fill="none" stroke="#a63d1f" strokeWidth="4"/>
      <rect x="-16" y="-19" width="8" height="6" fill="#fff7d9"/>
    </g>
  );
}

function Workshop({ index }) {
  return (
    <g className="cs-mini-room" aria-hidden="true">
      <rect x="-63" y="-45" width="128" height="84" rx="7" fill="#865437"/>
      <rect x="-62" y="-43" width="121" height="72" rx="5" fill="#d9b084"/>
      <path d="M-61-42H57L45-35H-61Z" fill="#b8926c"/>
      <path d="M-61 27H52L64 38H-51Z" fill="#ba804e"/>
      <path d="M-47 4V32M49 4V32" stroke="#70462e" strokeWidth="6"/>
      <path d="M-58-2H47L58 9H-47Z" fill="#ffd5a6"/>
      <path d="M-47 9H58V14H-47Z" fill="#995d37"/>
      <path d="M-58-2L-47 9V14L-58 3Z" fill="#764729"/>
      <DeskProp index={index}/>
      <rect x="-50" y="-21" width="5" height="20" fill="#6e774b"/>
      <rect x="-44" y="-24" width="4" height="23" fill="#993c25"/>
      <path d="M-34-19L-38-1" stroke="#765238" strokeWidth="5"/>
      <ellipse cx="42" cy="2" rx="8" ry="2" fill="#835b37"/>
      <path d="M42 1V-24" stroke="#81532e" strokeWidth="2"/>
      <circle cx="42" cy="-18" r="4" fill="#ffedaa"/>
      <path d="M31-18H53L48-30H36Z" fill="#c54b22"/>
      <path d="M31-18H42V-30H36Z" fill="#ee7840"/>
    </g>
  );
}

const Car = memo(function Car({ index, prefix, active, open, onSelect }) {
  const [light, base, deep] = paint[index];
  const ink = index < 2 ? '#322419' : '#fffbef';
  const panel = prefix + 'panel' + index;
  const interactive = typeof onSelect === 'function';
  return (
    <g
      className="cs-mini-car"
      data-open={open || undefined}
      role={interactive ? 'button' : 'img'}
      aria-label={names[index]}
      aria-pressed={interactive ? active : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? () => onSelect(index) : undefined}
      onKeyDown={interactive ? (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(index);
        }
      } : undefined}
    >
      <defs>
        <linearGradient id={panel} x2=".5" y2="1">
          <stop stopColor={light} /><stop offset="1" stopColor={base} />
        </linearGradient>
      </defs>
      <ellipse cx="-3" cy="68" rx="121" ry="24" fill={'url(#'+prefix+'shade)'} />
      <rect x="-101" y="43" width="192" height="10" rx="4" fill="#352b23"/>
      <rect x="-88" y="30" width="157" height="25" rx="4" fill="#292421"/>
      <rect x="-80" y="50" width="148" height="7" rx="3" fill="#645143" />
      {[-57,-37,36,56].map((x) => (
        <g key={x} transform={'translate('+x+' 59)'}>
          <circle r="11" fill="#2b2521" stroke="#191613" strokeWidth="3" />
          <circle r="8" fill="#493b30" stroke="#8c7764" strokeWidth="2" />
          <circle r="3" fill="#bd9e78" />
        </g>
      ))}
      {/* Rounded coach shell: shaded end, roof, sunlit side and enamel line. */}
      <path d="M-88 26V-56Q-88-70-73-70H39Q47-70 51-66L70-48V42H-68Z" fill={deep}/>
      <path d="M-86-62Q-84-70-73-70H39Q47-70 51-66L70-48H-66Z" fill={light}/>
      <path d="M-86-62Q-84-70-73-70H39Q47-70 51-66L70-48H-66Z" fill="#fff8e9" opacity=".22"/>
      <path d="M-77-52V31M-87-39L-68-24" stroke="#2c1e17" strokeOpacity=".24" strokeWidth="1.5"/>
      <rect x="-69" y="-51" width="140" height="96" rx="10" fill={'url(#'+panel+')'} stroke={deep} strokeWidth="1"/>
      <path d="M-68 35V-41Q-68-50-58-50H60Q70-50 70-41" fill="none" stroke="#fff7de" strokeWidth="2" opacity=".66"/>
      <path d="M-67 34Q-67 44-58 44H61Q70 44 70 34" fill="none" stroke={deep} strokeWidth="2"/>
      {index === 3 && (
        <g>
          <rect x="44" y="-66" width="18" height="17" rx="3" fill="#483a32"/>
          <rect x="40" y="-70" width="26" height="6" rx="2" fill="#312621"/>
          <path d="M71-22H78V34H71" fill="#6a2c1c"/>
          <circle cx="77" cy="-14" r="6" fill="#ffcd6b" stroke="#382d26" strokeWidth="3"/>
          <path d="M74 31l11 21H69Z" fill="#2f2925"/>
        </g>
      )}
      <path className="cs-mini-icon" d={icons[index]} transform="translate(0 -17) scale(.92)" fill="none" stroke={ink} strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"/>
      <text y="29" textAnchor="middle" fontSize={index === 2 ? 25 : 28} fontWeight="700" letterSpacing="-.75" fill={ink}>{names[index]}</text>
      <circle cx="-57" cy="-39" r="4" stroke={deep} fill={active ? '#ffbf48' : base}/>
      {active && <rect x="-65" y="-47" width="132" height="88" rx="8" stroke="#fff2c8" strokeWidth="2" fill="none"/>}
      {open && <Workshop index={index} />}
      <rect className="cs-mini-focus" x="-91" y="-74" width="170" height="148" rx="16" fill="none" pointerEvents="all"/>
    </g>
  );
});

const branches = [
  { name: 'Templates', x: 211, y: 630, width: 154 },
  { name: 'Depot', x: 607, y: 408, width: 112 },
  { name: 'Signal Tower', x: 1090, y: 649, width: 174 },
];

function Sign({ branch, onClick }) {
  const { name, x, y, width } = branch;
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <g className="cs-mini-sign" tabIndex={0} role="link" aria-label={name}
        onClick={onClick} onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            onClick();
          }
        }}>
        <rect x={-width / 2} y="-42" width={width} height="88" fill="none" pointerEvents="all"/>
        <ellipse cy="39" rx="30" ry="5" fill="#764923" opacity=".16"/>
        <path d="M0 0v38" stroke="#5c4937" strokeWidth="7"/>
        <rect x={-width / 2} y="-19" width={width} height="42" rx="9" fill="#916d51"/>
        <rect x={-width / 2} y="-22" width={width} height="42" rx="9" fill="#fff8ec" stroke="#a58a6d" strokeWidth="2" />
        <text x="-13" y="6" textAnchor="middle" fontWeight="650" fontSize="19" fill="#402e21">{name}</text>
        <path transform={'translate('+(width/2-21)+' -1)'} d="M-6 6L6-6M-6-6H6V6"
          fill="none" stroke="#a33c20" strokeLinecap="round" strokeWidth="3"/>
      </g>
    </g>
  );
}

// Fit the whole train, not the entire landscape. This keeps the wheels round
// on narrow phones and lets the ground and tracks continue behind the controls.
function useFraming() {
  const root = useRef(null);
  const [frame, setFrame] = useState(null);
  useLayoutEffect(() => {
    const node = root.current;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = node;
      if (width && height) setFrame({ width, height });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [root, frame];
}

export default function RailwayFallback({
  className = '', progress = 0, activeStop = 0, focusStop, onSelectStop, onSelectBranch, reducedMotion, orbit = 0,
}) {
  const prefix = 'mini' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const travel = Math.max(0, Math.min(1, Number(progress) || 0)) * 120;
  const selected = Number.isInteger(focusStop) && focusStop >= 0 && focusStop < names.length + branches.length;
  const branchIndex = selected ? focusStop - names.length : -1;
  const angle = Math.max(-1, Math.min(1, Number(orbit) || 0));
  const [root, frame] = useFraming();
  const { width, height } = frame ?? { width: 1200, height: 750 };
  const mobile = width < 900;
  const wide = Math.min(width / (mobile ? 810 : 1230), height / (mobile ? 1070 : 805));
  // Keep the close-up between the mobile room tools and the workspace at 30vh.
  const zoom = Math.min(width / (mobile ? 247 : 413), height / (mobile ? 900 : 277));
  const homeX = 708 + travel * (mobile ? .82 : .5);
  const homeY = 570 - (homeX - 456) * .268;
  const signs = mobile ? branches.map((branch, index) => ({
    ...branch,
    x: homeX + [-.32, -.19, .32][index] * width / wide,
    y: homeY + [.135, -.09, .105][index] * height / wide,
  })) : branches;
  const building = signs[branchIndex];
  const centerX = building?.x ?? (selected ? 456 + focusStop * 168 + travel : homeX);
  const centerY = building?.y ?? (570 - (centerX - 456) * .268);
  const scale = building ? zoom * .84 : selected ? zoom : wide;
  const wideX = mobile ? .5 : Math.min(.66, .985 - 470 * wide / width);
  const aimX = width * (selected ? (mobile ? .5 : .26) : wideX);
  const aimY = height * (selected ? (mobile ? .19 : .53) : .63);
  const camera = 'translate(' + aimX + 'px,' + aimY + 'px) scale(' + scale +
    ') translate(' + -centerX + 'px,' + -centerY + 'px)';
  const railAngle = selected && !building ? -15 + angle * 7 : -15;
  const railY = selected && !building
    ? centerY - 168 * focusStop * Math.tan(railAngle * Math.PI / 180)
    : 570 - travel * .268;
  return (
    <svg
      className={'cs-mini-railway ' + className}
      ref={root}
      viewBox={'0 0 ' + width + ' ' + height}
      role={!selected && (onSelectStop || onSelectBranch) ? 'group' : 'img'}
      aria-label={selected ? (building?.name ?? names[focusStop]) + ' workshop' : 'Content Spark miniature railway'}
      data-focus={selected || undefined}
      data-still={reducedMotion || undefined}
    >
      <g className="cs-mini-world" style={{ transform: camera }}>
        <Landscape prefix={prefix} siteX={building?.x} siteY={building?.y} />
        {(onSelectBranch || onSelectStop) && !selected && signs.map((branch, index) => (
          <Sign key={branch.name} branch={branch} onClick={() => onSelectBranch ? onSelectBranch(index) : onSelectStop(index + names.length)} />
        ))}
        {building ? (
          <g key={building.name} transform={'translate(' + centerX + ' ' + centerY + ')'}>
            <RailwayBranchRooms index={branchIndex} prefix={prefix} orbit={angle} />
          </g>
        ) : (
          <g transform={'translate(' + (456 + travel) + ' ' + railY + ') skewY(' + railAngle + ')'}>
            {names.map((name, index) => (
              <g key={name} transform={'translate(' + (index * 168) + ' 0)'}>
                <Car index={index} prefix={prefix} active={index === activeStop}
                  open={index === focusStop} onSelect={selected ? undefined : onSelectStop} />
              </g>
            ))}
          </g>
        )}
      </g>
    </svg>
  );
}
