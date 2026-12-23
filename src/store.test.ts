import { beforeEach, expect, test, vi } from 'vitest'

// Un finto GitHub con sha e conflitti veri; ogni "dispositivo" è una copia separata dell'app.
let file: { text: string; sha: number } | null
let messages: string[]
let online: boolean
let beforePut: (() => void) | null
let bigFile: boolean

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status })
const enc = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)))
const dec = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)))

async function fakeFetch(url: string, init: RequestInit = {}) {
  if (!online) throw new TypeError('Failed to fetch')
  if (url.includes('/git/blobs/')) return new Response(file!.text)
  if (!url.includes('/filamenti-data')) return json({}, 404)
  if (!url.includes('/contents/')) return url.endsWith('/filamenti-data') ? json({ private: true }) : json({}, 404)
  if (init.method !== 'PUT') {
    if (!file) return json({}, 404)
    return json(bigFile ? { sha: file.sha, content: '', encoding: 'none' } : { sha: file.sha, content: enc(file.text), encoding: 'base64' })
  }
  const hook = beforePut; beforePut = null; hook?.()
  const body = JSON.parse(init.body as string)
  if ((file?.sha ?? undefined) !== body.sha) return json({}, file && !body.sha ? 422 : 409)
  file = { text: dec(body.content), sha: (file?.sha ?? 0) + 1 }
  messages.push(body.message)
  return json({ content: { sha: file.sha } })
}

const config = { owner: 'io', repo: 'filamenti-data', token: 'x' }
async function device(memory = new Map<string, string>()) {
  vi.resetModules()
  const ls = { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => void memory.set(k, v), removeItem: (k: string) => void memory.delete(k) }
  vi.stubGlobal('localStorage', ls)
  const s = await import('./store')
  const act = async (fn: () => unknown) => {
    vi.stubGlobal('localStorage', ls)
    fn()
    await vi.waitFor(() => expect(s.getState().sync).not.toBe('syncing'), { timeout: 8000 })
  }
  return { s, act, memory, f: () => s.getState().list[0] }
}
const nero = { brand: 'Bambu Lab', type: 'pla-basic', name: 'Nero più', colors: ['#101010'], min: 300 }
const full = { capacity: 1000, start: 1000, sealed: true, count: 1 }

beforeEach(() => {
  file = null; messages = []; online = true; beforePut = null; bigFile = false
  vi.stubGlobal('fetch', fakeFetch)
})

test('i dati passano da un dispositivo all’altro, con commit leggibili', async () => {
  const pc = await device()
  await pc.act(() => pc.s.setConfig(config))
  await pc.act(() => pc.s.addSpools(nero, full))
  await pc.act(() => pc.s.use(pc.f(), pc.f().spools[0].id, 112))
  expect(messages.at(-1)).toBe('PLA Basic Nero più: tolti 112 g dalla bobina 1')
  const phone = await device()
  await phone.act(() => phone.s.setConfig(config))
  expect(phone.f().total).toBe(888)
  expect(phone.f().spools[0].sealed).toBe(false)
  bigFile = true
  await phone.act(() => phone.s.sync())
  expect(phone.s.getState().sync).toBe('ok')
})

test('salvataggi contemporanei: il conflitto si risolve da solo senza perdere nulla', async () => {
  const pc = await device()
  await pc.act(() => pc.s.setConfig(config))
  await pc.act(() => pc.s.addSpools(nero, full))
  const phone = await device()
  await phone.act(() => phone.s.setConfig(config))
  beforePut = () => { // il PC salva 50 g proprio mentre il telefono sta scrivendo
    const d = JSON.parse(file!.text)
    d.moves.push({ id: 'pc', batch: 'pc', spoolId: d.spools[0].id, delta: -50, kind: 'use', at: '2026-01-01T00:00:00Z' })
    file = { text: JSON.stringify(d), sha: file!.sha + 1 }
  }
  await phone.act(() => phone.s.use(phone.f(), phone.f().spools[0].id, 100))
  expect(phone.f().total).toBe(850)
  await pc.act(() => pc.s.sync())
  expect(pc.f().total).toBe(850)
})

