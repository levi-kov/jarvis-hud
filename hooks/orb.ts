// The pane's orb and the backdrop's scene, as vector art.
//
// The real orb is the shader in globe.ts, which only a backdrop can play. The
// pane shows the same orb frozen at one moment (orb-still.ts, made from the
// shader's own placement code), with what life flat art allows: the outer arcs
// turn, the motes twinkle and the mark breathes.
import { STILL_ARCS, STILL_BODY, STILL_MOTES_A, STILL_MOTES_B } from './orb-still'

const n = (value: number): string => String(Math.round(value * 10) / 10)


// The AP3X mark, redrawn as one path in its own 1250-unit space: the slanted
// frame with its three open stripes, then the A and V, with the stripes and
// the A's counter cut out by the even-odd rule.
const LOGO_PATH =
  'M320 466H852L915 775L1018 466H1122L998 835H830L815 757L655 760L612 835H120Z' +
  'M330 488H440L262 817H152Z' +
  'M463 488H573L396 817H286Z' +
  'M597 488H718L522 817H420Z' +
  'M778 548L806 687L697 688Z'

// Neon: two soft halos under a bright fill with a hot edge. It sits upright
// at the heart of the sphere, 50 units wide, and does not spin.

// Neon: two soft halos under a bright fill with a hot edge, sized as the
// shader draws it.
const LOGO = `<g transform="translate(100 100) scale(0.0297) translate(-621 -650)" fill-rule="evenodd" stroke-linejoin="round">
    <path d="${LOGO_PATH}" fill="none" stroke="#ff7a00" stroke-width="90" stroke-opacity="0.14"/>
    <path d="${LOGO_PATH}" fill="none" stroke="#ff8a1f" stroke-width="40" stroke-opacity="0.3"/>
    <path class="breathe" d="${LOGO_PATH}" fill="#ffa62e" stroke="#ffe7c2" stroke-width="7"/>
  </g>`

// Every moving part rests where the plain markup draws it, so the orb looks
// finished with motion off. `pace` under 1 quickens it all.
const orbStyle = (pace: number): string => `
  .spin { transform-origin: 100px 100px; animation: spin ${n(140 * pace)}s linear infinite; }
  .breathe { animation: breathe ${n(6 * pace + 1)}s ease-in-out infinite; }
  .twinkle { animation: twinkle 4.6s ease-in-out infinite; }
  .twinkle.t2 { animation-duration: 6.2s; animation-delay: -2s; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes breathe { 0%, 100% { opacity: 0.7; } 50% { opacity: 1; } }
  @keyframes twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
`

const ORB_DEFS = `
  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#ffb347" stop-opacity="0.34"/>
    <stop offset="30%" stop-color="#ff8a1f" stop-opacity="0.14"/>
    <stop offset="60%" stop-color="#ff7a00" stop-opacity="0.04"/>
    <stop offset="100%" stop-color="#ff8a1f" stop-opacity="0"/>
  </radialGradient>
`

// Drawn in a 200 by 200 box, centred on 100,100.
const ORB_BODY = `
  <circle cx="100" cy="100" r="100" fill="url(#glow)"/>
  <g class="spin" fill="none" stroke-linecap="round">${STILL_ARCS}</g>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">${STILL_BODY}</g>
  <g class="twinkle">${STILL_MOTES_A}</g><g class="twinkle t2">${STILL_MOTES_B}</g>
  ${LOGO}
`

