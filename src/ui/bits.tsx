import { useEffect, useState, type ReactNode } from 'react'
import { parseGrams, type Status } from '../model'
import { useStore } from '../store'
import { Back, Cloud, Minus, Plus } from './icons'

/** Testata di una sezione, con lo stato della sincronizzazione sempre a portata. */
export function TabHead({ title, children }: { title: string; children?: ReactNode }) {
  const { sync, syncError } = useStore()
  return <>
    <header className="tab-head">
      <div><h1>{title}</h1>{children && <p className="muted">{children}</p>}</div>
      <a className={`round sync-${sync}`} href="#/impostazioni" aria-label={SYNC[sync]} title={SYNC[sync]}><Cloud state={sync} /></a>
    </header>
    {sync === 'error' && <a className="notice" href="#/impostazioni">{syncError}</a>}
  </>
}
const SYNC: Record<string, string> = { off: 'Solo su questo dispositivo', syncing: 'Sincronizzo…', ok: 'Sincronizzato', offline: 'Senza rete', error: 'Errore di sincronizzazione' }

export const PageHead = ({ title, back }: { title: ReactNode; back: string }) => (
  <header className="page-head">
    <a className="round" href={back} aria-label="Indietro"><Back /></a>
    {title}
  </header>
)

const STATUS: Record<Status, string> = { disponibile: 'Disponibile', esaurimento: 'In esaurimento', finito: 'Finito' }
export const StatusDot = ({ status }: { status: Status }) => <span className={`status ${status}`}><i />{STATUS[status]}</span>

export const Level = ({ left, capacity }: { left: number; capacity: number }) => (
  <span className="level" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.max(left > 0 ? 3 : 0, (left / capacity) * 100))}%` }} /></span>
)

export function Switch({ on, onChange, children, hint }: { on: boolean; onChange: (on: boolean) => void; children: ReactNode; hint?: ReactNode }) {
  return (
    <button className="switch" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span>{children}{hint && <small>{hint}</small>}</span><i />
    </button>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, ReactNode][]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => <button key={v} role="radio" aria-checked={v === value} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  )
}

export function Stepper({ value, onChange, step, min = 0, max, unit, label }: { value: number; onChange: (v: number) => void; step: number; min?: number; max: number; unit?: string; label: string }) {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const go = (v: number) => onChange(Math.min(max, Math.max(min, v)))
  const done = () => { const v = parseGrams(text); if (!/\d/.test(text)) setText(String(value)); else { go(v); setText(String(Math.min(max, Math.max(min, v)))) } }
  return (
    <div className="stepper">
      <button className="round" aria-label={`${label}: diminuisci`} disabled={value <= min} onClick={() => go(value - step)}><Minus /></button>
      <label><input inputMode="numeric" aria-label={label} value={text} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, ''))} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />{unit && <span>{unit}</span>}</label>
      <button className="round" aria-label={`${label}: aumenta`} disabled={value >= max} onClick={() => go(value + step)}><Plus /></button>
    </div>
  )
}

/** Eliminazione in due tocchi, senza finestre. */
export function ConfirmButton({ children, confirm, onConfirm }: { children: ReactNode; confirm: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t) }, [armed])
  return <button className={armed ? 'btn danger armed' : 'btn danger'} onClick={() => (armed ? onConfirm() : setArmed(true))}>{armed ? confirm : children}</button>
}
