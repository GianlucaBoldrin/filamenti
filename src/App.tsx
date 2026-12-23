import { useLayoutEffect, useSyncExternalStore } from 'react'
import { AddPage } from './pages/Add'
import { DetailPage } from './pages/Detail'
import { ListPage } from './pages/List'
import { SettingsPage } from './pages/Settings'
import { dismissToast, useStore } from './store'
import { SpoolIcon } from './ui/icons'

const useHash = () => useSyncExternalStore(
  (l) => { addEventListener('hashchange', l); return () => removeEventListener('hashchange', l) },
  () => location.hash.replace(/^#\/?/, ''),
)

let listScroll = 0
addEventListener('scroll', () => { if (!location.hash.replace(/^#\/?/, '')) listScroll = scrollY }, { passive: true })

export function App() {
  const { list, toast } = useStore()
  const [page, arg] = useHash().split('/')
  const selected = page === 'f' ? list.find((f) => f.id === arg) : undefined
  useLayoutEffect(() => {
    scrollTo(0, page ? 0 : listScroll)
    document.querySelector('.pane')?.scrollTo(0, 0)
  }, [page, arg])

  return (
    <div className={page ? 'app has-page' : 'app'}>
      <ListPage selectedId={selected?.id} />
      <main className="pane">
        {page === 'nuovo' ? <AddPage key={arg} filamentId={arg} />
          : page === 'impostazioni' ? <SettingsPage />
            : selected ? <DetailPage key={selected.id} f={selected} />
              : <div className="nothing"><SpoolIcon fill={0.7} size={56} /><p>{page === 'f' ? 'Questo filamento non c’è più.' : 'Scegli un filamento per vedere le sue bobine.'}</p>{page && <a className="btn" href="#/">Torna all’elenco</a>}</div>}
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
