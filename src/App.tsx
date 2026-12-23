import { useLayoutEffect, useSyncExternalStore } from 'react'
import { AddPage } from './pages/Add'
import { ColorsPage } from './pages/Colors'
import { DetailPage } from './pages/Detail'
import { SettingsPage } from './pages/Settings'
import { SpoolsPage } from './pages/Spools'
import { StatsPage } from './pages/Stats'
import { dismissToast, useStore } from './store'
import { Chart, Palette, Plus, Reel, Sliders } from './ui/icons'
import { Vase } from './ui/Vase'

const route = () => location.hash.replace(/^#\/?/, '')
const useRoute = () => useSyncExternalStore((l) => { addEventListener('hashchange', l); return () => removeEventListener('hashchange', l) }, route)

const TABS = [
  ['', 'Bobine', Reel], ['colori', 'Colori', Palette], ['riepilogo', 'Riepilogo', Chart], ['impostazioni', 'Impostazioni', Sliders],
] as const
const isTab = (p: string) => TABS.some(([t]) => t === p)

// Ogni sezione ricorda dove eri arrivato; "indietro" torna alla sezione da cui sei partito.
const scrolls = new Map<string, number>()
let lastTab = ''
history.scrollRestoration = 'manual'
// Registrato prima di React: qui la pagina è ancora quella che stai lasciando.
addEventListener('hashchange', (e) => scrolls.set(new URL(e.oldURL).hash.replace(/^#\/?/, ''), scrollY))

export function App() {
  const { list, toast } = useStore()
  const path = useRoute()
  const [page, id, spool] = path.split('/')
  if (isTab(page)) lastTab = page
  const back = `#/${lastTab}`
  const selected = page === 'f' ? list.find((f) => f.id === id) : undefined
  const low = list.filter((f) => f.low).length
  useLayoutEffect(() => { scrollTo(0, isTab(path) ? scrolls.get(path) ?? 0 : 0) }, [path])

  return (
    <div className={page === 'nuovo' ? 'app no-nav' : 'app'}>
      <nav aria-label="Sezioni">
        <p className="brand"><Vase type="pla-silk" colors={['#ff6a13']} size={34} /> Filamenti</p>
        {TABS.map(([t, name, Icon], i) => (
          <a key={t} href={`#/${t}`} style={{ order: i < 2 ? i : i + 1 }} aria-current={(isTab(page) ? page : lastTab) === t ? 'page' : undefined}>
            <Icon />{name}
            {t === 'colori' && low > 0 && <b className="count" aria-label={`${low} in esaurimento`}>{low}</b>}
          </a>
        ))}
        <a className="nav-add" href="#/nuovo" aria-label="Aggiungi filamento"><Plus /><span>Aggiungi</span></a>
      </nav>
      <main>
        {page === '' ? <SpoolsPage />
          : page === 'colori' ? <ColorsPage />
            : page === 'riepilogo' ? <StatsPage />
              : page === 'impostazioni' ? <SettingsPage />
                : page === 'nuovo' ? <AddPage key={id} filamentId={id} back={id ? `#/f/${id}` : back} />
                  : selected ? <DetailPage key={path} f={selected} spoolId={spool} back={back} />
                    : <div className="empty"><h2>Questo filamento non c’è più</h2><p>Forse è stato eliminato da un altro dispositivo.</p><a className="btn" href="#/">Vai alle bobine</a></div>}
      </main>
      <div className="toast-area" role="status">
        {toast && (
          <div className="toast" key={toast.id}>
            <span>{toast.text}</span>
            {toast.undo && <button onClick={() => { const u = toast.undo!; dismissToast(); u() }}>Annulla</button>}
          </div>
        )}
      </div>
    </div>
  )
}
