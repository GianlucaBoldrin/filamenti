import { useState } from 'react'
import { grams } from '../model'
import { label, useStore } from '../store'
import { Level, StatusDot, TabHead } from '../ui/bits'
import { Plus, SpoolIcon } from '../ui/icons'
import { byColor, byName, useFilters } from '../ui/useFilters'
import { Vase } from '../ui/Vase'

type Seal = 'tutte' | 'nuove' | 'aperte' | 'finite'

/** Home: una scheda per ogni bobina fisica. */
export function SpoolsPage() {
  const { list, sync } = useStore()
  const [seal, setSeal] = useState<Seal>('tutte')
  const filters = useFilters(list, [['colore', 'Per colore'], ['meno', 'Meno filamento'], ['piu', 'Più filamento'], ['nome', 'Per nome'], ['recenti', 'Ultime aggiunte']])

  const all = list.flatMap((f) => [...f.spools, ...f.finished].map((s) => ({ f, s })))
  const of: Record<Seal, typeof all> = {
    tutte: all.filter((x) => x.s.left > 0),
    nuove: all.filter((x) => x.s.left > 0 && x.s.sealed),
    aperte: all.filter((x) => x.s.left > 0 && !x.s.sealed),
    finite: all.filter((x) => x.s.left <= 0),
  }
  const current = of[seal].length ? seal : 'tutte'
  const shown = of[current].filter((x) => filters.match(x.f)).sort((a, b) => {
    const tie = byColor(a.f, b.f) || a.f.id.localeCompare(b.f.id) || Number(a.s.sealed) - Number(b.s.sealed) || a.s.left - b.s.left || a.s.n - b.s.n
    return filters.sort === 'meno' ? a.s.left - b.s.left || tie
      : filters.sort === 'piu' ? b.s.left - a.s.left || tie
        : filters.sort === 'nome' ? byName(a.f, b.f) || tie
          : filters.sort === 'recenti' ? b.s.createdAt.localeCompare(a.s.createdAt) || tie : tie
  })

  if (!all.length) return (
    <>
      <TabHead title="Bobine" />
      <div className="empty">
        <Vase type="pla-silk" colors={['#ff6a13']} size={168} />
        <h2>Inserisci la prima bobina</h2>
        <p>Scegli tipo e colore: il peso di una bobina nuova è già impostato.</p>
        <a className="btn primary" href="#/nuovo"><Plus /> Aggiungi filamento</a>
        {sync === 'off' && <a className="link" href="#/impostazioni">Ho già dei dati su GitHub</a>}
      </div>
    </>
  )
  return (
    <>
      <TabHead title="Bobine">{of.tutte.length === 1 ? '1 bobina' : `${of.tutte.length} bobine`}, {grams(of.tutte.reduce((t, x) => t + x.s.left, 0))}</TabHead>
      {sync === 'off' && <a className="notice" href="#/impostazioni">I dati sono solo su questo dispositivo. <u>Collega GitHub</u></a>}
      {filters.ui(
        <div className="scroller" role="group" aria-label="Stato delle bobine">
          {([['tutte', 'Tutte'], ['nuove', 'Nuove'], ['aperte', 'Aperte'], ['finite', 'Finite']] as [Seal, string][]).filter(([k]) => k === 'tutte' || of[k].length).map(([k, t]) => (
            <button key={k} className="chip" aria-pressed={current === k} onClick={() => setSeal(k)}>{t} <span>{of[k].length}</span></button>
          ))}
        </div>,
      )}
      <ul className="cards">
        {shown.map(({ f, s }) => (
          <li key={s.id}>
            <a className="card" href={`#/f/${f.id}/${s.id}`}>
              <div className="card-top"><StatusDot status={s.left > 0 ? f.status : 'finito'} />{s.left > 0 && <span className="seal" title={s.sealed ? 'Nuova, sigillata' : 'Aperta'}><SpoolIcon fill={s.left / s.capacity} color={f.colors[0]} sealed={s.sealed} size={22} /><span className="sr">{s.sealed ? 'Nuova' : 'Aperta'}</span></span>}</div>
              <Vase type={f.type} colors={f.colors} size={112} />
              <strong>{label(f)}</strong>
              <span className="muted">Bobina {s.n}, {s.left <= 0 ? 'finita' : s.sealed ? 'nuova' : 'aperta'}</span>
              <div className="card-end"><b>{grams(s.left)}</b><small>di {grams(s.capacity)}</small></div>
              <Level left={s.left} capacity={s.capacity} />
            </a>
          </li>
        ))}
      </ul>
      {!shown.length && <div className="empty small"><p>{of[current].length ? 'Nessuna bobina con questi filtri.' : 'Tutte le bobine sono finite.'}</p>{of[current].length > 0 && <button className="btn" onClick={() => { filters.reset(); setSeal('tutte') }}>Mostra tutte</button>}</div>}
    </>
  )
}
