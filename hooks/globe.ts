// The orb, played on the GPU: a true 3D hologram built in layers, each an
// unfinished shell turning on its own axis at its own pace.
//
//   shell   circuit-like traces on the main globe, with whole patches missing
//   caps    two partial lids floating just off the poles
//   inner   a smaller globe turning the other way, with iris rings at its pole
//   band    a ring of long traces round the equator, whose tilt wanders
//   arcs    large dim dashed arcs standing off outside everything
//   streak  one bright bar through the middle
//
// Motes drift through it, the AP3X mark sits in neon at its heart, and the
// whole thing leans a little toward the pointer. It centres itself on the
// chat column and sizes to the window.
import {
  PI,
  abs,
  clamp,
  composer,
  cos,
  exp,
  floor,
  fract,
  int,
  max,
  min,
  mix,
  normalize,
  picture,
  pointers,
  px,
  shader,
  shapes,
  sin,
  size,
  smoothstep,
  sqrt,
  still,
  time,
  unsigned,
  vec2,
  vec3,
  vec4,
} from 'claude-code/shader'

// Each trace is drawn as SEGMENTS straight pieces, one instance a piece.
const SEGMENTS = 10
const SHELL = 200
const CAPS = 250
const INNER = 320
const IRIS = 332
const BAND = 384
const ARCS = 410
const STREAK = 412
const MOTES = 420
const CAMERA = 3.6

// A steady number from 0 to 1 for a trace and a slot.
const rnd = (i: number, k: number): number => {
  let h = int(int(i) * 64 + int(k))
  h = int((h ^ (h >>> 16)) * 2146121005)
  h = int((h ^ (h >>> 15)) * -2073254261)
  h = int(h ^ (h >>> 16))

  return unsigned(h) / 4294967296
}

const now = (): number => time * (1 - still)

// The middle of the chat column, a little above the window's middle.
const centre = (): vec2 => {
  const middle = composer.z > composer.x ? (composer.x + composer.z) / 2 : 0.5

  return vec2(middle * size.x, size.y * 0.58)
}

const radius = (): number => {
  const wide = composer.z > composer.x ? (composer.z - composer.x) * size.x * 1.15 : size.x

  return 0.225 * min(wide, size.y)
}

// A point turned on its layer's axis, tipped and rolled as the layer is, then
// leaned toward the pointer.
const view = (x: number, y: number, z: number, spin: number, pitch: number, roll: number): vec3 => {
  let lookX = 0.5
  let lookY = 0.5

  for (const p of pointers) {
    lookX = p.where.x
    lookY = p.where.y
  }

  const x1 = x * cos(spin) + z * sin(spin)
  const z1 = z * cos(spin) - x * sin(spin)
  const y2 = y * cos(pitch) - z1 * sin(pitch)
  const z2 = y * sin(pitch) + z1 * cos(pitch)
  const x3 = x1 * cos(roll) - y2 * sin(roll)
  const y3 = x1 * sin(roll) + y2 * cos(roll)
  const leanX = (lookX - 0.5) * 0.5
  const leanY = (0.5 - lookY) * 0.4
  const x4 = x3 * cos(leanX) + z2 * sin(leanX)
  const z4 = z2 * cos(leanX) - x3 * sin(leanX)

  return vec3(x4, y3 * cos(leanY) - z4 * sin(leanY), y3 * sin(leanY) + z4 * cos(leanY))
}

