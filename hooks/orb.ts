// The holographic sphere: a dense shell of glowing fragments around the
// AP3X mark in neon. Drawn once from a fixed seed, so it is the same every load,
// and used by both the backdrop and the pane.

const seeded = (seed: number): (() => number) => {
  let a = seed

  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const n = (value: number): string => String(Math.round(value * 10) / 10)
const at = (r: number, degrees: number): string => {
  const rad = (degrees * Math.PI) / 180

  return `${n(100 + r * Math.cos(rad))} ${n(100 + r * Math.sin(rad))}`
}

const COLORS = ['#ff6a00', '#ff8a1f', '#ffb347', '#ffd27a', '#fff1d6']
const WIDTHS = [0.4, 0.9, 1.7, 2.8]

// Fragments fall into a few style buckets, each drawn as one path.
const buckets = (): Map<string, string[]> => new Map<string, string[]>()
const put = (into: Map<string, string[]>, color: number, width: number, d: string): void => {
  const key = `${color}-${width}`
  const list = into.get(key) ?? []
  list.push(d)
  into.set(key, list)
}
const draw = (from: Map<string, string[]>, opacity: number): string =>
  [...from.entries()]
    .map(([key, list]) => {
      const [color, width] = key.split('-').map(Number)

      return `<path d="${list.join('')}" stroke="${COLORS[color ?? 0]}" stroke-width="${WIDTHS[width ?? 0]}" stroke-opacity="${n(opacity * (width === 3 ? 0.55 : 1))}"/>`
    })
    .join('')

// Broken arcs on a band of radii: the bulk of a shell.
const arcs = (rand: () => number, count: number, inner: number, outer: number, longest: number): Map<string, string[]> => {
  const out = buckets()

  for (let i = 0; i < count; i++) {
    const r = inner + (outer - inner) * Math.sqrt(rand())
    const start = rand() * 360
    const sweep = 2 + rand() * rand() * longest
    const color = Math.floor(rand() * 4)
    const width = rand() < 0.12 ? 3 : Math.floor(rand() * 3)
    put(out, color, width, `M${at(r, start)}A${n(r)} ${n(r)} 0 0 1 ${at(r, start + sweep)}`)
  }

  return out
}

// Short straight shards: some along the radius, some across it, some boxes.
const shards = (rand: () => number, count: number, inner: number, outer: number): Map<string, string[]> => {
  const out = buckets()

  for (let i = 0; i < count; i++) {
    const r = inner + (outer - inner) * Math.sqrt(rand())
    const angle = rand() * 360
    const length = 1.5 + rand() * 7
    const color = Math.floor(rand() * 5)
    const kind = rand()

    if (kind < 0.45) {
      put(out, color, Math.floor(rand() * 2), `M${at(r, angle)}L${at(r + length, angle)}`)
    } else if (kind < 0.8) {
      // Stepped: out, across, out again, like a circuit trace.
      const turn = (rand() - 0.5) * 8
      put(out, color, 0, `M${at(r, angle)}L${at(r + length / 2, angle)}L${at(r + length / 2, angle + turn)}L${at(r + length, angle + turn)}`)
    } else {
      const span = 1 + rand() * 4
      put(out, color, 0, `M${at(r, angle)}L${at(r + length / 2, angle)}L${at(r + length / 2, angle + span)}L${at(r, angle + span)}Z`)
    }
  }

  return out
}

const sparks = (rand: () => number, count: number): string => {
  let out = ''

  for (let i = 0; i < count; i++) {
    const r = rand() < 0.7 ? 55 + rand() * 42 : 10 + rand() * 45
    const size = 0.25 + rand() * 0.7
    out += `<circle cx="${at(r, rand() * 360).replace(' ', '" cy="')}" r="${n(size)}" fill="${COLORS[2 + Math.floor(rand() * 3)]}" fill-opacity="${n(0.5 + rand() * 0.5)}"/>`
  }

  return out
}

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
const LOGO = `<g transform="translate(100 100) scale(0.05) translate(-621 -650)" fill-rule="evenodd" stroke-linejoin="round">
    <path d="${LOGO_PATH}" fill="none" stroke="#ff7a00" stroke-width="90" stroke-opacity="0.14"/>
    <path d="${LOGO_PATH}" fill="none" stroke="#ff8a1f" stroke-width="40" stroke-opacity="0.3"/>
    <path class="breathe" d="${LOGO_PATH}" fill="#ffa62e" stroke="#ffe7c2" stroke-width="7"/>
  </g>`

const rand = seeded(20081)

// Every moving part rests where the plain markup draws it, so the sphere
// looks finished with motion off. `pace` under 1 quickens it all.
const orbStyle = (pace: number): string => `
  .spin { transform-origin: 100px 100px; animation: spin ${n(60 * pace)}s linear infinite; }
  .spin.back { animation-duration: ${n(95 * pace)}s; animation-direction: reverse; }
  .spin.inner { animation-duration: ${n(32 * pace)}s; }
  .spin.tilt { animation-duration: ${n(80 * pace)}s; }
  .flow { animation: flow ${n(26 * pace)}s linear infinite; }
  .breathe { animation: breathe ${n(6 * pace + 1)}s ease-in-out infinite; }
  .twinkle { animation: twinkle 4.6s ease-in-out infinite; }
  .twinkle.t2 { animation-duration: 6.2s; animation-delay: -2s; }
  .twinkle.t3 { animation-duration: 7.4s; animation-delay: -4s; }
  .pulse { transform-origin: 100px 100px; animation: pulse ${n(7 * pace + 1)}s ease-out infinite; }
  .pulse.p2 { animation-delay: -${n((7 * pace + 1) / 2)}s; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes flow { to { stroke-dashoffset: -400; } }
  @keyframes breathe { 0%, 100% { opacity: 0.7; } 50% { opacity: 1; } }
  @keyframes twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
  @keyframes pulse { 0% { transform: scale(0.35); opacity: 0.7; } 100% { transform: scale(1.6); opacity: 0; } }
`

const ORB_DEFS = `
  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#ffb347" stop-opacity="0.5"/>
    <stop offset="30%" stop-color="#ff8a1f" stop-opacity="0.16"/>
    <stop offset="62%" stop-color="#ff7a00" stop-opacity="0.05"/>
    <stop offset="80%" stop-color="#ff8a1f" stop-opacity="0.12"/>
    <stop offset="100%" stop-color="#ff8a1f" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="core" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#3a1500" stop-opacity="0.85"/>
    <stop offset="55%" stop-color="#7a3200" stop-opacity="0.5"/>
    <stop offset="100%" stop-color="#ff7a00" stop-opacity="0"/>
  </radialGradient>
`

// Drawn in a 200 by 200 box, centred on 100,100.
const ORB_BODY = `
  <circle cx="100" cy="100" r="100" fill="url(#glow)"/>
  <g fill="none" stroke-linecap="round">
    <g class="spin back">${draw(shards(rand, 150, 58, 90), 0.75)}${draw(arcs(rand, 60, 84, 97, 14), 0.5)}</g>
    <g class="spin">${draw(arcs(rand, 170, 60, 88, 40), 0.85)}</g>
    <g class="spin tilt"><g class="flow" stroke="#ffb347" stroke-opacity="0.45" stroke-width="0.7">
      <ellipse cx="100" cy="100" rx="74" ry="26" transform="rotate(-24 100 100)" stroke-dasharray="30 9 4 12 60 20"/>
      <ellipse cx="100" cy="100" rx="74" ry="48" transform="rotate(58 100 100)" stroke-dasharray="12 7 45 16 3 9"/>
      <ellipse cx="100" cy="100" rx="24" ry="74" transform="rotate(14 100 100)" stroke-dasharray="50 14 6 10"/>
    </g></g>
    <g class="spin inner">${draw(arcs(rand, 55, 30, 46, 70), 0.9)}${draw(shards(rand, 40, 28, 50), 0.7)}
      <path d="M${at(40, 150)}A40 40 0 0 1 ${at(40, 275)}" stroke="#ffb347" stroke-width="3.2" stroke-opacity="0.6"/>
      <path d="M${at(36, 330)}A36 36 0 0 1 ${at(36, 60)}" stroke="#ffd27a" stroke-width="2.2" stroke-opacity="0.55"/>
    </g>
  </g>
  <g class="twinkle">${sparks(rand, 40)}</g><g class="twinkle t2">${sparks(rand, 40)}</g><g class="twinkle t3">${sparks(rand, 40)}</g>
  <circle class="pulse" cx="100" cy="100" r="60" fill="none" stroke="#ffb347" stroke-width="0.7" opacity="0.2"/>
  <circle class="pulse p2" cx="100" cy="100" r="60" fill="none" stroke="#ffd27a" stroke-width="0.5" opacity="0.2"/>
  <circle cx="100" cy="100" r="34" fill="url(#core)"/>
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
<svg width="100%" height="100%" viewBox="0 0 200 200" preserveAspectRatio="xMaxYMin meet">
  <g transform="translate(76 -2) scale(0.62)" opacity="0.5">${ORB_BODY}</g>
</svg>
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