const orb = (pace: number): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="280" height="280"><style>${orbStyle(pace)}</style><defs>${ORB_DEFS}</defs>${ORB_BODY}</svg>`

// At rest, and quickened while a turn runs.
export const ORB_IDLE = orb(1)
export const ORB_ACTIVE = orb(0.3)

// A neon line: a wide soft halo, a tighter one, a hot bright centre, and a
// point of light that runs along it. Ends are lengths or percentages of the
// window, so a line reaches as far as the window does.
type End = number | string
const neon = (x1: End, y1: End, x2: End, y2: End, width: number): string => {
  const ends = `x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`

  return (
    `<line ${ends} stroke="#ff7a00" stroke-width="${n(width * 9)}" stroke-opacity="0.1"/>` +
    `<line ${ends} stroke="#ff8a1f" stroke-width="${n(width * 4)}" stroke-opacity="0.28"/>` +
    `<line ${ends} stroke="#ffd9a0" stroke-width="${n(width)}" stroke-opacity="0.95"/>` +
    `<line class="run" ${ends} pathLength="1000" stroke="#fffaf0" stroke-width="${n(width * 2.2)}" stroke-dasharray="45 955"/>`
  )
}

// A small bank of level bars that rise and fall, each at its own pace.
const levels = (x: number, y: number, count: number): string => {
  let out = ''

  for (let i = 0; i < count; i++) {
    const height = 10 + ((i * 37) % 22)
    out += `<rect class="level" style="animation-duration:${n(2.6 + ((i * 7) % 5) * 0.7)}s;animation-delay:-${n((i * 13) % 4)}s" x="${x + i * 9}" y="${y - height}" width="5" height="${height}" fill="#ffb347" fill-opacity="0.7"/>`
  }

  return out
}

// The whole-window scene. Nothing is cropped at any window size: the root has
// no viewBox, so the ground fills the window, the grid keeps its cell size,
// the frame is pinned to the four edges (a nested svg at 100% is an edge to
// measure back from), and the sphere scales to the shorter side, top right.
export const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" class="scene" width="100%" height="100%">
<style>${orbStyle(1)}
  .scene { position: fixed; top: 0; left: 0; width: 100%; height: 100%; }
  .hum { animation: hum 9s ease-in-out infinite; }
  .run { animation: run 7s linear infinite; }
  .drift { animation: drift 24s linear infinite; }
  .scan { animation: scan 12s linear infinite; }
  .level { transform-box: fill-box; transform-origin: 50% 100%; animation: level 3s ease-in-out infinite; }
  .dial { transform-box: fill-box; transform-origin: 50% 50%; animation: spin 40s linear infinite; }
  .dial.back { animation-duration: 28s; animation-direction: reverse; }
  .edge { overflow: visible; }
  @keyframes hum { 0%, 100% { opacity: 0.75; } 50% { opacity: 1; } }
  @keyframes run { to { stroke-dashoffset: -1000; } }
  @keyframes drift { to { transform: translate(64px, 64px); } }
  @keyframes scan { to { transform: translateY(1300px); } }
  @keyframes level { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(0.35); } }
</style>
<defs>${ORB_DEFS}
  <pattern id="grid" width="64" height="64" patternUnits="userSpaceOnUse">
    <path d="M64 0H0V64" fill="none" stroke="#ffa040" stroke-opacity="0.3" stroke-width="1"/>
    <circle cx="0" cy="0" r="1.4" fill="#ffd27a" fill-opacity="0.5"/>
  </pattern>
  <radialGradient id="ground" cx="76%" cy="20%" r="95%">
    <stop offset="0%" stop-color="#a84a00"/>
    <stop offset="30%" stop-color="#6b2c00"/>
    <stop offset="65%" stop-color="#3a1700"/>
    <stop offset="100%" stop-color="#1c0a00"/>
  </radialGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#ffb347" stop-opacity="0"/>
    <stop offset="85%" stop-color="#ffb347" stop-opacity="0.1"/>
    <stop offset="100%" stop-color="#ffe0b0" stop-opacity="0.16"/>
  </linearGradient>
  <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#ff8a1f" stop-opacity="0.5"/>
    <stop offset="9%" stop-color="#ff8a1f" stop-opacity="0"/>
    <stop offset="90%" stop-color="#ff8a1f" stop-opacity="0"/>
    <stop offset="100%" stop-color="#ff7a00" stop-opacity="0.55"/>
  </linearGradient>
  <linearGradient id="sides" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="#ff8a1f" stop-opacity="0.35"/>
    <stop offset="6%" stop-color="#ff8a1f" stop-opacity="0"/>
    <stop offset="94%" stop-color="#ff8a1f" stop-opacity="0"/>
    <stop offset="100%" stop-color="#ff8a1f" stop-opacity="0.35"/>
  </linearGradient>
</defs>
<rect width="100%" height="100%" fill="url(#ground)"/>
<rect class="drift" x="-64" y="-64" width="300%" height="300%" fill="url(#grid)"/>
<svg width="100%" height="100%" viewBox="0 0 100 1000" preserveAspectRatio="none">
  <rect class="scan" x="0" y="-260" width="100" height="260" fill="url(#beam)"/>
</svg>
<rect width="100%" height="100%" fill="url(#rim)"/>
<rect width="100%" height="100%" fill="url(#sides)"/>
<g class="hum" stroke-linecap="round">
  <svg class="edge">
    ${neon(14, 14, '62%', 14, 1.5)}
    ${neon(14, 14, 14, '22%', 1.5)}
    ${neon(26, 27, '24%', 27, 2.4)}
    ${neon(8, '36%', 8, '60%', 1)}
  </svg>
  <svg class="edge" x="100%">
    ${neon(-8, '6%', -8, '32%', 1)}
  </svg>
  <svg class="edge" y="100%">
    ${neon(14, -14, '38%', -14, 1.5)}
    ${neon(14, -14, 14, '-26%', 1.5)}
  </svg>
  <svg class="edge" x="100%" y="100%">
    ${neon(-14, -14, '-46%', -14, 1.5)}
    ${neon(-14, -14, -14, '-52%', 1.5)}
    ${neon(-26, -27, '-30%', -27, 2.4)}
  </svg>
</g>
<svg class="edge" y="100%">
  ${levels(30, -30, 10)}
  <g fill="none" stroke="#ffb347" stroke-opacity="0.55">
    <circle class="dial" cx="52" cy="-96" r="22" stroke-width="1.6" stroke-dasharray="20 8 4 8"/>
    <circle class="dial back" cx="52" cy="-96" r="15" stroke-width="1" stroke-dasharray="2 5"/>
    <circle cx="52" cy="-96" r="5" stroke-width="1.2"/>
  </g>
</svg>
<svg class="edge" x="100%" y="100%">${levels(-90, -42, 6)}</svg>
</svg>`
