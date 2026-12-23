// Il campione a vaso ritorto: una piccola superficie 3D illuminata, colorata
// punto per punto in base alla finitura. Nessuna immagine esterna.

export type Finish =
  | 'basic' | 'matte' | 'silk' | 'silkmulti' | 'gradient' | 'marble' | 'sparkle' | 'metal' | 'galaxy'
  | 'glow' | 'wood' | 'translucent' | 'fiber' | 'foam' | 'rubber' | 'support'

type V3 = [number, number, number]
// Quattro coste che salgono ritorte: ognuna ha un lato stretto e uno largo, con lo spigolo in mezzo.
const RIBS = 4, TWIST = 2.6, PHASE = 1.25, DEPTH = 0.24, NARROW = 0.35, HEIGHT = 1.9

function radius(v: number, th: number) {
  const body = 0.4 + 0.6 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, v))), 0.8)
  const turn = ((th + (v - 0.5) * TWIST + PHASE) * RIBS) / (2 * Math.PI), f = turn - Math.floor(turn)
  const rib = f < NARROW ? f / NARROW : (1 - f) / (1 - NARROW)
  return 0.97 * body * (1 - DEPTH + DEPTH * Math.pow(rib, 0.7))
}
const point = (v: number, th: number): V3 => {
  const r = radius(v, th)
  return [r * Math.sin(th), (v - 0.5) * HEIGHT, r * Math.cos(th)]
}

interface Geo { size: number; z: Float32Array; n: Float32Array; uv: Float32Array }
const geos = new Map<number, Geo>()

function geometry(size: number): Geo {
  const cached = geos.get(size)
  if (cached) return cached
  const z = new Float32Array(size * size).fill(-9)
  const n = new Float32Array(size * size * 3)
  const uv = new Float32Array(size * size * 2)
  const half = size / 2, scale = half
  const steps = size * 4
  for (let y = 0; y < size; y++) {
    const v = (y + 0.5 - half) / scale / HEIGHT + 0.5
    if (v < 0 || v > 1) continue
    for (let i = 0; i <= steps; i++) {
      const th = -Math.PI / 1.7 + (i / steps) * ((2 * Math.PI) / 1.7)
      const p = point(v, th)
      const x = Math.floor(half + p[0] * scale)
      if (x < 0 || x >= size) continue
      const k = y * size + x
      if (p[2] <= z[k]) continue
      z[k] = p[2]
      const e = 0.012
      const a = point(v, th + e), b = point(v, th - e), c = point(v + e, th), d = point(v - e, th)
      const t: V3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
      const u: V3 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]
      const m: V3 = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]
      const l = Math.hypot(...m) * (m[2] < 0 ? -1 : 1) || 1
      n.set([m[0] / l, m[1] / l, m[2] / l], k * 3)
      uv.set([th, v], k * 2)
    }
  }
  const g = { size, z, n, uv }
  geos.set(size, g)
  return g
}

const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y)
  const s = (t: number) => t * t * (3 - 2 * t)
  const fx = s(x - ix), fy = s(y - iy)
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1)
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy
}
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const hex = (h: string): V3 => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] }
function ramp(cols: V3[], t: number): V3 {
  const f = clamp(t) * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(f))
  return cols.length < 2 ? cols[0] : mix(cols[i], cols[i + 1], f - i)
}
const norm = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l] }
const KEY = norm([-0.55, -0.65, 0.75]), H = norm([-0.3, -0.36, 1])

// [forza del riflesso, quanto è stretto]
const SPEC: Partial<Record<Finish, [number, number]>> = {
  basic: [0.2, 22], silk: [0.75, 14], silkmulti: [0.7, 14], metal: [0.6, 9], gradient: [0.2, 22], sparkle: [0.2, 20],
  galaxy: [0.3, 18], translucent: [0.55, 40], rubber: [0.1, 6], glow: [0.1, 12], marble: [0.12, 20], fiber: [0.06, 6],
}