// Corner `k` of trace `i`, as the eye sees it. A circuit trace runs along a
// line of latitude, jumps to another, and runs on; the other layers are arcs.
const corner = (i: number, k: number): vec3 => {
  const t = now()
  const isShell = i < SHELL
  const isCap = i >= SHELL && i < CAPS
  const isInner = i >= CAPS && i < INNER
  const isIris = i >= INNER && i < IRIS
  const isBand = i >= IRIS && i < BAND
  const isArc = i >= BAND && i < ARCS
  const isStreak = i >= ARCS
  const isCircuit = isShell || isInner
  const run = floor((k + 1) / 2)
  const level = rnd(i, 20 + floor(k / 2)) - 0.5
  const way = rnd(i, 1) < 0.5 ? -1 : 1
  const lambda0 = rnd(i, 2) * 2 * PI
  const phi0 = (2 * rnd(i, 3) - 1) * 1.3
  const stride = 0.05 + 0.13 * rnd(i, 4)
  const ring = floor((i - INNER) / 2)
  const top = rnd(i, 5) < 0.5 ? -1 : 1
  const lambda = isCircuit
    ? lambda0 + way * stride * run
    : isCap
      ? top * 0.6 + rnd(i, 2) * 3.3 + k * (0.06 + 0.07 * rnd(i, 4))
      : isIris
        ? (i - INNER - ring * 2) * PI + (k * PI) / SEGMENTS
        : isBand
          ? lambda0 + k * (0.08 + 0.2 * rnd(i, 4))
          : isArc
            ? lambda0 + k * 0.085
            : 0.4
  const phi = isCircuit
    ? clamp(phi0 + level * (0.12 + 0.3 * rnd(i, 6)), -1.45, 1.45)
    : isCap
      ? top * (0.72 + 0.62 * rnd(i, 3) + level * 0.07)
      : isIris
        ? 1.5708 - 0.2 - 0.13 * ring
        : isBand
          ? (rnd(i, 3) - 0.5) * 0.06
          : isArc
            ? (rnd(i, 3) - 0.5) * 0.04
            : 0.5
  const r = isShell
    ? 1
    : isCap
      ? 1.17
      : isInner || isIris
        ? 0.56
        : isBand
          ? 1.46 + 0.16 * rnd(i, 6)
          : isArc
            ? 1.72 + 0.09 * floor(rnd(i, 6) * 3)
            : k * 0.14 - 0.3 + (i - ARCS) * 0.012
  const spin = isShell
    ? 0.16 * t
    : isCap
      ? 0.1 * t
      : isInner || isIris
        ? -0.3 * t
        : isBand
          ? 0.2 * t
          : isArc
            ? 0.05 * t
            : 0.12 * t
  const pitch = isShell || isCap
    ? 0.42
    : isInner || isIris
      ? 0.95 + 0.2 * sin(0.2 * t)
      : isBand
        ? 0.3 + 0.3 * sin(0.13 * t)
        : isArc
          ? 1.32
          : 0.6 + 0.3 * sin(0.1 * t)
  const roll = isShell || isCap
    ? -0.28
    : isInner || isIris
      ? 0.5
      : isBand
        ? -0.12 + 0.26 * sin(0.09 * t + 1)
        : isArc
          ? 0.3
          : 0.9
  const flat = r * cos(phi)

  return view(flat * cos(lambda), r * sin(phi), flat * sin(lambda), spin, pitch, roll)
}

// How bright a layer is, how wide its line, and whether this piece is left
// out: patches of the shell and caps are missing, and the arcs are dashed.
const style = (i: number, k: number): vec3 => {
  const isShell = i < SHELL
  const isCap = i >= SHELL && i < CAPS
  const isInner = i >= CAPS && i < IRIS
  const isBand = i >= IRIS && i < BAND
  const isArc = i >= BAND && i < ARCS
  const lambda0 = rnd(i, 2) * 2 * PI
  const phi0 = (2 * rnd(i, 3) - 1) * 1.3
  const patch = sin(lambda0 * 2 + 0.7) * cos(phi0 * 2.3 + 0.4) + 0.5 * sin(lambda0 * 5 + phi0 * 3)
  const gone = isShell
    ? patch < -0.35
    : isCap
      ? rnd(i, 7) < 0.25
      : isArc
        ? k - floor(k / 2) * 2 > 0.5 && rnd(i, 7) < 0.7
        : isBand
          ? rnd(i, 30 + k) < 0.38
          : false
  const bright = isShell ? 1 : isCap ? 1 : isInner ? 0.75 : isBand ? 0.8 : isArc ? 0.6 : 2.2
  const wide = isShell || isCap || isInner ? 2.6 + 1.6 * rnd(i, 8) : isBand ? 2.8 + 1.6 * rnd(i, 8) : isArc ? 6 : 9

  return vec3(bright, wide, gone ? 1 : 0)
}

// The AP3X mark as a rough distance, in its own 1250-unit space with y down:
// below zero inside. The slanted frame with three open stripes, then A and V.
const mark = (x: number, y: number): number => {
  const down = y - 466
  const legLeft = 785 - down * 0.591
  const legRight = 808 + down * 0.19
  const arm = 1070 - down * 0.336
  const u = x - (835 - y) * 0.542
  const rows = abs(y - 652.5) - 164.5
  const stripes = min(
    min(max(abs(u - 197) - 55, rows), max(abs(u - 331) - 55, rows)),
    max(max(410 - u, x - (legLeft - 45)), rows),
  )
  const frame = max(max(120 - u, x - legLeft), -stripes)
  const letters = min(
    min(abs(x - legLeft) - 45, abs(x - legRight) - 46),
    min(abs(x - arm) - 52, max(abs(y - 723) - 35, max(x - legRight, legLeft - x))),
  )

  return max(min(frame, letters), max(466 - y, y - 835)) * 0.86
}

