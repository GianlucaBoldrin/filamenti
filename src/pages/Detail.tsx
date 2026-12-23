import { useState } from 'react'
import { grams, planUse, type FilamentView, type SpoolView } from '../model'
import { presetOf } from '../presets'
import { addSpools, label, remove, setLeft, setSealed, undoBatch, updateFilament, use, useStore } from '../store'
import { ConfirmButton, PageHead, Segmented, Stepper } from '../ui/bits'
import { Dial } from '../ui/Dial'
import { Cart, Plus, SpoolIcon } from '../ui/icons'
import { Vase } from '../ui/Vase'

export function DetailPage({ f }: { f: FilamentView }) {
  const preset = presetOf(f.type)
  return (
    <div className="detail">
      <PageHead title={f.name} />
      <div className="hero">
        <Vase type={f.type} colors={f.colors} size={116} />
        <div>
          <p className="total">{grams(f.total)}</p>
          <p className="muted">{preset.name}, {f.brand}</p>
          {f.low && <p className="low"><Cart size={17} /> Sotto la scorta di {grams(f.min)}: da ricomprare</p>}
        </div>
      </div>
      {f.spools.length > 0 && <UsePanel f={f} />}
      <Spools f={f} />
      <section className="block">
        <h2>Scorta minima</h2>
        <div className="line">
          <p className="muted">{f.min ? 'Sotto questa quantità ti avviso che è da ricomprare.' : 'Nessun avviso per questo filamento.'}</p>
          <Stepper label="Scorta minima in grammi" unit="g" step={50} max={20000} value={f.min} onChange={(min) => updateFilament(f.id, { min }, `${label(f)}: scorta minima ${grams(min)}`)} />
        </div>
      </section>
      <History f={f} />
      <div className="end">
        <ConfirmButton confirm="Tocca ancora per eliminare tutto" onConfirm={() => { remove([f.id], `Eliminato ${label(f)}`); location.hash = '#/' }}>Elimina filamento</ConfirmButton>
      </div>
    </div>
  )
}

function UsePanel({ f }: { f: FilamentView }) {
  const [amount, setAmount] = useState(0)
  const [picked, setPicked] = useState('')
  const first = f.spools.find((s) => s.id === picked) ?? f.spools[0]
  const g = Math.min(amount, f.total)
  const plan = planUse(f.spools, first.id, g)
  const left = first.left - Math.min(g, first.left)
  return (
    <section className="block use">
      <h2>Togli i grammi usati</h2>
      <div className="use-grid">
        <Dial name="Grammi da togliere" value={g} onChange={setAmount} max={f.total} step={1} perTurn={100} fill={left / first.capacity} colors={f.colors}
          caption={<>Nella bobina {first.n} {left === 1 ? 'resta' : 'restano'} <b>{grams(left)}</b></>} />
        <div className="use-side">
          <div className="picks" role="radiogroup" aria-label="Da quale bobina">
            {f.spools.map((s) => (
              <button key={s.id} role="radio" aria-checked={s.id === first.id} onClick={() => setPicked(s.id)}>
                <SpoolIcon fill={s.left / s.capacity} color={f.colors[0]} sealed={s.sealed} size={30} />
                <span>Bobina {s.n}<small>{s.sealed ? 'nuova' : 'aperta'}, {grams(s.left)}</small></span>
              </button>
            ))}
          </div>
          {plan.length > 1 && <p className="hint">La bobina {first.n} non basta: prendo {plan.map((p) => `${grams(p.grams)} dalla ${p.spool.n}`).join(' e ')}.</p>}
          {plan.some((p) => p.spool.sealed) && <p className="hint">La bobina {plan.filter((p) => p.spool.sealed).map((p) => p.spool.n).join(' e ')} è nuova: la segno come aperta.</p>}
          <button className="btn primary wide" disabled={!g} onClick={() => { use(f, first.id, g); setAmount(0) }}>
            {!g ? 'Gira la bobina per scegliere' : plan.length > 1 ? `Togli ${grams(g)} da ${plan.length} bobine` : `Togli ${grams(g)} dalla bobina ${first.n}`}
          </button>
        </div>
      </div>
    </section>
  )
}

