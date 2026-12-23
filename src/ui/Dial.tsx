import { useId, useRef, type PointerEvent, type ReactNode } from 'react'
import { parseGrams } from '../model'
import { Minus, Plus } from './icons'

const C = 160, RIM = 154, FULL = 137, HUB = 74

interface Props {
  value: number
  onChange: (v: number) => void
  max: number
  step: number
  perTurn: number // grammi per ogni giro completo
  fill: number // 0…1, quanto filamento è avvolto
  colors: string[]
  name: string
  caption?: ReactNode
}

/** Una bobina da far girare col dito: in senso orario aumenta, antiorario diminuisce. */
export function Dial({ value, onChange, max, step, perTurn, fill, colors, name, caption }: Props) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ angle: number; raw: number } | null>(null)
  const clamp = (v: number) => Math.min(max, Math.max(0, v))
  const snap = (v: number) => (v >= max ? max : clamp(Math.round(v / step) * step))

  const polar = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2
    return { angle: Math.atan2(y, x), dist: Math.hypot(x, y) / (r.width / 2) }
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    const p = polar(e)
    if (p.dist < HUB / C || p.dist > 1.04) return
    e.currentTarget.setPointerCapture(e.pointerId)
    ;(document.activeElement as HTMLElement | null)?.blur()
    drag.current = { angle: p.angle, raw: value }
  }
  const move = (e: PointerEvent) => {
    if (!drag.current) return
    const { angle } = polar(e)
    let d = angle - drag.current.angle
    if (d > Math.PI) d -= 2 * Math.PI
    if (d < -Math.PI) d += 2 * Math.PI
    drag.current = { angle, raw: clamp(drag.current.raw + (d / (2 * Math.PI)) * perTurn) }
    onChange(snap(drag.current.raw))
  }
  const up = () => { drag.current = null }

  const wound = Math.sqrt(HUB ** 2 + (FULL ** 2 - HUB ** 2) * Math.min(1, Math.max(0, fill)))
  const rings = []
  for (let r = HUB + 3, i = 0; r < wound; r += 4.5, i++) rings.push(
    <g key={i}>
      {colors.length > 1 && <circle cx={C} cy={C} r={r} stroke={colors[Math.floor(i / 2) % colors.length]} strokeWidth="4.6" />}
      <circle cx={C} cy={C} r={r + 2.2} stroke="#000" strokeOpacity=".2" strokeWidth=".9" />
      <circle cx={C} cy={C} r={r + 0.4} stroke="#fff" strokeOpacity=".2" strokeWidth=".9" />
    </g>)

  return (
    <div className="dial-wrap">
      <div ref={box} className="dial" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <svg viewBox="0 0 320 320" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id} x1="40" y1="20" x2="270" y2="300" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fff" stopOpacity=".32" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".34" />
            </linearGradient>
          </defs>
          <circle cx={C} cy={C} r={RIM} fill="#b9bfbe" />
          {fill > 0 && <circle cx={C} cy={C} r={wound} fill={colors[0]} />}
          {rings}
          <circle cx={C} cy={C} r={wound} fill={`url(#${id})`} />
          <g style={{ transform: `rotate(${(value / perTurn) * 360}deg)`, transformOrigin: '160px 160px' }}>
            <circle cx={C} cy={C} r={(RIM + FULL + 1) / 2} stroke="#2a3032" strokeWidth={RIM - FULL - 1} />
            {Array.from({ length: 60 }, (_, i) => (
              <path key={i} d={`M160 ${C - RIM + 3.5}v${i % 12 ? 5 : 10}`} stroke={i % 12 ? '#79827f' : '#fff'} strokeWidth={i % 12 ? 1.4 : 2.6} strokeLinecap="round" transform={`rotate(${i * 6} 160 160)`} />
            ))}
            {Array.from({ length: 5 }, (_, i) => (
              <path key={i} d={`M${C - 7} ${C - HUB + 4}L${C - 5} ${C - FULL - 2}h10L${C + 7} ${C - HUB + 4}z`} fill="#2a3032" transform={`rotate(${i * 72} 160 160)`} />
            ))}
          </g>
          <circle cx={C} cy={C} r={HUB} fill="#fff" stroke="#2a3032" strokeWidth="6" />
        </svg>
        <div className="dial-hub" role="slider" tabIndex={0} aria-label={name} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-valuetext={`${value} grammi`}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return
            const d = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: step * 10, PageDown: -step * 10 }[e.key]
            if (d) { e.preventDefault(); onChange(clamp(value + d)) }
          }}>
          <label>
            <input type="text" inputMode="numeric" value={value} aria-label={`${name}, in grammi`}
              onFocus={(e) => e.target.select()}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
              onChange={(e) => onChange(clamp(parseGrams(e.target.value)))} />
            <span>grammi</span>
          </label>
        </div>
      </div>
      <div className="dial-foot">
        <button className="round" aria-label={`Meno ${step} grammi`} onClick={() => onChange(clamp(value - step))} disabled={value <= 0}><Minus /></button>
        <div className="dial-caption">{caption}</div>
        <button className="round" aria-label={`Più ${step} grammi`} onClick={() => onChange(clamp(value + step))} disabled={value >= max}><Plus /></button>
      </div>
    </div>
  )
}
