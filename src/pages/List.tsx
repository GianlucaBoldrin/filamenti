import { useMemo, useState } from 'react'
import { FAMILIES, family, grams, type FilamentView } from '../model'
import { GROUPS, presetOf } from '../presets'
import { useStore } from '../store'
import { Cart, Close, Cloud, Gear, Plus, Search, SpoolIcon } from '../ui/icons'
import { Vase } from '../ui/Vase'

type Sort = 'colore' | 'meno' | 'più' | 'nome'
type Seal = '' | 'nuove' | 'aperte'
const SYNC: Record<string, string> = { off: 'Solo su questo dispositivo', syncing: 'Sincronizzo…', ok: 'Sincronizzato', offline: 'Senza rete', error: 'Errore di sincronizzazione' }
const order = new Map(FAMILIES.map(([n], i) => [n, i]))

export function ListPage({ selectedId }: { selectedId?: string }) {
  const { list, sync } = useStore()
  const [q, setQ] = useState('')
  const [fam, setFam] = useState('')
  const [mat, setMat] = useState('')
  const [seal, setSeal] = useState<Seal>('')
  const [low, setLow] = useState(false)
  const [sort, setSort] = useState<Sort>('colore')

  const all = useMemo(() => list.map((f) => ({ f, fam: family(f.colors) })), [list])
  const counts = new Map<string, number>()
  for (const x of all) counts.set(x.fam, (counts.get(x.fam) ?? 0) + 1)
  const lowCount = list.filter((f) => f.low).length
  const spools = list.flatMap((f) => f.spools)
  const mats = [...new Set(list.map((f) => f.type))]

  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = all.filter(({ f, fam: ff }) => {
    const p = presetOf(f.type)
    const hay = `${f.name} ${p.name} ${f.brand} ${ff}`.toLowerCase()
    return words.every((w) => hay.includes(w)) && (!fam || ff === fam) && (!mat || f.type === mat || p.group === mat)
      && (!low || f.low) && (!seal || f.spools.some((s) => s.sealed === (seal === 'nuove')))
  })
  const byName = (a: FilamentView, b: FilamentView) => a.name.localeCompare(b.name) || a.type.localeCompare(b.type)
  shown.sort((a, b) =>
    sort === 'meno' ? a.f.total - b.f.total || byName(a.f, b.f)
      : sort === 'più' ? b.f.total - a.f.total || byName(a.f, b.f)
        : sort === 'nome' ? byName(a.f, b.f)
          : order.get(a.fam)! - order.get(b.fam)! || b.f.total - a.f.total || byName(a.f, b.f))
  const sections: [string, typeof shown][] = sort === 'colore'
    ? FAMILIES.map(([n]) => [n, shown.filter((x) => x.fam === n)] as [string, typeof shown]).filter(([, x]) => x.length)
    : [['', shown]]
  const filtered = !!(q || fam || mat || seal || low)
  const reset = () => { setQ(''); setFam(''); setMat(''); setSeal(''); setLow(false) }

  return (
    <div className="list">
      <header className="top">
        <div className="top-row">
          <h1>Filamenti</h1>
          <a className={`round sync-${sync}`} href="#/impostazioni" aria-label={SYNC[sync]} title={SYNC[sync]}><Cloud state={sync} /></a>
          <a className="round" href="#/impostazioni" aria-label="Impostazioni"><Gear /></a>
          <a className="btn primary add-top" href="#/nuovo"><Plus /> Aggiungi</a>
        </div>
        {list.length > 0 && <p className="summary"><strong>{grams(spools.reduce((t, s) => t + s.left, 0))}</strong> in {spools.length} {spools.length === 1 ? 'bobina' : 'bobine'}, {spools.filter((s) => s.sealed).length} da aprire</p>}
      </header>

      {sync === 'off' && list.length > 0 && <a className="notice" href="#/impostazioni">I dati sono solo su questo dispositivo. <u>Collega GitHub</u></a>}

      {list.length === 0 ? (
        <div className="empty">
          <Vase type="pla-silk" colors={['#ff6a13']} size={150} />
          <h2>Inserisci la prima bobina</h2>
          <p>Scegli tipo e colore: il peso di una bobina nuova è già impostato.</p>
          <a className="btn primary" href="#/nuovo"><Plus /> Aggiungi filamento</a>
          {sync === 'off' && <a className="link" href="#/impostazioni">Ho già dei dati su GitHub</a>}
        </div>
      ) : <>
        <div className="filters">
          <label className="search"><Search /><input type="search" placeholder="Cerca colore, tipo, marca" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cerca" /></label>
          <div className="scroller swatches" role="group" aria-label="Filtra per colore">
            {FAMILIES.filter(([n]) => counts.has(n)).map(([n, h]) => (
              <button key={n} aria-pressed={fam === n} onClick={() => setFam(fam === n ? '' : n)}>
                <i className={h ? '' : 'multi'} style={h ? { background: h } : undefined} />{n}
              </button>
            ))}
          </div>
          <div className="scroller chips" role="group" aria-label="Altri filtri">
            <button className="chip" aria-pressed={low} onClick={() => setLow(!low)}><Cart /> Da ricomprare{lowCount > 0 && <b>{lowCount}</b>}</button>
            <button className="chip" aria-pressed={seal === 'nuove'} onClick={() => setSeal(seal === 'nuove' ? '' : 'nuove')}><SpoolIcon fill={1} sealed size={19} /> Nuove</button>
            <button className="chip" aria-pressed={seal === 'aperte'} onClick={() => setSeal(seal === 'aperte' ? '' : 'aperte')}><SpoolIcon fill={0.6} size={19} /> Aperte</button>
            <select className={mat ? 'chip on' : 'chip'} value={mat} onChange={(e) => setMat(e.target.value)} aria-label="Tipo di filamento">
              <option value="">Tutti i tipi</option>
              {GROUPS.filter((g) => mats.some((m) => presetOf(m).group === g)).map((g) => (
                <optgroup key={g} label={g}>
                  <option value={g}>Tutti i {g}</option>
                  {mats.filter((m) => presetOf(m).group === g).map((m) => <option key={m} value={m}>{presetOf(m).name}</option>)}
                </optgroup>
              ))}
            </select>
            <select className="chip" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Ordina">
              <option value="colore">Per colore</option>
              <option value="meno">Prima chi ne ha meno</option>
              <option value="più">Prima chi ne ha di più</option>
              <option value="nome">Per nome</option>
            </select>
          </div>
        </div>

        {sections.map(([title, items]) => items.length > 0 && (
          <section key={title} className="group">
            {title && <h2>{title} <span>{grams(items.reduce((t, x) => t + x.f.total, 0))}</span></h2>}
            <ul>{items.map(({ f }) => <Row key={f.id} f={f} selected={f.id === selectedId} />)}</ul>
          </section>
        ))}
        {shown.length === 0 && <div className="empty small"><p>{low && !lowCount ? 'Nessun filamento è sotto la scorta minima.' : 'Nessun filamento con questi filtri.'}</p></div>}
        {filtered && <button className="btn reset" onClick={reset}><Close /> Togli i filtri</button>}
        <a className="btn primary fab" href="#/nuovo"><Plus /> Aggiungi</a>
      </>}
    </div>
  )
}

function Row({ f, selected }: { f: FilamentView; selected: boolean }) {
  return (
    <li>
      <a className="row" href={`#/f/${f.id}`} aria-current={selected || undefined}>
        <Vase type={f.type} colors={f.colors} size={64} />
        <div className="row-main">
          <strong>{f.name}</strong>
          <span className="muted">{presetOf(f.type).name}{f.brand !== 'Bambu Lab' && `, ${f.brand}`}</span>
          <span className="mini-spools" role="img" aria-label={f.spools.map((s) => `${s.sealed ? 'nuova' : 'aperta'} ${s.left} grammi`).join(', ')}>
            {f.spools.slice(0, 7).map((s) => <SpoolIcon key={s.id} fill={s.left / s.capacity} color={f.colors[0]} sealed={s.sealed} size={22} />)}
            {f.spools.length > 7 && <small>+{f.spools.length - 7}</small>}
          </span>
        </div>
        <div className="row-end">
          <b>{grams(f.total)}</b>
          {f.low && <span className="low"><Cart size={15} /> {f.total === 0 ? 'Finito' : 'Scarseggia'}</span>}
        </div>
      </a>
    </li>
  )
}
