/**
 * Number / name textures (_back 2048×256 digits 0-9, _leg 2048×256 digits, _name 2048×512 A-Z + '.').
 * The game reads each glyph from a fixed box, so new glyphs are always drawn into the boxes found in the
 * team's original texture (or a fixed grid when no original exists).
 */
import type { NumbersSpec } from '../model/design'
import { hexToRgb } from '../model/design'
import { canvas, ctx2d } from './images'

export interface Box { x0: number; y0: number; x1: number; y1: number }
export type NumberPart = 'back' | 'leg' | 'name' | 'chest'

const GLYPHS: Record<NumberPart, string[]> = {
  back: '0123456789'.split(''),
  leg: '0123456789'.split(''),
  chest: '0123456789'.split(''),
  name: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ.'.split('')
}

/** Column-projection segmentation of glyphs in a row band. */
function segmentRow(a: Uint8Array, w: number, y0: number, y1: number, n = 0): Box[] {
  const col = new Array<number>(w).fill(0)
  for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) if (a[y * w + x] > 40) col[x]++
  const boxAt = (xs: number, xe: number): Box => {
    let by0 = y1, by1 = y0
    for (let y = y0; y < y1; y++) for (let xx = xs; xx < xe; xx++) if (a[y * w + xx] > 40) { if (y < by0) by0 = y; if (y > by1) by1 = y }
    return { x0: xs, y0: by0, x1: xe, y1: by1 + 1 }
  }
  const boxes: Box[] = []
  let start = -1
  for (let x = 0; x <= w; x++) {
    const on = x < w && col[x] > 0
    if (on && start < 0) start = x
    if (!on && start >= 0) {
      if (x - start > 6) boxes.push(boxAt(start, x))
      start = -1
    }
  }
  // merge fragments closer than 6px (e.g. glyph parts)
  const merged: Box[] = []
  for (const b of boxes) {
    const m = merged[merged.length - 1]
    if (m && b.x0 - m.x1 < 6) { m.x1 = b.x1; m.y0 = Math.min(m.y0, b.y0); m.y1 = Math.max(m.y1, b.y1) }
    else merged.push({ ...b })
  }
  // Fit the count the atlas must have (glyphs that touch, or that split in pieces): a wrong count would drop the whole
  // atlas to the fixed grid, where every glyph fills its cell and the new font comes out huge / out of place.
  while (n > 0 && merged.length > n) {
    let k = 0
    for (let i = 1; i < merged.length - 1; i++) if (merged[i + 1].x0 - merged[i].x1 < merged[k + 1].x0 - merged[k].x1) k = i
    const [p, q] = [merged[k], merged[k + 1]]
    merged.splice(k, 2, { x0: p.x0, y0: Math.min(p.y0, q.y0), x1: q.x1, y1: Math.max(p.y1, q.y1) })
  }
  while (n > 0 && merged.length < n && merged.length > 0) {
    let k = 0
    merged.forEach((b, i) => { if (b.x1 - b.x0 > merged[k].x1 - merged[k].x0) k = i })
    const b = merged[k], bw = b.x1 - b.x0
    if (bw < 24) break
    let cut = b.x0 + Math.round(bw / 2) // thinnest column in the middle third
    for (let x = b.x0 + Math.round(bw / 3); x <= b.x0 + Math.round((bw * 2) / 3); x++) if (col[x] < col[cut]) cut = x
    merged.splice(k, 1, boxAt(b.x0, cut), boxAt(cut, b.x1))
  }
  return merged
}

/**
 * The glyph boxes of an atlas, in the pixels of a copy `width` px wide (2048 = what renderNumbers draws). Most of the
 * game's own atlases are half that size, so their boxes must not be used as they are on a 2048 canvas.
 */
export function findBoxes(part: NumberPart, img: { width: number; height: number; data: Uint8Array } | null, width = 2048): Box[] {
  const scaled = (boxes: Box[], k: number): Box[] => (k === 1 ? boxes : boxes.map((b) => ({ x0: Math.round(b.x0 * k), y0: Math.round(b.y0 * k), x1: Math.round(b.x1 * k), y1: Math.round(b.y1 * k) })))
  const n = GLYPHS[part].length
  if (img) {
    const { width: w, height: h, data } = img
    const a = new Uint8Array(w * h)
    for (let i = 0; i < w * h; i++) a[i] = data[i * 4 + 3]
    // name atlas: 14 letters on the first row, 13 on the second (as the fallback grid)
    const rows = part === 'name' ? [[0, h / 2, 14], [h / 2, h, n - 14]] : [[0, h, n]]
    const boxes = rows.flatMap(([y0, y1, k]) => segmentRow(a, w, y0, y1, k))
    if (boxes.length === n) return scaled(boxes, width / w)
  }
  // fallback grid
  const w = 2048, h = part === 'name' ? 512 : 256
  if (part === 'name') {
    return scaled(GLYPHS.name.map((_, i) => {
      const r = i < 14 ? 0 : 1, c = i % 14, cw = w / 14
      return { x0: c * cw + 8, y0: r * 256 + 16, x1: (c + 1) * cw - 8, y1: r * 256 + 240 }
    }), width / w)
  }
  const cw = w / 10
  return scaled(GLYPHS[part].map((_, i) => ({ x0: i * cw + 10, y0: 10, x1: (i + 1) * cw - 10, y1: h - 10 })), width / w)
}

