// Genera le icone dell'app a partire dallo stesso vaso usato nell'interfaccia.
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'
import { renderVase } from '../src/vase.ts'

function png(size: number, px: Uint8ClampedArray) {
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) Buffer.from(px.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1)
  const chunk = (type: string, data: Buffer) => {
    const b = Buffer.alloc(data.length + 12)
    b.writeUInt32BE(data.length, 0); b.write(type, 4); data.copy(b, 8)
    b.writeUInt32BE(crc32(b.subarray(4, data.length + 8)), data.length + 8)
    return b
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

for (const [name, size] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]] as const) {
  const inner = Math.round(size * 0.74), off = Math.round((size - inner) / 2)
  const vase = renderVase(inner, 'silk', ['#ff6a13'])
  const px = new Uint8ClampedArray(size * size * 4)
  for (let i = 0; i < size * size; i++) px.set([0x1b, 0x1f, 0x21, 255], i * 4)
  for (let y = 0; y < inner; y++) for (let x = 0; x < inner; x++) {
    const s = (y * inner + x) * 4, d = ((y + off) * size + x + off) * 4, a = vase[s + 3] / 255
    for (let c = 0; c < 3; c++) px[d + c] = vase[s + c] * a + px[d + c] * (1 - a)
  }
  writeFileSync(new URL(`../public/${name}.png`, import.meta.url), png(size, px))
}
