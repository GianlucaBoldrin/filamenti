// Il campione a vaso ritorto: una piccola superficie 3D illuminata, colorata
// punto per punto in base alla finitura. Nessuna immagine esterna.

export type Finish =
  | 'basic' | 'matte' | 'silk' | 'silkmulti' | 'gradient' | 'marble' | 'sparkle' | 'metal' | 'galaxy'
  | 'glow' | 'wood' | 'translucent' | 'fiber' | 'foam' | 'rubber' | 'support'

type V3 = [number, number, number]
// Forma e luce ricavate per misura da una foto del campione (scarto medio: 2% sulla luce, 1% sul contorno).
// Dall'alto in basso: raggio del corpo e torsione. Attorno: quattro coste, ognuna con un nastro piatto e una gola.
const BODY = [0.3955, 0.5539, 0.679, 0.7807, 0.8689, 0.9531, 1.0332, 1.0969, 1.1323, 1.1289, 1.0799, 0.9988, 0.9061, 0.8059, 0.6886, 0.5445, 0.3637]
const TURN = [-0.2251, -0.0917, 0.0521, 0.2022, 0.3547, 0.5058, 0.6516, 0.7884, 0.9186, 1.0487, 1.1854, 1.3294, 1.4736, 1.6104, 1.7325, 1.8322, 1.902]
const RIBS = 4, BAND = 0.2161, STEP = 0.9882, BULGE = -0.0092, FLUTE = [1, 0.7583, 0.6929, 0.7645, 0.9882]
const FRAME = 1.02
// Luce morbida da studio, in funzione dell'orientamento della superficie.
const LIGHT = [0.8132, -0.039, -0.1004, -0.0228, 0.0374, 0.0403, -0.0683, -0.011, 0.0229, -0.0038]

function curve(t: number[], v: number) {
  const x = Math.min(1, Math.max(0, v)) * (t.length - 1), i = Math.min(t.length - 2, Math.floor(x)), u = x - i
  const b = t[i], c = t[i + 1], a = t[i - 1] ?? 2 * b - c, d = t[i + 2] ?? 2 * c - b
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
}
function rib(f: number) {
  if (f < BAND) { const u = f / BAND; return STEP * (1 - u) + u + BULGE * 4 * u * (1 - u) }
  const w = ((f - BAND) / (1 - BAND)) * 4
  let sum = 0
  for (let i = 0; i < 5; i++) {
    let t = FLUTE[i]
    for (let j = 0; j < 5; j++) if (j !== i) t *= (w - j) / (i - j)
    sum += t
  }
  return sum
}
/** Una riga della superficie: raggio e torsione valgono per tutta la riga. */
const slice = (v: number) => {
  const body = curve(BODY, v), turn = curve(TURN, v), y = (v - 0.5) * 2
  return (th: number): V3 => {
    const f = ((th + turn) * RIBS) / (2 * Math.PI), r = body * rib(f - Math.floor(f))
    return [r * Math.sin(th), y, r * Math.cos(th)]
  }
}
function studio(x: number, y: number, z: number, depth: number) {
  const L = LIGHT
  return L[0] + L[1] * x + L[2] * y + L[3] * z + L[4] * x * y + L[5] * y * z + L[6] * x * z + L[7] * (x * x - y * y) + L[8] * (3 * z * z - 1) + L[9] * depth
}

interface Geo { size: number; z: Float32Array; n: Float32Array; uv: Float32Array }
const geos = new Map<number, Geo>()

function geometry(size: number): Geo {
  const cached = geos.get(size)
  if (cached) return cached
  const z = new Float32Array(size * size).fill(-9)
  const n = new Float32Array(size * size * 3)
  const uv = new Float32Array(size * size * 2)
  const half = size / 2, scale = half / FRAME
  const steps = Math.round(size * 3.4), E = 0.004
  for (let y = 0; y < size; y++) {
    const v = (y + 0.5 - half) / scale / 2 + 0.5
    if (v < 0 || v > 1) continue
    const here = slice(v), below = slice(v + E), above = slice(v - E)
    for (let i = 0; i <= steps; i++) {
      const th = -1.95 + (i / steps) * 3.9
      const p = here(th)
      const x = Math.floor(half + p[0] * scale)
      if (x < 0 || x >= size) continue
      const k = y * size + x
      if (p[2] <= z[k]) continue
      z[k] = p[2]
      const a = here(th + E), b = here(th - E), c = below(th), d = above(th)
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
const H = norm([-0.3, -0.36, 1])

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
  // Sul bianco la luce è quella della foto; sui colori scuri serve più contrasto per leggere il volume.
  const tone = cols.reduce((t, c) => t + c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1, 0) / cols.length
  const contrast = 1.25 + (1 - tone) * 1.9 + (finish === 'marble' || finish === 'wood' ? 0.8 : 0)

  const shade = (k: number): V3 => {
    const nx = g.n[k * 3], ny = g.n[k * 3 + 1], nz = g.n[k * 3 + 2]
    const th = g.uv[k * 2], v = g.uv[k * 2 + 1]
    const a = th * 13 * curve(BODY, v), b = v * 28 // passo uniforme anche dove il corpo si stringe
    let base = cols[0], extra = 0
    switch (finish) {
      case 'gradient': base = ramp(cols, v * 1.1 - 0.05); break
      case 'silkmulti': base = ramp(cols, 0.5 + nx * 0.85); break
      case 'marble': {
        const m = noise(a * 1.6, b * 1.6), f = noise(a * 4.5 + 9, b * 4.5)
        const lum = cols[0][0] * 0.3 + cols[0][1] * 0.6 + cols[0][2] * 0.1
        if (f > 0.7) base = mix(base, lum > 0.6 ? [0.25, 0.25, 0.27] : black, 0.5)
        else if (m > 0.62) base = mix(base, lum > 0.6 ? [0.55, 0.54, 0.54] : [1, 0.86, 0.76], 0.25)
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
    const soft = studio(nx, ny, nz, 0.85)
    const diff = clamp((soft - 0.66) / 0.26)
    const rim = Math.pow(1 - nz, 3)
    let light = Math.pow(soft / 0.9, contrast) * 1.02
    if (finish === 'glow') light = 0.86 + 0.2 * diff
    if (finish === 'metal') light = 0.22 + 0.95 * Math.pow(diff, 1.4) + rim * 0.3
    if (finish === 'silk' || finish === 'silkmulti') light = 0.42 + 0.68 * diff
    if (finish === 'translucent') light = 0.74 + 0.28 * diff + rim * 0.2
    let c: V3 = [base[0] * light, base[1] * light, base[2] * light]
    if (finish === 'glow') c = mix(c, white, rim * 0.5)
    const h = Math.max(0, nx * H[0] + ny * H[1] + nz * H[2])
    const s = ks * Math.pow(h, sharp) + extra * (0.4 + 0.6 * diff)
    c = mix(c, finish === 'metal' ? mix(base, white, 0.6) : white, clamp(s))
    // Un filo di luce ambiente: il nero resta leggibile come volume.
    const amb = (0.03 + 0.12 * diff + 0.08 * rim) * (1 - tone)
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