function Spools({ f }: { f: FilamentView }) {
  const [open, setOpen] = useState('')
  const [showFinished, setShowFinished] = useState(false)
  const weight = presetOf(f.type).weight
  return (
    <section className="block">
      <h2>Bobine</h2>
      {f.spools.length === 0 && <p className="muted">Nessuna bobina con filamento.</p>}
      <ul className="spools">
        {f.spools.map((s) => <SpoolRow key={s.id} f={f} s={s} open={open === s.id} toggle={() => setOpen(open === s.id ? '' : s.id)} />)}
        {showFinished && f.finished.map((s) => <SpoolRow key={s.id} f={f} s={s} open={open === s.id} toggle={() => setOpen(open === s.id ? '' : s.id)} />)}
      </ul>
      {f.finished.length > 0 && <button className="link" onClick={() => setShowFinished(!showFinished)}>{showFinished ? 'Nascondi le finite' : `Mostra le finite (${f.finished.length})`}</button>}
      <div className="actions">
        <button className="btn" onClick={() => addSpools({ id: f.id }, { capacity: weight, start: weight, sealed: true, count: 1 })}><Plus /> Nuova da {grams(weight)}</button>
        <a className="btn" href={`#/nuovo/${f.id}`}>Altra bobina…</a>
      </div>
    </section>
  )
}

function SpoolRow({ f, s, open, toggle }: { f: FilamentView; s: SpoolView; open: boolean; toggle: () => void }) {
  return (
    <li>
      <button className="spool" aria-expanded={open} onClick={toggle}>
        <SpoolIcon fill={s.left / s.capacity} color={f.colors[0]} sealed={s.sealed} size={38} />
        <span>Bobina {s.n}<small>{s.left === 0 ? 'finita' : s.sealed ? 'nuova, sigillata' : 'aperta'}</small></span>
        <b>{grams(s.left)}<small>di {grams(s.capacity)}</small></b>
      </button>
      {open && <SpoolEditor f={f} s={s} done={toggle} />}
    </li>
  )
}

function SpoolEditor({ f, s, done }: { f: FilamentView; s: SpoolView; done: () => void }) {
  const [value, setValue] = useState(s.left)
  const max = Math.max(s.capacity, s.left)
  return (
    <div className="spool-edit">
      <Segmented label="Stato della bobina" value={s.sealed ? 'nuova' : 'aperta'} onChange={(v) => setSealed(f, s.id, v === 'nuova')} options={[['nuova', 'Nuova, sigillata'], ['aperta', 'Aperta']]} />
      <Dial name={`Grammi nella bobina ${s.n}`} value={value} onChange={setValue} max={max} step={5} perTurn={250} fill={value / s.capacity} colors={f.colors} caption="Gira per correggere quanto ne resta" />
      <div className="actions">
        <button className="btn primary" disabled={value === s.left} onClick={() => { setLeft(f, s.id, value); done() }}>Salva {grams(value)}</button>
        <ConfirmButton confirm="Tocca ancora per eliminare" onConfirm={() => remove([s.id], `${label(f)}: eliminata bobina ${s.n}`)}>Elimina bobina</ConfirmButton>
      </div>
    </div>
  )
}

const when = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function History({ f }: { f: FilamentView }) {
  const { doc } = useStore()
  const [n, setN] = useState(5)
  const num = new Map([...f.spools, ...f.finished].map((s) => [s.id, s.n]))
  const batches = new Map<string, typeof doc.moves>()
  for (const m of doc.moves) if (num.has(m.spoolId)) batches.set(m.batch, [...(batches.get(m.batch) ?? []), m])
  const items = [...batches].sort(([, a], [, b]) => (a[0].at < b[0].at ? 1 : -1))
  if (!items.length) return null
  return (
    <section className="block">
      <h2>Movimenti</h2>
      <ul className="history">
        {items.slice(0, n).map(([batch, ms]) => (
          <li key={batch}>
            <span>{ms.map((m) => `${m.delta > 0 ? '+' : '−'}${grams(Math.abs(m.delta))} bobina ${num.get(m.spoolId)}`).join(', ')}{ms[0].kind === 'set' && ' (correzione)'}<small>{when.format(new Date(ms[0].at))}</small></span>
            <button className="link" onClick={() => undoBatch(batch)}>Annulla</button>
          </li>
        ))}
      </ul>
      {items.length > n && <button className="link" onClick={() => setN(n + 20)}>Mostra altri</button>}
    </section>
  )
}
