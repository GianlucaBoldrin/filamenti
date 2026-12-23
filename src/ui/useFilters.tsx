import { useState, type ReactNode } from 'react'
import { FAMILIES, family, type FilamentView } from '../model'
import { GROUPS, presetOf } from '../presets'
import { label } from '../store'
import { Close, Filter, Search } from './icons'

const rank = new Map(FAMILIES.map(([n], i) => [n, i]))
export const byName = (a: FilamentView, b: FilamentView) => label(a).localeCompare(label(b), 'it')
export const byColor = (a: FilamentView, b: FilamentView) => rank.get(family(a.colors))! - rank.get(family(b.colors))! || byName(a, b)

/** Ricerca più un pannello, chiuso di norma, con colore, tipo e ordine. */
export function useFilters<S extends string>(list: FilamentView[], sorts: [S, string][]) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [fam, setFam] = useState('')
  const [mat, setMat] = useState('')
  const [sort, setSort] = useState<S>(sorts[0][0])
  const mats = [...new Set(list.map((f) => f.type))]
  const present = new Set(list.map((f) => family(f.colors)))
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const match = (f: FilamentView) => {
    const p = presetOf(f.type), ff = family(f.colors)
    const hay = `${label(f)} ${f.name} ${p.name} ${f.brand} ${ff}`.toLowerCase()
    return words.every((w) => hay.includes(w)) && (!fam || ff === fam) && (!mat || f.type === mat || p.group === mat)
  }
  const active = Number(!!fam) + Number(!!mat) + Number(sort !== sorts[0][0])
  const reset = () => { setQ(''); setFam(''); setMat(''); setSort(sorts[0][0]) }

  const ui = (chips?: ReactNode) => (
    <div className="filters">
      <div className="filter-row">
        <label className="search"><Search /><input type="search" placeholder="Cerca" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cerca colore, tipo o marca" /></label>
        <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}><Filter /> Filtri{active > 0 && <b className="count">{active}</b>}</button>
      </div>
      {chips}
      {open && (
        <div className="panel filter-panel">
          <div className="swatches" role="group" aria-label="Colore">
            {FAMILIES.filter(([n]) => present.has(n)).map(([n, h]) => (
              <button key={n} aria-pressed={fam === n} onClick={() => setFam(fam === n ? '' : n)}><i className={h ? '' : 'multi'} style={h ? { background: h } : undefined} />{n}</button>
            ))}
          </div>
          <div className="selects">
            <label>Tipo<select value={mat} onChange={(e) => setMat(e.target.value)}>
              <option value="">Tutti</option>
              {GROUPS.filter((g) => mats.some((m) => presetOf(m).group === g)).map((g) => (
                <optgroup key={g} label={g}>
                  <option value={g}>Tutti i {g}</option>
                  {mats.filter((m) => presetOf(m).group === g).map((m) => <option key={m} value={m}>{presetOf(m).name}</option>)}
                </optgroup>
              ))}
            </select></label>
            <label>Ordine<select value={sort} onChange={(e) => setSort(e.target.value as S)}>{sorts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
          </div>
          {active > 0 && <button className="link" onClick={reset}><Close /> Togli i filtri</button>}
        </div>
      )}
    </div>
  )
  return { ui, match, sort, reset }
}
