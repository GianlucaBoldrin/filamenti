// Dati e calcoli. Il residuo di una bobina non è mai salvato: è `start` più la
// somma dei movimenti, così le modifiche di due dispositivi si uniscono da sole.

export interface Filament {
  id: string
  brand: string
  type: string // chiave in presets.ts
  name: string // nome del colore
  title?: string // nome scelto a mano; se manca si compone da tipo e colore
  colors: string[]
  min: number // grammi totali sotto i quali avvisare; 0 = nessun avviso per questo colore
  updatedAt: string
}

export interface Spool {
  id: string
  filamentId: string
  n: number // numero mostrato: "Bobina 2"
  capacity: number
  start: number // grammi quando è stata inserita
  sealed: boolean
  createdAt: string
  updatedAt: string
}

export interface Move {
  id: string
  batch: string // i movimenti di una stessa azione si annullano insieme
  spoolId: string
  delta: number
  kind: 'use' | 'add' | 'set'
  at: string
  opened?: boolean // questa azione ha tolto il sigillo
}

export interface Doc {
  schema: 1
  filaments: Filament[]
  spools: Spool[]
  moves: Move[]
  deleted: Record<string, string>
  prefs?: { alerts: boolean; updatedAt: string }
}

export const emptyDoc = (): Doc => ({ schema: 1, filaments: [], spools: [], moves: [], deleted: {} })

export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('')

/** Somma grezza: può scendere sotto zero se due dispositivi hanno tolto gli stessi grammi. */
export function balance(doc: Doc, spool: Spool): number {
  let g = spool.start
  for (const m of doc.moves) if (m.spoolId === spool.id) g += m.delta
  return g
}
export const remaining = (doc: Doc, spool: Spool) => Math.max(0, balance(doc, spool))

export interface SpoolView extends Spool { left: number }
export interface FilamentView extends Filament {
  spools: SpoolView[] // con filamento, nell'ordine in cui conviene usarle
  finished: SpoolView[]
  total: number
  low: boolean // da segnalare: vale per il colore intero, mai per la singola bobina
  status: Status
}
export type Status = 'disponibile' | 'esaurimento' | 'finito'

export const alertsOn = (doc: Doc) => doc.prefs?.alerts ?? true

export function views(doc: Doc): FilamentView[] {
  const alerts = alertsOn(doc)
  const left = new Map(doc.spools.map((s) => [s.id, s.start]))
  for (const m of doc.moves) if (left.has(m.spoolId)) left.set(m.spoolId, left.get(m.spoolId)! + m.delta)
  const byFilament = new Map<string, SpoolView[]>()
  for (const s of doc.spools) {
    const v = { ...s, left: Math.max(0, left.get(s.id)!) }
    byFilament.set(s.filamentId, [...(byFilament.get(s.filamentId) ?? []), v])
  }
  return doc.filaments.map((f) => {
    const all = byFilament.get(f.id) ?? []
    // Prima le aperte, e tra quelle la più vicina a finire.
    const spools = all.filter((s) => s.left > 0)
      .sort((a, b) => Number(a.sealed) - Number(b.sealed) || a.left - b.left || a.n - b.n)
    const total = spools.reduce((t, s) => t + s.left, 0)
    const low = alerts && f.min > 0 && total < f.min
    const status: Status = total <= 0 ? 'finito' : low ? 'esaurimento' : 'disponibile'
    return { ...f, spools, finished: all.filter((s) => s.left <= 0).sort((a, b) => a.n - b.n), total, low, status }
  })
}

/** Da quali bobine togliere `grams`, partendo da `firstId` e poi in ordine d'uso. */
export function planUse(spools: SpoolView[], firstId: string, grams: number): { spool: SpoolView; grams: number }[] {
  const order = [...spools].sort((a, b) => Number(b.id === firstId) - Number(a.id === firstId))
  const plan = []
  let need = grams
  for (const spool of order) {
    if (need <= 0) break
    const g = Math.min(need, spool.left)
    if (g > 0) plan.push({ spool, grams: g })
    need -= g
  }
  return plan
}

/** Unisce due copie: tiene tutto, per gli stessi id vince la più recente, le eliminazioni restano. */
export function merge(a: Doc, b: Doc): Doc {
  const deleted = { ...a.deleted, ...b.deleted }
  const join = <T extends { id: string }>(x: T[], y: T[], stamp: (t: T) => string) => {
    const map = new Map<string, T>()
    for (const item of [...x, ...y]) {
      if (deleted[item.id]) continue
      const old = map.get(item.id)
      // A parità di istante decide il contenuto, così ogni dispositivo sceglie la stessa copia.
      if (!old || stamp(item) > stamp(old) || (stamp(item) === stamp(old) && JSON.stringify(item) > JSON.stringify(old))) map.set(item.id, item)
    }
    return [...map.values()].sort((p, q) => (p.id < q.id ? -1 : 1))
  }
  const filaments = join(a.filaments, b.filaments, (f) => f.updatedAt)
  const fids = new Set(filaments.map((f) => f.id))
  const spools = join(a.spools, b.spools, (s) => s.updatedAt).filter((s) => fids.has(s.filamentId))
  const sids = new Set(spools.map((s) => s.id))
  const moves = join(a.moves, b.moves, (m) => m.at).filter((m) => sids.has(m.spoolId))
  const prefs = [a.prefs, b.prefs].filter((p) => !!p).sort((p, q) => (p.updatedAt < q.updatedAt ? 1 : -1))[0]
  return { schema: 1, filaments, spools, moves, deleted, ...(prefs && { prefs }) }
}

