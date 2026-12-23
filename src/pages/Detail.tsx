import { useState } from 'react'
import { alertsOn, grams, planUse, type FilamentView, type SpoolView } from '../model'
import { presetOf } from '../presets'
import { addSpools, autoTitle, label, refill, remove, rename, setLeft, setSealed, undoBatch, updateFilament, use, useStore } from '../store'
import { ConfirmButton, PageHead, Segmented, StatusDot, Stepper, Switch } from '../ui/bits'
import { Dial } from '../ui/Dial'
import { Minus, Pencil, Plus, SpoolIcon } from '../ui/icons'
import { Vase } from '../ui/Vase'

export function DetailPage({ f, spoolId, back }: { f: FilamentView; spoolId?: string; back: string }) {
  return (
    <div className="narrow">
      <PageHead back={back} title={<Title f={f} />} />
      <div className="hero">
        <Vase type={f.type} colors={f.colors} size={132} />
        <div>
          <p className="total">{grams(f.total)}</p>
          <StatusDot status={f.status} />
          <p className="muted">{presetOf(f.type).name}, {f.name}<br />{f.brand}</p>
        </div>
      </div>
      {f.spools.length + f.finished.length > 0 && <UsePanel f={f} initial={spoolId} />}
      <Spools f={f} />
      <Alert f={f} />
      <History f={f} />
      <div className="end">
        <ConfirmButton confirm="Tocca ancora: elimina bobine e consumi" onConfirm={() => { remove([f.id], `Eliminato ${label(f)}`); location.hash = back }}>Elimina filamento</ConfirmButton>
      </div>
    </div>
  )
}

function Title({ f }: { f: FilamentView }) {
  const [text, setText] = useState<string | null>(null)
  if (text === null) return <><h1>{label(f)}</h1><button className="round" aria-label="Rinomina" onClick={() => setText(label(f))}><Pencil /></button></>
  return (
    <form className="rename" onSubmit={(e) => { e.preventDefault(); rename(f, text); setText(null) }}>
      <input autoFocus aria-label="Nome del filamento" value={text} maxLength={60} placeholder={autoTitle(f)} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setText(null) }} />
      <button className="btn primary">Salva</button>
      {text !== autoTitle(f) && <button type="button" className="link" onClick={() => setText(autoTitle(f))}>Usa il nome automatico: {autoTitle(f)}</button>}
    </form>
  )
}

function Alert({ f }: { f: FilamentView }) {
  const all = alertsOn(useStore().doc)
  const set = (min: number) => updateFilament(f.id, { min }, `${label(f)}: scorta minima ${min ? grams(min) : 'senza avviso'}`)
  return (
    <section className="panel">
      <h2>Avviso di scorta</h2>
      <Switch on={f.min > 0} onChange={(on) => set(on ? 300 : 0)} hint="Vale per il totale di questo colore, non per la singola bobina">Avvisami quando scarseggia</Switch>
      {f.min > 0 && <div className="line"><span>Quando il totale scende sotto</span><Stepper label="Scorta minima in grammi" unit="g" step={50} min={50} max={20000} value={f.min} onChange={set} /></div>}
      {f.min > 0 && !all && <p className="hint">Ora non arriva: gli avvisi sono spenti per tutti in <a href="#/impostazioni"><u>Impostazioni</u></a>.</p>}
    </section>
  )
}

