import { useSyncExternalStore } from 'react'
import { ConflictError, load, save, type Config } from './github'
import {
  balance, canonical, emptyDoc, grams, merge, parseDoc, planUse, remaining, uid, views,
  type Doc, type Filament, type FilamentView, type Move, type Spool,
} from './model'
import { presetOf } from './presets'

export type SyncStatus = 'off' | 'syncing' | 'ok' | 'offline' | 'error'
export interface Toast { id: string; text: string; undo?: () => void }
interface State {
  doc: Doc
  list: FilamentView[]
  config: Config | null
  sync: SyncStatus
  syncError: string
  toast: Toast | null
}

const DOC = 'filamenti:doc', CONFIG = 'filamenti:config', PENDING = 'filamenti:pending'
const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }

function initialDoc(): Doc {
  const raw = read(DOC)
  try { return raw ? parseDoc(raw) : emptyDoc() } catch { return emptyDoc() }
}
const parsed = <T,>(k: string, fallback: T): T => { try { return JSON.parse(read(k) ?? 'null') ?? fallback } catch { return fallback } }
const doc0 = initialDoc()
const config0 = parsed<Config | null>(CONFIG, null)

let state: State = { doc: doc0, list: views(doc0), config: config0, sync: config0 ? 'syncing' : 'off', syncError: '', toast: null }
const listeners = new Set<() => void>()
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach((l) => l()) }
export const getState = () => state
export const useStore = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, getState)

// Messaggi dei commit non ancora arrivati su GitHub: sopravvivono alla chiusura dell'app.
let pending = parsed<string[]>(PENDING, [])
const storePending = () => localStorage.setItem(PENDING, JSON.stringify(pending))

function setDoc(doc: Doc) {
  localStorage.setItem(DOC, JSON.stringify(doc))
  set({ doc, list: views(doc) })
}

function commit(doc: Doc, message: string) {
  try {
    setDoc(doc)
  } catch {
    notify('Memoria del browser piena: modifica non salvata.')
    return
  }
  if (!state.config) return
  // Più ritocchi alla stessa scorta minima valgono come uno solo.
  const key = message.split(': scorta minima')[0]
  if (key !== message) pending = pending.filter((m) => !m.startsWith(`${key}: scorta minima`))
  pending.push(message)
  storePending()
  set({ sync: 'syncing' })
  clearTimeout(syncTimer)
  syncTimer = setTimeout(() => void sync(), 700)
}

let toastTimer: ReturnType<typeof setTimeout>
export function notify(text: string, undo?: () => void) {
  clearTimeout(toastTimer)
  set({ toast: { id: uid(), text, undo } })
  toastTimer = setTimeout(dismissToast, undo ? 8000 : 4000)
}
export const dismissToast = () => set({ toast: null })

// --- sincronizzazione ---------------------------------------------------------

let running = false, again = false
let syncTimer: ReturnType<typeof setTimeout>

export async function sync(): Promise<void> {
  if (!state.config) return
  clearTimeout(syncTimer)
  if (running) { again = true; return }
  running = true
  set({ sync: 'syncing' })
  try {
    for (let attempt = 0; ; attempt++) {
      const config = state.config
      if (!config) break
      const remote = await load(config)
      const merged = merge(state.doc, remote.doc ?? emptyDoc())
      if (canonical(merged) !== canonical(state.doc)) setDoc(merged)
      if (remote.doc && canonical(remote.doc) === canonical(merged)) { pending = []; storePending(); break }
      const sent = pending.length
      try {
        await save(config, merged, remote.sha, pending.slice(0, sent).join(' · ').slice(0, 500) || 'Unione modifiche')
        pending = pending.slice(sent)
        storePending()
        break
      } catch (e) {
        // Un altro dispositivo ha salvato nel frattempo: rileggo, unisco e riprovo.
        if (!(e instanceof ConflictError) || attempt >= 4) throw e
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)))
      }
    }
    set({ sync: state.config ? 'ok' : 'off', syncError: '' })
  } catch (e) {
    const offline = e instanceof TypeError
    set({
      sync: offline ? 'offline' : 'error',
      syncError: offline ? 'Senza rete. Le modifiche sono salvate qui e partiranno appena torni online.'
        : e instanceof ConflictError ? 'Troppi salvataggi insieme. Riprova.' : (e as Error).message,
    })
    again = false
  } finally {
    running = false
  }
  if (again) { again = false; void sync() }
}

