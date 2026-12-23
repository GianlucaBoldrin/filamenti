import { useRef, useState } from 'react'
import { grams } from '../model'
import { BRANDS, GROUPS, PRESETS, presetOf } from '../presets'
import { addSpools, autoTitle, label, useStore } from '../store'
import { PageHead, Segmented, Stepper, Switch } from '../ui/bits'
import { Dial } from '../ui/Dial'
import { Plus, SpoolIcon } from '../ui/icons'
import { Vase } from '../ui/Vase'

const LAST = 'filamenti:ultimo'
const last = (): { brand: string; type: string; min: number } => {
  const base = { brand: 'Bambu Lab', type: 'pla-basic', min: 300 }
  try { return { ...base, ...JSON.parse(localStorage.getItem(LAST) ?? '{}') } } catch { return base }
}
const SIZES = [250, 500, 750, 1000, 2000, 3000]

export function AddPage({ filamentId, back }: { filamentId?: string; back: string }) {
  const { list } = useStore()
  const fixed = list.find((f) => f.id === filamentId)
  const [memo] = useState(last)
  const [type, setType] = useState(fixed?.type ?? memo.type)
  const preset = presetOf(type)
  const [group, setGroup] = useState(preset.group)
  const [brand, setBrand] = useState(fixed?.brand ?? memo.brand)
  const [pick, setPick] = useState(-1) // indice nei colori del preset, -1 nessuno, -2 personalizzato
  const [own, setOwn] = useState({ name: '', colors: ['#2f9e4c'] })
  const [capacity, setCapacity] = useState(preset.weight)
  const [state, setState] = useState<'nuova' | 'aperta'>('nuova')
  const [left, setLeftGrams] = useState(preset.weight)
  const [count, setCount] = useState(1)
  const [min, setMin] = useState(memo.min)
  const [title, setTitle] = useState<string | null>(null) // null: segue la configurazione

  const chosen = fixed ? { name: fixed.name, colors: fixed.colors }
    : pick === -2 ? { name: own.name.trim(), colors: own.colors }
      : pick >= 0 ? { name: preset.colors[pick][0], colors: preset.colors[pick].slice(1) } : null
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
  const existing = fixed ?? (chosen && list.find((f) => f.type === type && same(f.brand, brand) && same(f.name, chosen.name)))
  const ready = !!chosen?.name && !!brand.trim() && left > 0
  const colors = chosen?.colors ?? ['#c9cecd']
  const auto = chosen?.name ? autoTitle({ type, name: chosen.name }) : ''

  const colorBlock = useRef<HTMLElement>(null)
  const chooseType = (id: string) => {
    const w = presetOf(id).weight
    setType(id); setPick(pick === -2 ? -2 : -1); setCapacity(w); setLeftGrams(state === 'nuova' ? w : Math.min(left, w))
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    setTimeout(() => colorBlock.current?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }), 160)
  }
  const resize = (w: number) => { setCapacity(w); setLeftGrams(state === 'nuova' ? w : Math.min(left, w)) }
  // Una bobina nuova è piena: se ne togli anche solo un po', vuol dire che è aperta.
  const chooseState = (s: typeof state) => { setState(s); if (s === 'nuova') setLeftGrams(capacity) }
  const chooseLeft = (g: number) => { setLeftGrams(g); if (g < capacity) setState('aperta') }
  const submit = () => {
    if (!chosen || !ready) return
    if (!fixed) localStorage.setItem(LAST, JSON.stringify({ brand: brand.trim(), type, min: existing ? memo.min : min }))
    const id = addSpools(existing ? { id: existing.id } : { brand: brand.trim(), type, name: chosen.name, colors: chosen.colors, min, ...(title?.trim() && title.trim() !== auto && { title: title.trim() }) },
      state === 'nuova' ? { capacity, start: capacity, sealed: true, count } : { capacity, start: left, sealed: false, count: 1 })
    location.replace(`#/f/${id}`)
  }

  return (
    <div className="narrow add">
      <PageHead back={back} title={<h1>{fixed ? 'Altra bobina' : 'Nuovo filamento'}</h1>} />
      {fixed ? (
        <div className="hero"><Vase type={type} colors={fixed.colors} size={88} /><div><h2>{label(fixed)}</h2><p className="muted">{grams(fixed.total)} in {fixed.spools.length === 1 ? '1 bobina' : `${fixed.spools.length} bobine`}</p></div></div>
      ) : <>
        <section className="panel">
          <h2>Tipo</h2>
          <div className="scroller">
            {GROUPS.map((g) => <button key={g} className="chip" aria-pressed={g === group} onClick={() => setGroup(g)}>{g}</button>)}
          </div>
          <div className="types" role="radiogroup" aria-label="Tipo di filamento">
            {PRESETS.filter((p) => p.group === group).map((p) => (
              <button key={p.id} role="radio" aria-checked={p.id === type} onClick={() => chooseType(p.id)}>
                <Vase type={p.id} colors={p.id === type && chosen ? chosen.colors : (p.colors[showcase[p.id] ?? 0].slice(1))} size={68} />
                <span>{p.name}</span>
              </button>
            ))}
          </div>
          <label className="field">Marca
            <input list="marche" value={brand} onChange={(e) => setBrand(e.target.value)} onFocus={(e) => e.target.select()} autoComplete="off" />
            <datalist id="marche">{BRANDS.map((b) => <option key={b} value={b} />)}</datalist>
          </label>
        </section>

        <section className="panel" ref={colorBlock}>
          <h2>Colore {chosen?.name && <span>{chosen.name}</span>}</h2>
          <div className="palette" role="radiogroup" aria-label={`Colori ${preset.name}`}>
            {preset.colors.map(([n, ...h], i) => (
              <button key={n} role="radio" aria-checked={pick === i} aria-label={n} title={n} onClick={() => setPick(i)}
                style={{ background: h.length > 1 ? `linear-gradient(135deg, ${h.join(', ')})` : h[0] }} />
            ))}
            <button role="radio" aria-checked={pick === -2} className="custom" onClick={() => setPick(-2)}><Plus /> Altro colore</button>
          </div>
          {pick === -2 && (
            <div className="own">
              <label className="field">Nome del colore
                <input value={own.name} placeholder="Es. Verde salvia" maxLength={40} onChange={(e) => setOwn({ ...own, name: e.target.value })} />
              </label>
              <div className="own-colors">
                {own.colors.map((h, i) => <input key={i} type="color" value={h} aria-label={`Colore ${i + 1}`} onChange={(e) => setOwn({ ...own, colors: own.colors.map((x, j) => (j === i ? e.target.value : x)) })} />)}
                {own.colors.length < 4 && <button className="btn" onClick={() => setOwn({ ...own, colors: [...own.colors, '#1f4fb0'] })}>Aggiungi sfumatura</button>}
                {own.colors.length > 1 && <button className="btn" onClick={() => setOwn({ ...own, colors: own.colors.slice(0, -1) })}>Togli</button>}
              </div>
            </div>
          )}
          {!existing && <label className="field">Nome
            <input value={title ?? auto} placeholder="Si compila con tipo e colore" maxLength={60} onChange={(e) => setTitle(e.target.value)} onBlur={() => { if (!title?.trim() || title.trim() === auto) setTitle(null) }} />
            {title !== null && auto && title !== auto && <button type="button" className="link" onClick={() => setTitle(null)}>Usa il nome automatico: {auto}</button>}
          </label>}
        </section>
      </>}

      <section className="panel">
        <h2>Bobina</h2>
        <Segmented label="Stato della bobina" value={state} onChange={chooseState} options={[
          ['nuova', <><SpoolIcon fill={1} color={colors[0]} sealed size={26} /> Nuova</>],
          ['aperta', <><SpoolIcon fill={0.6} color={colors[0]} size={26} /> Già aperta</>]]} />
        <div className="line">
          <span>Peso da piena</span>
          <select className="chip" value={capacity} onChange={(e) => resize(Number(e.target.value))} aria-label="Peso da piena">
            {[...new Set([...SIZES, capacity])].sort((a, b) => a - b).map((w) => <option key={w} value={w}>{grams(w)}</option>)}
          </select>
        </div>
        <Dial name="Grammi nella bobina" value={left} onChange={chooseLeft} max={capacity} step={5} perTurn={250} fill={left / capacity} colors={colors}
          caption={left === capacity ? 'Piena. Gira se ne hai di meno' : <>Ne resta il <b>{Math.round((left / capacity) * 100)}%</b></>} />
        {state === 'nuova' && <div className="line"><span>Quante uguali</span><Stepper label="Numero di bobine" value={count} onChange={setCount} step={1} min={1} max={50} /></div>}
      </section>

      {!existing && <section className="panel">
        <h2>Avviso di scorta</h2>
        <Switch on={min > 0} onChange={(on) => setMin(on ? 300 : 0)} hint="Vale per il totale di questo colore, non per la singola bobina">Avvisami quando scarseggia</Switch>
        {min > 0 && <div className="line"><span>Quando il totale scende sotto</span><Stepper label="Scorta minima in grammi" unit="g" value={min} onChange={setMin} step={50} min={50} max={20000} /></div>}
      </section>}

      <div className="submit">
        {existing && !fixed && <p className="hint">{label(existing)} c’è già: aggiungo la bobina alle altre.</p>}
        <button className="btn primary wide" disabled={!ready} onClick={submit}>
          {!chosen ? 'Scegli un colore' : !left ? 'Imposta i grammi' : !chosen.name ? 'Scrivi il nome del colore' : state === 'nuova' ? `Aggiungi ${count === 1 ? 'bobina' : `${count} bobine`} da ${grams(capacity)}` : `Aggiungi bobina con ${grams(left)}`}
        </button>
      </div>
    </div>
  )
}

// Il colore che racconta meglio ogni finitura nel selettore.
const showcase: Record<string, number> = {
  'pla-basic': 7, 'pla-matte': 13, 'pla-silk': 12, 'pla-silk-multi': 6, 'pla-gradient': 1, 'pla-sparkle': 2, 'pla-metal': 1, 'pla-glow': 2,
  'pla-wood': 3, 'pla-translucent': 0, 'pla-tough': 5, 'pla-pure': 2, 'pla-palette': 1, 'pla-cf': 3, 'petg-basic': 11, 'petg-matte': 4,
  'petg-translucent': 2, 'petg-cf': 4, abs: 3, 'abs-gf': 4, asa: 5, 'tpu-ams': 5, 'tpu-95a': 3, 'tpu-soft': 9, 'pa6-gf': 3,
}
