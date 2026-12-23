import type { ReactNode } from 'react'

const Icon = ({ children, size = 22 }: { children: ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
export const Plus = () => <Icon><path d="M12 5v14M5 12h14" /></Icon>
export const Minus = () => <Icon><path d="M5 12h14" /></Icon>
export const Back = () => <Icon><path d="M15 5l-7 7 7 7" /></Icon>
export const Search = () => <Icon size={20}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></Icon>
export const Cart = ({ size = 18 }: { size?: number }) => <Icon size={size}><path d="M3 4h2.5l2 11h10l2-8H6.2" /><circle cx="9" cy="19" r="1.3" /><circle cx="16" cy="19" r="1.3" /></Icon>
export const Sliders = () => <Icon><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.6" /><circle cx="8" cy="17" r="2.6" /></Icon>
export const Reel = () => <Icon><circle cx="12" cy="12" r="8.6" /><circle cx="12" cy="12" r="2.6" /><path d="M12 3.4v3.4M4.6 16.3l2.900-1.700M19.4 16.3l-2.900-1.700" /></Icon>
export const Palette = () => <Icon><circle cx="12" cy="7.6" r="4.4" /><circle cx="7.6" cy="15.4" r="4.4" /><circle cx="16.4" cy="15.4" r="4.4" /></Icon>
export const Chart = () => <Icon><path d="M5 20v-7M12 20V4M19 20v-11" /></Icon>
export const Filter = () => <Icon size={20}><path d="M4 7h16M7 12h10M10 17h4" /></Icon>
export const Pencil = () => <Icon size={18}><path d="M4.500 19.500l.8-4L15.800 5a2.200 2.200 0 013.200 3.200L8.500 18.700z" /></Icon>
export const Chevron = () => <Icon size={18}><path d="M9 5l7 7-7 7" /></Icon>
export const Close = ({ size = 18 }: { size?: number }) => <Icon size={size}><path d="M6 6l12 12M18 6L6 18" /></Icon>
export const Cloud = ({ state }: { state: string }) => (
  <Icon><path d="M7 18a4 4 0 01-.4-8 5.5 5.5 0 0110.6-1A4.5 4.5 0 0117 18z" />
    {state === 'ok' && <path d="M9.3 13.3l2 2 3.6-3.8" />}
    {(state === 'off' || state === 'offline') && <path d="M4 4l16 16" />}
    {state === 'error' && <path d="M12 10.5v3M12 15.8v.1" />}
  </Icon>
)

/** Bobina vista di fronte. Nuova: con la stella. Aperta: con il capo del filo che esce. */
export function SpoolIcon({ fill, color = '#8e9089', sealed = false, size = 24 }: { fill: number; color?: string; sealed?: boolean; size?: number }) {
  const cx = 11, cy = 13, R = 9, hub = 3
  const wound = Math.sqrt(hub ** 2 + (7.8 ** 2 - hub ** 2) * Math.min(1, fill))
  const thread = `M${cx} ${cy - wound + 0.6}H23`
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="spool-icon">
      <circle cx={cx} cy={cy} r={R} fill="#dfe3e2" stroke="#3d4446" strokeWidth="1.3" />
      {fill > 0 && <circle cx={cx} cy={cy} r={wound} fill={color} stroke="#3d4446" strokeOpacity=".35" strokeWidth=".6" />}
      <circle cx={cx} cy={cy} r={hub} fill="#fff" stroke="#3d4446" strokeWidth="1.2" />
      {!sealed && fill > 0 && <><path d={thread} stroke="#3d4446" strokeWidth="2.8" strokeLinecap="round" /><path d={thread} stroke={color} strokeWidth="1.4" strokeLinecap="round" /></>}
      {sealed && <path d="M17.6.4c.8 4.200 1.800 5.200 6 6-4.200.8-5.200 1.800-6 6-.8-4.200-1.800-5.200-6-6 4.200-.8 5.200-1.800 6-6z" fill="#1b66d6" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />}
    </svg>
  )
}