export function setConfig(config: Config | null) {
  if (config) localStorage.setItem(CONFIG, JSON.stringify(config))
  else { localStorage.removeItem(CONFIG); pending = []; storePending() }
  set({ config, sync: config ? 'syncing' : 'off', syncError: '' })
  void sync()
}

export function startSync() {
  void sync()
  addEventListener('online', () => void sync())
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' || pending.length) void sync() })
  addEventListener('storage', (e) => { // altra scheda dello stesso browser
    if (e.key === DOC && e.newValue) { const doc = merge(state.doc, parseDoc(e.newValue)); set({ doc, list: views(doc) }) }
  })
}

// --- azioni ---------------------------------------------------------------------

const now = () => new Date().toISOString()
export const autoTitle = (f: Pick<Filament, 'type' | 'name'>) => `${presetOf(f.type).name} ${f.name}`
export const label = (f: Pick<Filament, 'type' | 'name' | 'title'>) => f.title || autoTitle(f)

export function addSpools(
  target: { id: string } | Omit<Filament, 'id' | 'updatedAt'>,
  spool: { capacity: number; start: number; sealed: boolean; count: number },
): string {
  const at = now()
  const { doc } = state
  const isNew = !('id' in target)
  const f: Filament = isNew ? { ...target, id: uid(), updatedAt: at } : doc.filaments.find((x) => x.id === target.id)!
  const last = Math.max(0, ...doc.spools.filter((s) => s.filamentId === f.id).map((s) => s.n))
  const added: Spool[] = Array.from({ length: spool.count }, (_, i) => ({
    id: uid(), filamentId: f.id, n: last + i + 1, capacity: spool.capacity, start: spool.start,
    sealed: spool.sealed, createdAt: at, updatedAt: at,
  }))
  commit({ ...doc, filaments: isNew ? [...doc.filaments, f] : doc.filaments, spools: [...doc.spools, ...added] },
    `${label(f)}: +${spool.count} × ${grams(spool.start)}`)
  const what = spool.count === 1 ? `Bobina ${last + 1} aggiunta` : `${spool.count} bobine aggiunte`
  notify(`${what} a ${label(f)}`, () => remove(isNew ? [f.id, ...added.map((s) => s.id)] : added.map((s) => s.id), `${label(f)}: aggiunta annullata`))
  return f.id
}

export function use(f: FilamentView, firstId: string, amount: number) {
  const plan = planUse(f.spools, firstId, amount)
  if (!plan.length) return
  const at = now(), batch = uid()
  const moves: Move[] = plan.map((p) => ({
    id: uid(), batch, spoolId: p.spool.id, delta: -p.grams, kind: 'use', at, ...(p.spool.sealed && { opened: true }),
  }))
  const opened = new Set(plan.filter((p) => p.spool.sealed).map((p) => p.spool.id))
  const { doc } = state
  const next = {
    ...doc,
    moves: [...doc.moves, ...moves],
    spools: doc.spools.map((s) => (opened.has(s.id) ? { ...s, sealed: false, updatedAt: at } : s)),
  }
  const from = plan.map((p) => `${grams(p.grams)} dalla bobina ${p.spool.n}`).join(' e ')
  commit(next, `${label(f)}: tolti ${from}`)
  const tail = plan.length === 1 ? `. Restano ${grams(plan[0].spool.left - plan[0].grams)}` : ''
  notify(`Tolti ${from}${tail}`, () => undoBatch(batch))
}

