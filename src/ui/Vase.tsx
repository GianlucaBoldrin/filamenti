import { memo, useEffect, useRef } from 'react'
import { presetOf } from '../presets'
import { renderVase } from '../vase'

const cache = new Map<string, ImageData>()

export const Vase = memo(function Vase({ type, colors, size }: { type: string; colors: string[]; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const px = Math.min(320, Math.round(size * Math.min(3, Math.max(2, window.devicePixelRatio))))
  const key = `${presetOf(type).finish}|${colors.join()}|${px}`
  useEffect(() => {
    let img = cache.get(key)
    if (!img) cache.set(key, (img = new ImageData(renderVase(px, presetOf(type).finish, colors), px, px)))
    ref.current!.getContext('2d')!.putImageData(img, 0, 0)
    // `key` riassume tipo e colori
  }, [key]) // eslint-disable-line
  return <canvas ref={ref} width={px} height={px} style={{ width: size, height: size }} className="vase" aria-hidden="true" />
})
