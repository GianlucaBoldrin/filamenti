import { useState } from 'react'
import { FAMILIES, family, grams, type FilamentView } from '../model'
import { label, useStore } from '../store'
import { Level, StatusDot, TabHead } from '../ui/bits'
import { Chevron, Plus, SpoolIcon } from '../ui/icons'
import { byColor, byName, useFilters } from '../ui/useFilters'
import { Vase } from '../ui/Vase'

/** Ogni filamento con il suo totale e, sotto, le sue bobine. */
export function ColorsPage() {
  const { list } = useStore()
  const [only, setOnly] = useState(false)
  const filters = useFilters(list, [['colore', 'Per colore'], ['meno', 'Meno filamento'], ['piu', 'Più filamento'], ['nome', 'Per nome']])
  const alert = list.filter((f) => f.low).length
  const onlyAlert = only && alert > 0
  const shown = list.filter((f) => filters.match(f) && (!onlyAlert || f.low)).sort((a, b) =>
    filters.sort === 'meno' ? a.total - b.total || byName(a, b) : filters.sort === 'piu' ? b.total - a.total || byName(a, b) : filters.sort === 'nome' ? byName(a, b) : byColor(a, b))
  const groups: [string, FilamentView[]][] = filters.sort === 'colore'
    ? FAMILIES.map(([n]) => [n, shown.filter((f) => family(f.colors) === n)] as [string, FilamentView[]]).filter(([, x]) => x.length) : [['', shown]]

  if (!list.length) return <><TabHead title="Colori" /><div className="empty"><h2>Ancora nessun colore</h2><p>Qui trovi ogni filamento con il totale e le sue bobine.</p><a className="btn primary" href="#/nuovo"><Plus /> Aggiungi filamento</a></div></>
  return (
    <>
      <TabHead title="Colori">{list.length === 1 ? '1 filamento' : `${list.length} filamenti`}</TabHead>
      {filters.ui(alert > 0 && (
        <div className="scroller" role="group" aria-label="Scorta">
          <button className="chip" aria-pressed={!onlyAlert} onClick={() => setOnly(false)}>Tutti <span>{list.length}</span></button>
          <button className="chip" aria-pressed={onlyAlert} onClick={() => setOnly(true)}>Da ricomprare <span>{alert}</span></button>
        </div>
      ))}
      <div className={filters.sort === 'colore' ? 'families' : undefined}>{groups.map(([title, items]) => (
        <section key={title} className="family">
          {title && <h2>{title}<span>{grams(items.reduce((t, f) => t + f.total, 0))}</span></h2>}
          <div className="color-grid">{items.map((f) => <ColorPanel key={f.id} f={f} />)}</div>
        </section>
      ))}</div>
      {!shown.length && <div className="empty small"><p>Nessun filamento con questi filtri.</p><button className="btn" onClick={() => { filters.reset(); setOnly(false) }}>Mostra tutti</button></div>}
    </>
  )
}

function ColorPanel({ f }: { f: FilamentView }) {
  return (
    <article className="panel color">
      <a className="color-head" href={`#/f/${f.id}`}>
        <Vase type={f.type} colors={f.colors} size={68} />
        <span><strong>{label(f)}</strong><StatusDot status={f.status} /></span>
        <b>{grams(f.total)}</b>
      </a>
      {f.spools.length > 0 && <ul>
        {f.spools.map((s) => (
          <li key={s.id}><a href={`#/f/${f.id}/${s.id}`}>
            <SpoolIcon fill={s.left / s.capacity} color={f.colors[0]} sealed={s.sealed} size={26} />
            <span>Bobina {s.n}<small>{s.sealed ? 'nuova' : 'aperta'}</small></span>
            <Level left={s.left} capacity={s.capacity} />
            <b>{grams(s.left)}</b><Chevron />
          </a></li>
        ))}
      </ul>}
    </article>
  )
}
