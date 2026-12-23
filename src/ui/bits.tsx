import { useEffect, useState, type ReactNode } from 'react'
import { Back, Minus, Plus } from './icons'

export const PageHead = ({ title, children }: { title: string; children?: ReactNode }) => (
  <header className="page-head">
    <a className="round back" href="#/" aria-label="Torna all’elenco"><Back /></a>
    <h1>{title}</h1>
    {children}
  </header>
)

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
  const done = () => { const v = parseInt(text, 10); if (Number.isNaN(v)) setText(String(value)); else { go(v); setText(String(Math.min(max, Math.max(min, v)))) } }
  return (
    <div className="stepper">
      <button className="round" aria-label={`${label}: diminuisci`} disabled={value <= min} onClick={() => go(value - step)}><Minus /></button>
      <label><input inputMode="numeric" aria-label={label} value={text} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value.replace(/\D/g, ''))} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />{unit && <span>{unit}</span>}</label>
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