export function refill(f: FilamentView, spoolId: string, amount: number) {
  const { doc } = state
  const s = doc.spools.find((x) => x.id === spoolId)!
  const batch = uid()
  const delta = amount - Math.min(0, balance(doc, s)) // se il conto era sotto zero, prima lo riporta a zero
  commit({ ...doc, moves: [...doc.moves, { id: uid(), batch, spoolId, delta, kind: 'add', at: now() }] },
    `${label(f)}: aggiunti ${grams(amount)} alla bobina ${s.n}`)
  notify(`Aggiunti ${grams(amount)} alla bobina ${s.n}. Ora ha ${grams(remaining(state.doc, s))}`, () => undoBatch(batch))
}

export function setLeft(f: FilamentView, spoolId: string, target: number) {
  const { doc } = state
  const s = doc.spools.find((x) => x.id === spoolId)!
  if (target === remaining(doc, s)) return
  const delta = target - balance(doc, s), batch = uid(), at = now()
  const opened = s.sealed && target < s.capacity // una bobina non più piena non è più sigillata
  commit({
    ...doc,
    moves: [...doc.moves, { id: uid(), batch, spoolId, delta, kind: 'set', at, ...(opened && { opened }) }],
    spools: opened ? doc.spools.map((x) => (x.id === spoolId ? { ...x, sealed: false, updatedAt: at } : x)) : doc.spools,
  },
    `${label(f)}: bobina ${s.n} corretta a ${grams(target)}`)
  notify(`Bobina ${s.n} corretta: ${grams(target)}`, () => undoBatch(batch))
}

export function undoBatch(batch: string) {
  const { doc } = state
  const gone = doc.moves.filter((m) => m.batch === batch)
  if (!gone.length) return
  const at = now()
  // Il sigillo torna solo se quella bobina non è stata toccata da altre azioni.
  const touched = new Set(doc.moves.filter((m) => m.batch !== batch).map((m) => m.spoolId))
  const reseal = new Set(gone.filter((m) => m.opened && !touched.has(m.spoolId)).map((m) => m.spoolId))
  const doc2 = { ...doc, spools: doc.spools.map((s) => (reseal.has(s.id) ? { ...s, sealed: true, updatedAt: at } : s)) }
  remove(gone.map((m) => m.id), 'Movimento annullato', doc2)
  notify('Movimento annullato')
}

export function remove(ids: string[], message: string, base = state.doc) {
  const at = now()
  const deleted = { ...base.deleted, ...Object.fromEntries(ids.map((id) => [id, at])) }
  commit(merge({ ...base, deleted }, emptyDoc()), message)
}

export function updateFilament(id: string, patch: Partial<Filament>, message: string) {
  const { doc } = state
  commit({ ...doc, filaments: doc.filaments.map((f) => (f.id === id ? { ...f, ...patch, updatedAt: now() } : f)) }, message)
}

export function rename(f: FilamentView, text: string) {
  const title = text.trim()
  const next = title && title !== autoTitle(f) ? title : undefined
  if (next !== f.title) updateFilament(f.id, { title: next }, `${label(f)}: rinominato in ${next ?? autoTitle(f)}`)
}

export function setAlerts(alerts: boolean) {
  commit({ ...state.doc, prefs: { alerts, updatedAt: now() } }, alerts ? 'Avvisi attivati' : 'Avvisi disattivati')
}

export function setSealed(f: FilamentView, spoolId: string, sealed: boolean) {
  const { doc } = state
  const n = doc.spools.find((s) => s.id === spoolId)!.n
  commit({ ...doc, spools: doc.spools.map((s) => (s.id === spoolId ? { ...s, sealed, updatedAt: now() } : s)) },
    `${label(f)}: bobina ${n} ${sealed ? 'sigillata' : 'aperta'}`)
}

export function importDoc(text: string) {
  commit(merge(state.doc, parseDoc(text)), 'Importato un backup')
  notify('Backup importato e unito ai dati presenti')
}