/** Re-colour an existing number texture: main colour → fill, everything else (outline/shadow) → outline. */
export function recolorNumbers(img: { width: number; height: number; data: Uint8Array }, spec: NumbersSpec): OffscreenCanvas {
  const { width: w, height: h, data } = img
  const hist = new Map<number, number>()
  for (let i = 0; i < w * h; i++) if (data[i * 4 + 3] > 200) {
    const k = ((data[i * 4] >> 4) << 8) | ((data[i * 4 + 1] >> 4) << 4) | (data[i * 4 + 2] >> 4)
    hist.set(k, (hist.get(k) ?? 0) + 1)
  }
  const main = [...hist].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
  const mr = ((main >> 8) & 15) * 16 + 8, mg = ((main >> 4) & 15) * 16 + 8, mb = (main & 15) * 16 + 8
  const fill = hexToRgb(spec.fill), out = hexToRgb(spec.outline)
  const c = canvas(w, h), g = ctx2d(c)
  const id = g.createImageData(w, h), d = id.data
  for (let i = 0; i < w * h; i++) {
    const q = i * 4
    const dist = Math.abs(data[q] - mr) + Math.abs(data[q + 1] - mg) + Math.abs(data[q + 2] - mb)
    const t = Math.min(1, dist / 120)
    for (let k = 0; k < 3; k++) d[q + k] = fill[k] * (1 - t) + out[k] * t
    d[q + 3] = data[q + 3]
  }
  g.putImageData(id, 0, 0)
  return c
}

let mctx: OffscreenCanvasRenderingContext2D | null = null
const measureCtx = (): OffscreenCanvasRenderingContext2D => (mctx ??= ctx2d(canvas(8, 8)))

/** Draw a new font into the original glyph boxes. */
export function renderNumbers(part: NumberPart, boxes: Box[], spec: NumbersSpec): OffscreenCanvas {
  const w = 2048, h = part === 'name' ? 512 : 256
  const c = canvas(w, h), g = ctx2d(c)
  const chars = GLYPHS[part]
  boxes.forEach((b, i) => {
    const ch = chars[i]
    if (!ch) return
    const bw = b.x1 - b.x0, bh = b.y1 - b.y0
    const tg = measureCtx()
    tg.font = `400px "${spec.font}", "Arial Black", sans-serif`
    tg.textBaseline = 'alphabetic'
    const m = tg.measureText(ch)
    const gw = Math.max(1, Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight))
    const gh = Math.max(1, Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent))
    const pad = spec.outlineWidth * 4
    const glyph = canvas(gw + pad * 2, gh + pad * 2), gg = ctx2d(glyph)
    gg.font = tg.font
    gg.textBaseline = 'alphabetic'
    const ox = pad + m.actualBoundingBoxLeft, oy = pad + m.actualBoundingBoxAscent
    if (spec.outlineWidth > 0) {
      gg.lineJoin = 'round'
      gg.strokeStyle = spec.outline
      gg.lineWidth = spec.outlineWidth * 8
      gg.strokeText(ch, ox, oy)
    }
    gg.fillStyle = spec.fill
    gg.fillText(ch, ox, oy)
    // '.' keeps its own proportions, other glyphs fill the box (the game scales by box)
    if (ch === '.') {
      const s = Math.min(bw / glyph.width, bh / glyph.height)
      g.drawImage(glyph, b.x0 + (bw - glyph.width * s) / 2, b.y1 - glyph.height * s, glyph.width * s, glyph.height * s)
    } else g.drawImage(glyph, b.x0, b.y0, bw, bh)
  })
  return c
}

/**
 * Outline any glyph atlas: a dilated silhouette in `color` behind the glyphs (radius in px of the 2048 atlas).
 * The silhouette is blurred once and thresholded (one pass over the pixels) instead of being stamped hundreds of times
 * round a circle, which took seconds on a 2048 atlas and froze the 3D view while numbers / letters loaded.
 */
export function outlineAtlas(src: OffscreenCanvas, color: string, width: number): OffscreenCanvas {
  if (width <= 0) return src
  const r = Math.max(1, Math.round(width * 2.5))
  const w = src.width, h = src.height
  const bl = canvas(w, h), bg = ctx2d(bl)
  bg.filter = `blur(${Math.max(0.5, r / 2)}px)`
  bg.drawImage(src, 0, 0)
  const id = bg.getImageData(0, 0, w, h), d = id.data
  const [cr, cg, cb] = hexToRgb(color)
  // blur(σ = r/2): the alpha falls to ≈2 % at distance r from a solid edge
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]
    d[i] = cr; d[i + 1] = cg; d[i + 2] = cb
    d[i + 3] = a <= 3 ? 0 : Math.min(255, (a - 3) * 12)
  }
  const out = canvas(w, h), g = ctx2d(out)
  g.putImageData(id, 0, 0)
  g.drawImage(src, 0, 0)
  return out
}

export const SYSTEM_FONTS = [
  'Arial Black', 'Impact', 'Bahnschrift', 'Bahnschrift SemiBold Condensed', 'Segoe UI Black', 'Franklin Gothic Medium', 'Trebuchet MS',
  'Georgia', 'Rockwell', 'Rockwell Extra Bold', 'Copperplate Gothic Bold', 'Agency FB', 'Haettenschweiler', 'Verdana', 'Tahoma',
  'Consolas', 'Courier New', 'Times New Roman', 'Stencil', 'Showcard Gothic'
]

/** Register a TTF/OTF chosen by the user. Returns the family name. */
export async function registerFont(name: string, bytes: Uint8Array): Promise<string> {
  const ff = new FontFace(name, bytes)
  await ff.load()
  document.fonts.add(ff)
  return name
}
