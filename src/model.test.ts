import { expect, test } from 'vitest'
import { canonical, emptyDoc, family, grams, merge, planUse, views, type Doc } from './model'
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