/** Pixel RGBA (non premoltiplicati) di un vaso `size`×`size`. */
export function renderVase(size: number, finish: Finish, colors: string[]): Uint8ClampedArray<ArrayBuffer> {
  const ss = 2, g = geometry(size * ss), W = g.size
  const cols = colors.map(hex)
  const out = new Uint8ClampedArray(size * size * 4)
  const white: V3 = [1, 1, 1], black: V3 = [0, 0, 0]
  const [ks, sharp] = SPEC[finish] ?? [0, 1]

  const shade = (k: number): V3 => {
    const nx = g.n[k * 3], ny = g.n[k * 3 + 1], nz = g.n[k * 3 + 2]
    const th = g.uv[k * 2], v = g.uv[k * 2 + 1]
    const a = th * 14, b = v * 28
    let base = cols[0], extra = 0
    switch (finish) {
      case 'gradient': base = ramp(cols, v * 1.1 - 0.05); break
      case 'silkmulti': base = ramp(cols, 0.5 + nx * 0.85); break
      case 'marble': {
        const m = noise(a * 1.6, b * 1.6), f = noise(a * 4.5 + 9, b * 4.5)
        const lum = cols[0][0] * 0.3 + cols[0][1] * 0.6 + cols[0][2] * 0.1
        if (f > 0.7) base = mix(base, lum > 0.6 ? [0.2, 0.2, 0.22] : black, 0.72)
        else if (m > 0.62) base = mix(base, lum > 0.6 ? [0.55, 0.54, 0.54] : [1, 0.86, 0.76], 0.42)
        break
      }
      case 'sparkle': { const s = hash(Math.floor(a * 3.2), Math.floor(b * 3.2)); if (s > 0.9) extra = 0.25 + (s - 0.9) * 7; break }
      case 'galaxy': {
        const cloud = noise(a * 0.5, b * 0.5), s = hash(Math.floor(a * 3.6), Math.floor(b * 3.6))
        base = ramp([mix(base, black, 0.45), base, mix(base, [0.6, 0.75, 1], 0.4)], cloud)
        if (s > 0.955) extra = 0.7
        break
      }
      case 'wood': { const r = noise(a * 0.55 + noise(a, b * 0.3) * 1.2, b * 2.6); base = mix(base, r > 0.5 ? black : white, Math.abs(r - 0.5) * 0.75); break }
      case 'fiber': { const f = noise(a * 1.1 + b * 1.4, b * 4 - a * 3); extra = f > 0.74 ? 0.16 : 0; base = mix(base, black, noise(a * 5, b * 5) * 0.2); break }
      case 'foam': { const f = noise(a * 2.6, b * 2.6); base = mix(base, black, f > 0.62 ? 0.2 : 0); break }
      case 'support': { if (((th * 9 + v * 13) % 1 + 1) % 1 < 0.28) base = mix(base, cols[0][0] > 0.5 ? black : white, 0.22); break }
      case 'matte': { base = mix(base, black, 0.05 * (0.5 + 0.5 * Math.sin(v * 230))); break }
    }
    const diff = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2])
    const rim = Math.pow(1 - nz, 3)
    let light = 0.42 + 0.66 * diff
    if (finish === 'glow') light = 0.86 + 0.2 * diff
    if (finish === 'metal') light = 0.2 + 1.0 * Math.pow(diff, 1.5) + rim * 0.35
    if (finish === 'silk' || finish === 'silkmulti') light = 0.32 + 0.78 * diff
    if (finish === 'translucent') light = 0.72 + 0.3 * diff + rim * 0.25
    let c: V3 = [base[0] * light, base[1] * light, base[2] * light]
    if (finish === 'glow') c = mix(c, white, rim * 0.5)
    const h = Math.max(0, nx * H[0] + ny * H[1] + nz * H[2])
    const s = ks * Math.pow(h, sharp) + extra * (0.4 + 0.6 * diff)
    c = mix(c, finish === 'metal' ? mix(base, white, 0.6) : white, clamp(s))
    // Un filo di luce ambiente: il nero resta leggibile come volume.
    const amb = 0.05 + 0.09 * diff + 0.1 * rim
    return [c[0] + amb * (1 - c[0]), c[1] + amb * (1 - c[1]), c[2] + amb * (1 - c[2])]
  }

  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, gg = 0, b = 0, hit = 0
    for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) {
      const k = (y * ss + j) * W + x * ss + i
      if (g.z[k] < -8) continue
      const c = shade(k)
      r += c[0]; gg += c[1]; b += c[2]; hit++
    }
    if (hit) out.set([(r / hit) * 255, (gg / hit) * 255, (b / hit) * 255, ((hit / (ss * ss)) * (finish === 'translucent' ? 0.88 : 1)) * 255], (y * size + x) * 4)
  }
  return out
}