test('senza rete: la modifica resta sul telefono, sopravvive alla chiusura e parte dopo', async () => {
  const a = await device()
  await a.act(() => a.s.setConfig(config))
  await a.act(() => a.s.addSpools(nero, full))
  online = false
  await a.act(() => a.s.use(a.f(), a.f().spools[0].id, 30))
  expect(a.s.getState().sync).toBe('offline')
  const reopened = await device(a.memory)
  expect(reopened.f().total).toBe(970)
  online = true
  await reopened.act(() => reopened.s.sync())
  expect(JSON.parse(file!.text).moves).toHaveLength(1)
  expect(messages.at(-1)).toContain('30 g')
})

test('annullare riporta grammi e sigillo, anche dopo la sincronizzazione', async () => {
  const a = await device()
  await a.act(() => a.s.setConfig(config))
  await a.act(() => a.s.addSpools(nero, full))
  await a.act(() => a.s.use(a.f(), a.f().spools[0].id, 200))
  await a.act(() => a.s.getState().toast!.undo!())
  await a.act(() => a.s.sync())
  expect(a.f().spools[0]).toMatchObject({ left: 1000, sealed: true })
})

test('un file rovinato o un repository sbagliato non vengono mai sovrascritti', async () => {
  const a = await device()
  await a.act(() => a.s.addSpools(nero, full))
  file = { text: '{"rotto":true}', sha: 1 }
  await a.act(() => a.s.setConfig(config))
  expect(a.s.getState().sync).toBe('error')
  expect(file.text).toBe('{"rotto":true}')
  await a.act(() => a.s.setConfig({ ...config, repo: 'altro' }))
  expect(a.s.getState().syncError).toContain('non trovato')
  expect(file.sha).toBe(1)
})

test('aggiungere grammi a una bobina, e annullare', async () => {
  const a = await device()
  await a.act(() => a.s.addSpools(nero, { capacity: 1000, start: 600, sealed: false, count: 1 }))
  await a.act(() => a.s.refill(a.f(), a.f().spools[0].id, 150))
  expect(a.f().total).toBe(750)
  await a.act(() => a.s.getState().toast!.undo!())
  expect(a.f().total).toBe(600)
})

test('annullare il primo uso non richiude una bobina usata di nuovo dopo', async () => {
  const a = await device()
  await a.act(() => a.s.addSpools(nero, full))
  await a.act(() => a.s.use(a.f(), a.f().spools[0].id, 100))
  const undoFirst = a.s.getState().toast!.undo!
  await a.act(() => a.s.use(a.f(), a.f().spools[0].id, 50))
  await a.act(undoFirst)
  expect(a.f().spools[0]).toMatchObject({ left: 950, sealed: false })
})

test('correggere una bobina nuova la apre, e annullare la richiude', async () => {
  const a = await device()
  await a.act(() => a.s.addSpools(nero, full))
  await a.act(() => a.s.setLeft(a.f(), a.f().spools[0].id, 700))
  expect(a.f().spools[0]).toMatchObject({ left: 700, sealed: false })
  await a.act(() => a.s.getState().toast!.undo!())
  expect(a.f().spools[0]).toMatchObject({ left: 1000, sealed: true })
})

test('conto finito sotto zero: aggiunte e correzioni danno il valore promesso', async () => {
  const a = await device()
  await a.act(() => a.s.addSpools(nero, { capacity: 1000, start: 100, sealed: false, count: 1 }))
  const spoolId = a.f().spools[0].id
  const m = (id: string) => ({ id, batch: id, spoolId, delta: -100, kind: 'use' as const, at: '2026-01-01T00:00:00Z' })
  await a.act(() => a.s.importDoc(JSON.stringify({ ...a.s.getState().doc, moves: [m('x'), m('y')] })))
  expect(a.f().total).toBe(0)
  await a.act(() => a.s.refill(a.f(), spoolId, 200))
  expect(a.f().total).toBe(200)
  await a.act(() => a.s.setLeft(a.f(), spoolId, 350))
  expect(a.f().total).toBe(350)
})

test('nome automatico, modificato e ripristinato; memoria rovinata non blocca l’avvio', async () => {
  const a = await device(new Map([['filamenti:config', '{rotto'], ['filamenti:pending', 'x']]))
  await a.act(() => a.s.addSpools(nero, full))
  expect(a.s.label(a.f())).toBe('PLA Basic Nero più')
  await a.act(() => a.s.rename(a.f(), '  Nero officina '))
  expect(a.s.label(a.f())).toBe('Nero officina')
  await a.act(() => a.s.rename(a.f(), 'PLA Basic Nero più'))
  expect(a.f().title).toBeUndefined()
})
