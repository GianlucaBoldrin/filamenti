import type { ReactNode } from 'react'
import { FAMILIES, family, grams, stats } from '../model'
import { GROUPS, presetOf } from '../presets'
import { label, useStore } from '../store'
import { StatusDot, TabHead } from '../ui/bits'
import { Chevron, Plus } from '../ui/icons'
import { Vase } from '../ui/Vase'

const month = new Intl.DateTimeFormat('it-IT', { month: 'short' })
const monthLong = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' })

export function StatsPage() {
  const { doc, list } = useStore()
  if (!list.length) return <><TabHead title="Riepilogo" /><div className="empty"><h2>Niente da riepilogare</h2><p>Aggiungi una bobina: qui vedrai scorte, consumi e colori più usati.</p><a className="btn primary" href="#/nuovo"><Plus /> Aggiungi filamento</a></div></>
  const s = stats(doc, list)
  const spools = s.sealed + s.opened
  const families = FAMILIES.map(([n, hex]) => ({ n, hex, g: list.filter((f) => family(f.colors) === n).reduce((t, f) => t + f.total, 0) })).filter((x) => x.g > 0).sort((a, b) => b.g - a.g)
  const groups = GROUPS.map((n) => ({ n, g: list.filter((f) => presetOf(f.type).group === n).reduce((t, f) => t + f.total, 0) })).filter((x) => x.g > 0).sort((a, b) => b.g - a.g)
  const buy = list.filter((f) => f.low).sort((a, b) => a.total - b.total)
  const top = s.topUsed.slice(0, 6), peak = Math.max(...s.months.map((m) => m.grams))

  return (
    <>
      <TabHead title="Riepilogo" />
      <dl className="panel facts">
        <Fact name="Filamento in casa" value={grams(s.total)} />
        <Fact name="Bobine" value={spools} note={`${s.sealed} ${s.sealed === 1 ? 'nuova' : 'nuove'}, ${s.opened} ${s.opened === 1 ? 'aperta' : 'aperte'}`} />
        <Fact name="Filamenti disponibili" value={s.available} note={s.available < list.length ? `su ${list.length} inseriti` : undefined} />
        <Fact name="Colori diversi" value={families.length} />
        <Fact name="Usati in 30 giorni" value={grams(s.used30)} note={s.used > s.used30 ? `${grams(s.used)} in tutto` : undefined} />
        <Fact name="Bobine finite" value={s.finished} />
      </dl>
      <div className="stats-grid">
        {buy.length > 0 && <section className="panel">
          <h2>Da ricomprare</h2>
          <ul className="buy">{buy.map((f) => <li key={f.id}><a href={`#/f/${f.id}`}><Vase type={f.type} colors={f.colors} size={40} /><span><strong>{label(f)}</strong><StatusDot status={f.status} /></span><b>{grams(f.total)}</b><Chevron /></a></li>)}</ul>
        </section>}
        <section className="panel">
          <h2>Più utilizzati</h2>
          {top.length ? <ul className="bars">{top.map(({ f, grams: g }) => <Bar key={f.id} mark={<Vase type={f.type} colors={f.colors} size={28} />} name={label(f)} g={g} max={top[0].grams} />)}</ul>
            : <p className="muted">Compariranno quando toglierai i grammi delle prime stampe.</p>}
        </section>
        <section className="panel">
          <h2>Consumo per mese</h2>
          {peak > 0 ? <ul className="months">{s.months.map((m) => {
            const d = new Date(`${m.key}-15T12:00:00`)
            return <li key={m.key} title={`${monthLong.format(d)}: ${grams(m.grams)}`}><span>{m.grams > 0 ? grams(m.grams) : '0'}</span><i style={{ height: `${(m.grams / peak) * 116}px` }} /><small>{month.format(d)}</small></li>
          })}</ul> : <p className="muted">Nessun consumo negli ultimi sei mesi.</p>}
        </section>
        <section className="panel">
          <h2>Scorta per colore</h2>
          <ul className="bars">{families.map((x) => <Bar key={x.n} mark={<i className={x.hex ? 'dot' : 'dot multi'} style={x.hex ? { background: x.hex } : undefined} />} name={x.n} g={x.g} max={families[0].g} />)}</ul>
        </section>
        <section className="panel">
          <h2>Scorta per materiale</h2>
          <ul className="bars">{groups.map((x) => <Bar key={x.n} name={x.n} g={x.g} max={groups[0].g} />)}</ul>
        </section>
      </div>
    </>
  )
}

const Fact = ({ name, value, note }: { name: string; value: ReactNode; note?: string }) => <div><dt>{name}</dt><dd>{value}{note && <small>{note}</small>}</dd></div>

const Bar = ({ mark, name, g, max }: { mark?: ReactNode; name: string; g: number; max: number }) => (
  <li title={`${name}: ${grams(g)}`}>{mark}<div><span>{name}</span><b>{grams(g)}</b><i style={{ width: `${Math.max(1, (g / max) * 100)}%` }} /></div></li>
)
