// Miniature side buildings for the SVG renderer. Geometry uses the same oblique
// projection as the station; the near wall is open to show each workbench.
function PrintShop() {
  return (
    <>
      <path d="M-46-47H92" stroke="#754120" strokeWidth="3"/>
      {[-40, 5, 50].map((x, i) => (
        <g key={x} transform={'translate(' + x + ' -44) rotate(' + [-3, 2, -2][i] + ')'}>
          <rect x="2" y="3" width="36" height="44" fill="#683919" opacity=".2"/>
          <rect width="36" height="44" fill="#fffbec"/>
          <rect x="3" y="3" width="30" height="35" fill={['#cc4728', '#89926a', '#624437'][i]}/>
          {i === 0 && <text x="18" y="30" textAnchor="middle" fill="#ffedce"
            fontFamily="Georgia,serif" fontWeight="bold" fontSize="28">A</text>}
          {i === 1 && <><circle cx="24" cy="13" r="6" fill="#fff0c8"/>
            <path d="M3 28L14 17L24 29L33 23V38H3Z" fill="#414c3f"/></>}
          {i === 2 && <path d="M12 12L27 21L12 30Z" fill="#ffc28c"/>}
          <rect x="15" y="-5" width="6" height="9" rx="1" fill="#bd9455"/>
        </g>
      ))}
      <path d="M-69 25V53M48 25V53M75 14V40" stroke="#86512d" strokeWidth="8"/>
      <path d="M-85 25L-51 8H85L51 25Z" fill="#e6ac74"/>
      <path d="M-85 25H51V32H-85Z" fill="#9a5b31"/>
      <path d="M51 25L85 8V15L51 32Z" fill="#744328"/>
      <g transform="translate(-47 11) skewX(-60)">
        <rect width="70" height="12" fill="#667c67"/>
        <rect x="25" y="2" width="36" height="8" fill="#fff6df"/>
        <path d="M4 2H22M4 5H22M4 8H22" stroke="#b5cda8" strokeWidth=".75"/>
        <path d="M28 4H55" stroke="#b0401a" strokeWidth="2"/>
      </g>
      <g transform="translate(48 18)">
        <path d="M-4-6L-10-31M0-6V-35M3-5L10-30" stroke="#482a1b" strokeWidth="3.5"/>
        <path d="M-4-6L-9-28M0-6V-32M3-5L9-27" stroke="#d77636" strokeWidth="3.5"/>
        <path d="M-10-19H10L8 0Q0 4-8 0Z" fill="#a03a22"/>
        <ellipse ry="2.5" rx="10" cy="-19" fill="#da754a"/>
      </g>
      <path d="M-39 43H11V49H-39ZM-42 50H9V55H-42Z" fill="#ebdfc7" stroke="#a98a64"/>
      <path d="M-39 43L-22 35H28L11 43Z" fill="#fff5df"/>
      <path d="M-31 40H3" stroke="#ac2e19" strokeWidth="2"/>
    </>
  );
}

function Archive() {
  return (
    <>
      <rect x="-48" y="-49" height="89" width="142" rx="2" fill="#583729"/>
      <path d="M-49-49L-61-43V45L-49 40Z" fill="#7b4829"/>
      {Array.from({length: 12}, (_, i) => (
        <g key={i} transform={'translate(' + (-45 + (i%4)*34.9) + ' ' + (-45 + Math.floor(i/4)*28.3) + ')'}>
          <rect width="31" height="24" rx="1.5" fill={i%3 ? '#a66337' : '#b37843'}/>
          <path d="M1 23V1H30" stroke="#e7b06f" strokeWidth="1.4" fill="none"/>
          <rect x="8" y="5" width="16" height="7.5" rx="1" fill="#f1dcac" stroke="#805022" strokeWidth="2"/>
          <path d="M11 9H20" stroke="#ac7241"/>
          <path d="M10 19Q15 16 21 19" stroke="#543124" strokeWidth="3" fill="none"/>
          <path d="M10 18Q15 15 21 18" stroke="#e0b368" strokeWidth="2" fill="none"/>
        </g>
      ))}
      <path d="M24-17H56L27-3H-5Z" fill="#4f2c17"/>
      <path d="M56-17L27-3V21L56 7Z" fill="#965629"/>
      {[0, 1, 2, 3, 4].map(i => (
        <path key={i} transform={'translate(' + (20 - i*5.7) + ' ' + (-20 + i*3.1) + ')'}
          d="M0 13V1H6L8-2H17L20 1H31V13Z" fill={i%2 ? '#eee0b9' : '#e5ac61'} stroke="#b1814a"/>
      ))}
      <rect x="-5" y="-3" width="32" height="24" rx="1" fill="#b77137" stroke="#6b3922"/>
      <rect x="2" y="2" width="18" height="8" fill="#f6dfac" stroke="#714322" strokeWidth="2"/>
      <path d="M4 15Q10 12 18 15" stroke="#f2be68" strokeWidth="2.5" fill="none"/>
      <g transform="translate(-88 29)">
        <path d="M0 0L20-10H64L44 0Z" fill="#f0cf9f"/>
        <path d="M44 0L64-10V17L44 27Z" fill="#905831"/>
        <path d="M0 0H44V27H0Z" fill="#d7a56b"/>
        <path d="M23 26V0L43-10" stroke="#a43a20" strokeWidth="6"/>
        <rect x="4" y="6" width="13" height="8" fill="#fff4d8"/>
      </g>
      <path d="M84-41L39 60M64-41L19 60" stroke="#664025" strokeWidth="4"/>
      {[0, 1, 2, 3, 4].map(i => (
        <path key={i} d="M59-30H79" stroke="#deb678" strokeWidth="4"
          transform={'translate(' + -i*8.5 + ' ' + i*19 + ')'}/>
      ))}
    </>
  );
}