const ground = picture(p => {
  const c = centre()
  const big = radius()
  const dxp = p.point.x - c.x
  const dyp = p.point.y - c.y
  const r = sqrt(dxp * dxp + dyp * dyp) / big
  const halo = 0.2 * exp(-r * r * 2.4)
  const unit = (0.62 * big) / 1002
  const d = mark(621 + dxp / unit, 650 - dyp / unit) * unit
  const fill = 1 - smoothstep(-0.8, 0.8, d)
  const out = max(d, 0)
  const glow = 0.5 * exp(-out / (big * 0.05)) + 0.5 * exp(-out / (big * 0.012))
  const rim = exp(-(d * d) / 2.5)
  const red = min(halo + fill + glow + rim * 0.4, 1)
  const green = min(halo * 0.55 + fill * 0.66 + glow * 0.5 + rim * 0.36, 1)
  const blue = min(halo * 0.12 + fill * 0.2 + glow * 0.1 + rim * 0.3, 1)
  const alpha = clamp(halo + max(fill, glow * 0.85), 0, 1)

  return vec4(red * alpha, green * alpha, blue * alpha, alpha)
})

const traces = shapes(
  { count: 4, instances: STREAK * SEGMENTS, cover: 1, draw: 'strip', blend: 'add' },
  (vertex, instance) => {
    const i = floor(instance / SEGMENTS)
    const k = instance - i * SEGMENTS
    const end = floor(vertex / 2)
    const side = (vertex - end * 2) * 2 - 1
    const from = corner(i, k)
    const to = corner(i, k + 1)
    const look = style(i, k)
    const c = centre()
    const big = radius()
    const nearFrom = CAMERA / (CAMERA - from.z)
    const nearTo = CAMERA / (CAMERA - to.z)
    const fx = c.x + big * nearFrom * from.x
    const fy = c.y + big * nearFrom * from.y
    const tx = c.x + big * nearTo * to.x
    const ty = c.y + big * nearTo * to.y
    const along = normalize(vec2(tx - fx, ty - fy + 0.0001))
    const near = end > 0.5 ? nearTo : nearFrom
    const half = look.y * near * (big / 300 + 0.45)
    // Each piece reaches a little past its ends, so corners close.
    const reach = (end * 2 - 1) * half * 0.35
    const ax = (end > 0.5 ? tx : fx) + along.x * reach
    const ay = (end > 0.5 ? ty : fy) + along.y * reach
    const z = end > 0.5 ? to.z : from.z
    const depth = 0.25 + 0.75 * smoothstep(-1.4, 1.4, z)

    return {
      at: vec2(((ax - along.y * side * half) / size.x) * 2 - 1, ((ay + along.x * side * half) / size.y) * 2 - 1),
      a: vec4(side, (k + end) / SEGMENTS, depth * look.x, rnd(i, 9)),
      hide: look.z > 0.5,
    }
  },
  spot => {
    const across = spot.a.x
    const t = spot.a.y
    // A thin hot line inside a wide soft glow.
    const line = exp(-across * across * 26) + 0.3 * exp(-across * across * 3.2)
    const ends = smoothstep(0, 0.06, t) * (1 - smoothstep(0.96, 1, t))
    // A pulse of light travels each trace.
    const gap = abs(t - fract(now() * (0.1 + 0.12 * spot.a.w) + spot.a.w * 7))
    const pulse = exp(-gap * gap * 90)
    const strength = line * ends * spot.a.z * (0.5 + 0.35 * spot.a.w + 0.9 * pulse)
    const heat = clamp(pulse * 0.8 + line * 0.18, 0, 1)
    const alpha = clamp(strength, 0, 1)

    return vec4(alpha, mix(0.52, 0.92, heat) * alpha, mix(0.1, 0.72, heat) * alpha, alpha)
  },
)

const motes = shapes(
  { count: MOTES, cover: 1, draw: 'points', blend: 'add' },
  vertex => {
    const lambda = rnd(vertex, 9) * 2 * PI
    const s = 2 * rnd(vertex, 10) - 1
    const flat = sqrt(max(1 - s * s, 0))
    const r = 0.2 + 0.85 * sqrt(rnd(vertex, 11))
    const at3 = view(r * flat * cos(lambda), r * s, r * flat * sin(lambda), 0.16 * now() * (0.5 + rnd(vertex, 12)), 0.42, -0.28)
    const c = centre()
    const big = radius()
    const near = CAMERA / (CAMERA - at3.z)
    const twinkle = 0.55 + 0.45 * sin(now() * (0.4 + rnd(vertex, 13)) + rnd(vertex, 14) * 6.28)

    return {
      at: vec2(((c.x + big * near * at3.x) / size.x) * 2 - 1, ((c.y + big * near * at3.y) / size.y) * 2 - 1),
      size: clamp(((1.6 + 2.6 * rnd(vertex, 15)) * near) / px, 1, 24),
      a: vec4(twinkle * (0.3 + 0.7 * smoothstep(-1, 1, at3.z)), 0, 0, 0),
    }
  },
  spot => {
    const qx = spot.coord.x - 0.5
    const qy = spot.coord.y - 0.5
    const soft = clamp(1 - 2 * sqrt(qx * qx + qy * qy), 0, 1)
    const alpha = soft * soft * spot.a.x

    return vec4(alpha, 0.8 * alpha, 0.5 * alpha, alpha)
  },
)

export default shader({ fps: 30, passes: [ground, traces, motes] })
