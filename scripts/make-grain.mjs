// Genera le due tessere della grana della carta (PNG a 4 colori, ripetibili senza giunture).
// Uso: node scripts/make-grain.mjs   — per cambiare l'intensità modificare i valori alfa.
import { mkdirSync, writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const SIZE = 256

// casuale ma riproducibile
let seed = 1412
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)

/** Rumore morbido periodico: griglia casuale interpolata */
function valueNoise(cell) {
  const n = SIZE / cell
  const g = Array.from({ length: n * n }, rand)
  const at = (x, y) => g[(y % n) * n + (x % n)]
  return (x, y) => {
    const x0 = Math.floor(x / cell)
    const y0 = Math.floor(y / cell)
    const fx = x / cell - x0
    const fy = y / cell - y0
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx
    return a + (b - a) * fy
  }
}

// grana fine + lieve irregolarità più larga, perché non sembri un disturbo video
const fine = valueNoise(2)
const soft = valueNoise(8)
const field = new Float64Array(SIZE * SIZE)
for (let y = 0; y < SIZE; y++)
  for (let x = 0; x < SIZE; x++) field[y * SIZE + x] = 0.6 * fine(x, y) + 0.08 * soft(x, y) + 0.32 * rand()

const sorted = Float64Array.from(field).sort()
const q = (p) => sorted[Math.floor(p * (sorted.length - 1))]
const [dark, mid, light] = [q(0.14), q(0.74), q(0.9)]
// indici: 0 trasparente, 1 chiaro, 2 chiaro tenue, 3 scuro
const index = (v) => (v > light ? 1 : v > mid ? 2 : v < dark ? 3 : 0)

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

function png(colors) {
  const head = Buffer.alloc(13)
  head.writeUInt32BE(SIZE, 0)
  head.writeUInt32BE(SIZE, 4)
  head[8] = 2 // bit per pixel
  head[9] = 3 // a palette
  const row = SIZE / 4 + 1
  const raw = Buffer.alloc(row * SIZE)
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) raw[y * row + 1 + (x >> 2)] |= index(field[y * SIZE + x]) << (6 - 2 * (x % 4))
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('PLTE', Buffer.from(colors.flatMap((c) => c.slice(0, 3)))),
    chunk('tRNS', Buffer.from(colors.map((c) => c[3]))),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const tiles = {
  // [r, g, b, alfa 0-255]
  dark: [[0, 0, 0, 0], [238, 229, 216, 7], [238, 229, 216, 3], [0, 0, 0, 30]],
  light: [[0, 0, 0, 0], [255, 255, 255, 70], [255, 255, 255, 30], [96, 72, 48, 12]],
}

mkdirSync('src/assets', { recursive: true })
for (const [name, colors] of Object.entries(tiles)) {
  const file = `src/assets/grain-${name}.png`
  const data = png(colors)
  writeFileSync(file, data)
  console.log(`${file}: ${data.length} byte`)
}