function SignalBox() {
  return (
    <>
      <rect x="-45" y="-48" width="137" height="61" fill="#202c2a" stroke="#846342" strokeWidth="4"/>
      <g fill="none" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M-37-34H-15L-1-20H32L46-34H84" stroke="#f0b64d"/>
        <path d="M-37-10H-18L-5-23H20L39-4H84" stroke="#87bf9c"/>
        <path d="M-37-2H-11L-1-12H24L37-25H84" stroke="#e66942"/>
      </g>
      {[-30, 9, 54, 78].map((x, i) => <circle key={x} cx={x} cy={[-34,-20,-25,-4][i]} r="3.5" fill="#ffefc4" stroke="#302820"/>)}
      <path d="M-86 23L-48 4H87L49 23V55H-86Z" fill="#5b4536"/>
      <path d="M49 23L87 4V34L49 55Z" fill="#392a23"/>
      <path d="M-86 23L-48 4H87L49 23Z" fill="#a48662"/>
      <path d="M-76 30H37V49H-76Z" fill="#413328"/>
      {[-59, -20, 19].map((x, i) => (
        <g key={x} transform={'translate('+ x + ' 0)'}>
          <ellipse cx="1" cy="16" rx="13" ry="4" fill="#513e28"/>
          <path d={'M0 16L' + (i===1 ? 7 : -6) + '-6'} stroke="#392e28" strokeWidth="4"/>
          <circle cx={i===1 ? 7 : -6} cy="-6" r="6" fill={['#c84225', '#e6a62b', '#638269'][i]} stroke="#392e28" strokeWidth="1.5"/>
          <circle cx={i===1 ? 5 : -8} cy="-8" r="1.5" fill="#fff4cd"/>
          <path d="M-9 45A10 10 0 0 1 10 45Z" fill="#ead4ad"/>
          <path d={'M0 44L' + [-5, 1, 6][i] + ' 38'} stroke="#bd3217" strokeWidth="1.5"/>
        </g>
      ))}
      <path d="M63 51V-11" stroke="#47382d" strokeWidth="5"/>
      <rect x="52" y="-42" width="22" height="55" rx="10" fill="#3b3029" stroke="#c89b61" strokeWidth="2"/>
      {['#d94127', '#ffcd5e', '#77ce9c'].map((color,i) => (
        <circle key={color} cy={i*16-31} cx="63" r="6.5" fill={color} stroke="#161710" strokeWidth="2"/>
      ))}
    </>
  );
}

const rooms = [
  { label: 'Templates', trim: '#bf4d2d', Room: PrintShop },
  { label: 'History', trim: '#74533a', Room: Archive },
  { label: 'Insights', trim: '#596447', Room: SignalBox },
];

export default function RailwayBranchRooms({ index, prefix, orbit }) {
  const { label, trim, Room } = rooms[index];
  return (
    <g className="cs-mini-room" aria-label={label} role="img">
      <ellipse cy="58" rx="142" ry="41" fill={'url(#' + prefix + 'shade)'} />
      <g transform={'skewY(' + (-10 + orbit * 8) + ')'}>
        <path d="M-107-47L-54-72H101V42L48 67H-107Z" fill="#6a432a"/>
        <path d="M-54 43V-69H99V43Z" fill={'url(#' + prefix + 'stone)'}/>
        <path d="M-104-46L-54-69V43L-104 65Z" fill="#b89573"/>
        <path d="M-104 65L-54 41H99L48 65Z" fill="#d7a978"/>
        {[-85,-63,-41,-19,3,25].map(x => (
          <path key={x} transform={'translate('+ x + ' 0)'} d="M0 65L50 41" stroke="#bd8b60" />
        ))}
        <path d="M-106 65H49V74H-106Z" fill="#825139"/>
        <path d="M49 65L101 40V49L49 74Z" fill="#513224"/>
        <path d="M-106 65H49L101 40" fill="none" stroke="#f2c58c" strokeWidth="2"/>
        <g transform="translate(-97 -31) skewY(-24)">
          <rect width="35" height="54" fill="#fbe7ba" stroke="#825132" strokeWidth="3"/>
          <path d="M0 26H35M17.5 0V54" stroke="#9f6b44" strokeWidth="3"/>
          <path d="M0 0L35 32V0Z" fill="#fff8e8" opacity=".54"/>
          <path d="M-4 55H38" stroke="#664128" strokeWidth="5"/>
        </g>
        <path d="M-109-48L-56-74H104V-65H-55L-109-39Z" fill={trim}/>
        <path d="M-109-48L-56-74H104" fill="none" stroke="#f9c895" strokeWidth="2"/>
        <rect x="-16" y="-74" width="83" height="20" rx="2" fill={trim} stroke="#efc896"/>
        <text x="25.5" y="-60" textAnchor="middle" fontWeight="700" fontSize="12.5" fill="#fff6db">{label}</text>
        <Room />
      </g>
    </g>
  );
}