function UsePanel({ f, initial = '' }: { f: FilamentView; initial?: string }) {
  const [mode, setMode] = useState<'togli' | 'aggiungi'>(f.spools.length ? 'togli' : 'aggiungi')
  const [amount, setAmount] = useState(0)
  const [picked, setPicked] = useState(initial)
  const adding = mode === 'aggiungi' || !f.spools.length
  // Si può riempire anche una bobina finita, e per prima propongo una con spazio.
  const choices = adding ? [...f.spools, ...f.finished] : f.spools
  const spool = choices.find((s) => s.id === picked) ?? (adding ? choices.find((s) => s.left < s.capacity) : undefined) ?? choices[0]
  const max = adding ? Math.max(0, spool.capacity - spool.left) : f.total
  const g = Math.min(amount, max)
  const plan = adding ? [] : planUse(f.spools, spool.id, g)
  const left = adding ? spool.left + g : spool.left - Math.min(g, spool.left)
  const confirm = () => {
    if (adding) refill(f, spool.id, g)
    else use(f, spool.id, g)
    setAmount(0)
  }
  return (
    <section className="panel use">
      <h2 className="sr">Togli o aggiungi grammi</h2>
      <Segmented label="Azione" value={adding ? 'aggiungi' : 'togli'} onChange={(m) => { setMode(m); setAmount(0) }}
        options={[['togli', <><Minus /> Togli</>], ['aggiungi', <><Plus /> Aggiungi</>]]} />
      <div className="use-grid">
        <Dial name={adding ? 'Grammi da aggiungere' : 'Grammi da togliere'} value={g} onChange={setAmount} max={max} step={1} perTurn={100} fill={left / spool.capacity} colors={f.colors}
          caption={adding ? <>La bobina {spool.n} arriva a <b>{grams(left)}</b></> : <>Nella bobina {spool.n} {left === 1 ? 'resta' : 'restano'} <b>{grams(left)}</b></>} />
        <div className="use-side">
          <div className="picks" role="radiogroup" aria-label={adding ? 'A quale bobina' : 'Da quale bobina'}>
            {choices.map((s) => (
              <button key={s.id} role="radio" aria-checked={s.id === spool.id} onClick={() => setPicked(s.id)}>
                <SpoolIcon fill={s.left / s.capacity} color={f.colors[0]} sealed={s.sealed} size={30} />
                <span>Bobina {s.n}<small>{s.left === 0 ? 'finita' : `${s.sealed ? 'nuova' : 'aperta'}, ${grams(s.left)}`}</small></span>
              </button>
            ))}
          </div>
          {adding && max === 0 && <p className="hint">La bobina {spool.n} è già piena. Per una bobina in più usa “Nuova da {grams(presetOf(f.type).weight)}” qui sotto.</p>}
          {plan.length > 1 && <p className="hint">La bobina {spool.n} non basta: prendo {plan.map((p) => `${grams(p.grams)} dalla ${p.spool.n}`).join(' e ')}.</p>}
          {plan.some((p) => p.spool.sealed) && <p className="hint">La bobina {plan.filter((p) => p.spool.sealed).map((p) => p.spool.n).join(' e ')} è nuova: la segno come aperta.</p>}
          <button className="btn primary wide" disabled={!g} onClick={confirm}>
            {max === 0 ? 'Bobina già piena' : !g ? 'Gira la bobina per scegliere' : adding ? `Aggiungi ${grams(g)} alla bobina ${spool.n}`
              : plan.length > 1 ? `Togli ${grams(g)} da ${plan.length} bobine` : `Togli ${grams(g)} dalla bobina ${spool.n}`}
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
    <section className="panel">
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
      {s.left >= s.capacity && <Segmented label="Stato della bobina" value={s.sealed ? 'nuova' : 'aperta'} onChange={(v) => setSealed(f, s.id, v === 'nuova')} options={[['nuova', 'Nuova, sigillata'], ['aperta', 'Aperta']]} />}
      <Dial name={`Grammi nella bobina ${s.n}`} value={value} onChange={setValue} max={max} step={5} perTurn={250} fill={value / s.capacity} colors={f.colors} caption="Gira per correggere quanto ne resta" />
      <div className="actions">
        <button className="btn primary" disabled={value === s.left} onClick={() => { setLeft(f, s.id, value); done() }}>Salva {grams(value)}</button>
        <ConfirmButton confirm="Tocca ancora: elimina anche i consumi" onConfirm={() => remove([s.id], `${label(f)}: eliminata bobina ${s.n}`)}>Elimina bobina</ConfirmButton>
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
    <section className="panel">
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
