import { expect, test } from 'vitest'
import { canonical, emptyDoc, family, grams, merge, parseGrams, planUse, stats, views, type Doc } from './model'
import { PRESETS } from './presets'

const t = (n: number) => `2026-01-01T00:00:0${n}.000Z`
const black = (): Doc => ({
  ...emptyDoc(),
  filaments: [{ id: 'f', brand: 'Bambu Lab', type: 'pla-basic', name: 'Black', colors: ['#101010'], min: 300, updatedAt: t(0) }],
  spools: [[1, 1000, true], [2, 800, false], [3, 900, false]].map(([n, start, sealed]) => ({
    id: `s${n}`, filamentId: 'f', n: n as number, capacity: 1000, start: start as number, sealed: sealed as boolean, createdAt: t(0), updatedAt: t(0),
  })),
})
const use = (id: string, spoolId: string, delta: number) => ({ id, batch: id, spoolId, delta, kind: 'use' as const, at: t(1) })

test('2,7 kg di nero restano tre bobine distinte, prima le aperte quasi finite', () => {
  const [f] = views(black())
  expect(f.total).toBe(2700)
  expect(f.spools.map((s) => s.n)).toEqual([2, 3, 1])
  expect(grams(f.total)).toBe('2,7 kg')
})

test('la sottrazione cambia solo la bobina scelta', () => {
  const [f] = views({ ...black(), moves: [use('m', 's3', -112)] })
  expect(f.spools.map((s) => [s.n, s.left])).toEqual([[3, 788], [2, 800], [1, 1000]])
})

test('se una bobina non basta, il resto viene dalle altre', () => {
  const [f] = views(black())
  expect(planUse(f.spools, 's3', 950).map((p) => [p.spool.n, p.grams])).toEqual([[3, 900], [2, 50]])
  expect(planUse(f.spools, 's2', 112).map((p) => [p.spool.n, p.grams])).toEqual([[2, 112]])
})

test('scorta minima', () => {
  const d = black()
  d.filaments[0].min = 2700
  expect(views(d)[0].low).toBe(false)
  d.moves.push(use('m', 's1', -1))
  expect(views(d)[0].low).toBe(true)
})

test('due dispositivi: i consumi si sommano, le eliminazioni restano', () => {
  const a = { ...black(), moves: [use('a', 's2', -100)] }
  const b = { ...black(), moves: [use('b', 's2', -50)], deleted: { s3: t(2) } }
  const m = merge(a, b)
  expect(views(m)[0].spools.map((s) => [s.n, s.left])).toEqual([[2, 650], [1, 1000]])
  expect(canonical(merge(b, a))).toBe(canonical(m))
  expect(canonical(merge(m, a))).toBe(canonical(m))
})

test('famiglie di colore e preset validi', () => {
  const of = (type: string, name: string) => family(PRESETS.find((p) => p.id === type)!.colors.find(([n]) => n === name)!.slice(1))
  const cases: Record<string, string> = { Black: 'Nero', 'Jade White': 'Bianco', Gray: 'Grigio', Red: 'Rosso', Orange: 'Arancione', Yellow: 'Giallo', 'Bambu Green': 'Verde', Cyan: 'Azzurro', Blue: 'Blu', Purple: 'Viola', Pink: 'Rosa', Beige: 'Beige', 'Cocoa Brown': 'Marrone' }
  for (const [name, fam] of Object.entries(cases)) expect([name, of('pla-basic', name)]).toEqual([name, fam])
  for (const p of PRESETS) for (const [n, ...h] of p.colors) {
    expect(n).toBeTruthy()
    for (const x of h) expect(x).toMatch(/^#[0-9a-f]{6}$/)
  }
})

test('avvisi: per colore, disattivabili uno per uno o tutti', () => {
  const d = black()
  d.filaments[0].min = 3000
  expect(views(d)[0].status).toBe('esaurimento')
  expect(views({ ...d, prefs: { alerts: false, updatedAt: t(1) } })[0]).toMatchObject({ low: false, status: 'disponibile' })
  d.filaments[0].min = 0
  expect(views(d)[0].status).toBe('disponibile')
  expect(views({ ...d, spools: [] })[0]).toMatchObject({ low: false, status: 'finito' })
})

test('la scelta sugli avvisi più recente vince su ogni dispositivo', () => {
  const on = { ...black(), prefs: { alerts: true, updatedAt: t(1) } }, off = { ...black(), prefs: { alerts: false, updatedAt: t(2) } }
  expect(merge(on, off).prefs!.alerts).toBe(false)
  expect(canonical(merge(on, off))).toBe(canonical(merge(off, on)))
  expect(merge(black(), off).prefs!.alerts).toBe(false)
  expect(canonical(black())).not.toBe(canonical(off))
})

test('statistiche: contano solo i grammi usati, nel mese giusto', () => {
  const at = (iso: string, id: string, delta: number, kind: 'use' | 'add' | 'set' = 'use') => ({ id, batch: id, spoolId: 's2', delta, kind, at: iso })
  const d = { ...black(), moves: [at('2026-01-10T12:00:00Z', 'a', -100), at('2025-12-20T12:00:00Z', 'b', -50), at('2025-06-20T12:00:00Z', 'c', -30), at('2026-01-11T12:00:00Z', 'd', 40, 'add'), at('2026-01-11T12:00:00Z', 'e', -7, 'set')] }
  const s = stats(d, views(d), new Date('2026-01-31T12:00:00Z'))
  expect(s).toMatchObject({ used: 180, used30: 100, available: 1, sealed: 1, opened: 2, finished: 0, total: 2553 })
  expect(s.months.map((m) => [m.key, m.grams])).toEqual([['2025-08', 0], ['2025-09', 0], ['2025-10', 0], ['2025-11', 0], ['2025-12', 50], ['2026-01', 100]])
  expect(s.topUsed[0].grams).toBe(180)
})

test('grammi scritti a mano', () => {
  expect(['112', '112,5', '1.000', '12.5', '', 'abc', '1.250,9'].map(parseGrams)).toEqual([112, 112, 1000, 12, 0, 0, 1250])
})