/** Forma stabile, per capire se due copie hanno lo stesso contenuto. */
export function canonical(doc: Doc): string {
  const sort = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(sort)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).sort(([p], [q]) => (p < q ? -1 : 1)).map(([k, x]) => [k, sort(x)]))
        : v
  return JSON.stringify(sort(merge(doc, emptyDoc())))
}

export function parseDoc(text: string): Doc {
  const d = JSON.parse(text)
  if (d?.schema !== 1 || ![d.filaments, d.spools, d.moves].every(Array.isArray)) {
    throw new Error('Il file non è un inventario Filamenti valido.')
  }
  return { ...emptyDoc(), ...d }
}

// --- colori -----------------------------------------------------------------

export const FAMILIES: [name: string, hex: string][] = [
  ['Nero', '#1b1d1e'], ['Grigio', '#8e9089'], ['Bianco', '#ffffff'], ['Beige', '#e8dbb7'],
  ['Marrone', '#7d5a3c'], ['Rosso', '#c12e1f'], ['Arancione', '#ff7a1a'], ['Giallo', '#f7d02c'],
  ['Verde', '#2f9e4c'], ['Azzurro', '#39b6cf'], ['Blu', '#1f4fb0'], ['Viola', '#6b4bc0'],
  ['Rosa', '#f07aa5'], ['Multicolore', ''],
]

export function family(colors: string[]): string {
  if (colors.length > 1) return 'Multicolore'
  const [r, g, b] = rgb(colors[0]).map((v) => v / 255)
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  const l = (max + min) / 2
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
  let h = d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  h = (h * 60 + 360) % 360
  if (l < 0.07 || (l < 0.17 && s < 0.25)) return 'Nero'
  if (l > 0.95) return 'Bianco'
  if (s < 0.16) return l > 0.87 ? 'Bianco' : 'Grigio'
  if (h >= 12 && h <= 62 && l > 0.7 && s < 0.65) return 'Beige'
  if (h >= 8 && h <= 58 && (l < 0.45 || (s < 0.5 && l < 0.62))) return 'Marrone'
  if (h < 12 || h >= 335) return l > 0.6 ? 'Rosa' : 'Rosso'
  if (h < 38) return 'Arancione'
  if (h < 66) return 'Giallo'
  if (h < 172) return 'Verde'
  if (h < 204) return 'Azzurro'
  if (h < 252) return 'Blu'
  if (h < 295 || l < 0.35) return 'Viola'
  return 'Rosa'
}

export function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// --- riepilogo ----------------------------------------------------------------

export interface Stats {
  total: number
  available: number
  sealed: number
  opened: number
  finished: number
  used: number
  used30: number
  topUsed: { f: FilamentView; grams: number }[]
  months: { key: string; grams: number }[]
}

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

export function stats(doc: Doc, list: FilamentView[], today = new Date()): Stats {
  const owner = new Map(doc.spools.map((s) => [s.id, s.filamentId]))
  const byFilament = new Map<string, number>()
  const months = Array.from({ length: 6 }, (_, i) => ({ key: monthKey(new Date(today.getFullYear(), today.getMonth() - 5 + i, 1)), grams: 0 }))
  const since = today.getTime() - 30 * 864e5
  let used = 0, used30 = 0
  for (const m of doc.moves) {
    if (m.kind !== 'use') continue // correzioni e aggiunte non sono consumo
    const g = -m.delta, at = new Date(m.at), fid = owner.get(m.spoolId)
    if (!fid) continue
    used += g
    if (at.getTime() >= since) used30 += g
    byFilament.set(fid, (byFilament.get(fid) ?? 0) + g)
    const month = months.find((x) => x.key === monthKey(at))
    if (month) month.grams += g
  }
  const spools = list.flatMap((f) => f.spools)
  return {
    total: spools.reduce((t, s) => t + s.left, 0),
    available: list.filter((f) => f.total > 0).length,
    sealed: spools.filter((s) => s.sealed).length,
    opened: spools.filter((s) => !s.sealed).length,
    finished: list.reduce((t, f) => t + f.finished.length, 0),
    used, used30, months,
    topUsed: list.filter((f) => byFilament.has(f.id)).map((f) => ({ f, grams: byFilament.get(f.id)! })).sort((a, b) => b.grams - a.grams),
  }
}

// --- testo ------------------------------------------------------------------

const nf = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2, useGrouping: false })
/** Legge i grammi scritti a mano: "112,5" vale 112 e "1.000" vale 1000. */
export const parseGrams = (s: string) => Number(s.replace(/\.(?=\d{3}(\D|$))/g, '').split(/[.,]/)[0].replace(/\D/g, '')) || 0
export const grams = (g: number) => (g >= 1000 ? `${nf.format(g / 1000)} kg` : `${nf.format(g)} g`)
