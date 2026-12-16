/**
 * Corner flags. A flag is designed with the kit editor: it is the window FLAG_WINDOW of the shirt front, so every
 * layer works as on a shirt. That window becomes the cloth of the game's 1024² atlas; the strip below the cloth and
 * the column at its right are the pole and its cap.
 */
import { composeKit } from './compositor/compose'
import { defaultDesign, defaultLogos, migrateKit, NONE, uid, type Asset, type FlagLook, type FlagShape, type KitDesign } from './model/design'
import { FLAG_WINDOW, COMMON_CLOTH, shapePath, type Cloth } from './flagShape'
import { canvas, ctx2d } from './compositor/images'

export interface FlagMeta {
  /** folder of our flag */
  name: string
  title: string
  rules: { teams: number[]; comps: number[]; always: boolean }
  /** 'common', 'old', 'stNNN' */
  targets: string[]
  /** paint the cloth mirrored: both faces show the same texture and some pack flags favour the other one */
  mirror: boolean
  pole: string; cap: string // '' = as in the source
  /** where the pole and cap come from: a flag of the pack, or the game's (id '') */
  from: { source: string; id: string }
  saved?: boolean
}

export { FLAG_WINDOW, COMMON_CLOTH, type Cloth }
/** atlas areas: the pole (strip below the cloth) and its cap; the column right of the cloth is its sleeve */
const POLE: Cloth[] = [[228, 780, 1024, 1024]]
const CAP: Cloth[] = [[0, 780, 228, 1024]]

export function image(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('imagem inválida')); i.src = url })
}

const atlasCache = new Map<string, Promise<HTMLImageElement>>()
/** The source flag's atlas for a target; a target it does not have falls back to its common one, then the game's. */
export function sourceAtlas(from: FlagMeta['from'], target: string): Promise<HTMLImageElement> {
  const key = [from.source, from.id, target].join('|')
  let p = atlasCache.get(key)
  if (!p) {
    p = window.kc.cfAtlas(from.source, from.id, target)
      .catch(() => window.kc.cfAtlas(from.source, from.id, 'common'))
      .catch(() => window.kc.cfAtlas('pack', '', 'common'))
      .then(image)
    p.catch(() => atlasCache.delete(key))
    atlasCache.set(key, p)
  }
  return p
}
export const forgetAtlases = (): void => atlasCache.clear()

/** Repaints an area in one colour, keeping its light and shade. */
function tint(g: OffscreenCanvasRenderingContext2D, areas: Cloth[], hex: string): void {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  for (const [x0, y0, x1, y1] of areas) {
    const im = g.getImageData(x0, y0, x1 - x0, y1 - y0), d = im.data
    const lum = (i: number): number => d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114
    let sum = 0
    for (let i = 0; i < d.length; i += 4) sum += lum(i)
    const mean = Math.max(1, sum / (d.length / 4))
    for (let i = 0; i < d.length; i += 4) {
      const k = lum(i) / mean
      for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, rgb[c] * k)
    }
    g.putImageData(im, x0, y0)
  }
}

/** The atlas the game reads: the composed flag on the cloth and on the sleeve, cut to its shape, over the source's pole. */
export function buildAtlas(tex: CanvasImageSource & { width: number }, source: HTMLImageElement, cloth: Cloth, meta: Pick<FlagMeta, 'mirror' | 'pole' | 'cap'>, look: FlagLook): OffscreenCanvas {
  const out = canvas(1024, 1024), g = ctx2d(out)
  g.drawImage(source, 0, 0, 1024, 1024)
  tint(g, POLE, meta.pole)
  tint(g, CAP, meta.cap)
  const k = tex.width / 2048, W = FLAG_WINDOW, [x0, y0, x1, y1] = cloth
  const cl = canvas(1024, 780), c = ctx2d(cl)
  const paint = (a: number, b: number, to: number, d: number): void => {
    c.save()
    // a cut shape stays where it is in the atlas, so only a whole rectangle can be turned round
    if (meta.mirror && look.shape === 'rect') { c.translate(a + to, 0); c.scale(-1, 1) }
    c.drawImage(tex, W.x * k, W.y * k, W.w * k, W.h * k, a, b, to - a, d - b)
    c.restore()
  }
  paint(0, 0, x1, 780) // bleed around the cloth
  paint(x0, y0, x1, y1)
  // the sleeve round the pole: the flag carried on, or a plain colour
  if (look.sleeve) { c.fillStyle = look.sleeve; c.fillRect(x1, 0, 1024 - x1, 780) } else {
    // taken from inside the hem and stitching, row for row so that stripes stay in line
    const m = 62, sx = x1 - 90, w = 1024 - x1
    c.drawImage(cl, sx, y0 + m, 10, y1 - y0 - 2 * m, x1, y0 + m, w, y1 - y0 - 2 * m)
    c.drawImage(cl, sx, y0 + m, 10, 1, x1, 0, w, y0 + m)
    c.drawImage(cl, sx, y1 - m, 10, 1, x1, y1 - m, w, 780 - y1 + m)
  }
  if (look.shape !== 'rect') {
    c.globalCompositeOperation = 'destination-in'
    c.beginPath()
    shapePath(c, look.shape, x0, y0, x1 - x0, y1 - y0)
    c.rect(x1, 0, 1024 - x1, 780)
    c.fill()
  }
  g.clearRect(0, 0, 1024, 780)
  g.drawImage(cl, 0, 0)
  return out
}

/** The shape a pack flag already has, read from what its atlas leaves empty. */
export function shapeOf(atlas: HTMLImageElement, cloth: Cloth, longModel: boolean): FlagShape {
  const c = canvas(1024, 1024), g = ctx2d(c)
  g.drawImage(atlas, 0, 0, 1024, 1024)
  const [x0, y0, x1, y1] = cloth
  const empty = (fx: number, fy: number): boolean => g.getImageData(Math.round(x0 + fx * (x1 - x0)), Math.round(y0 + fy * (y1 - y0)), 1, 1).data[3] < 128
  if (!empty(0.08, 0.06)) return 'rect'
  return empty(0.1, 0.5) ? 'square' : longModel ? 'tri1' : 'tri2'
}

/** The colours the source's atlas gives the pole and its cap (what "original" means in the editor). */
export function poleColors(atlas: HTMLImageElement): [string, string] {
  const c = canvas(1024, 1024), g = ctx2d(c)
  g.drawImage(atlas, 0, 0, 1024, 1024)
  const at = (x: number, y: number): string => '#' + [...g.getImageData(x, y, 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('')
  return [at(500, 900), at(116, 896)]
}

/** A flag's cloth as a kit base image: in the window, the right way round. */
export function baseFromAtlas(atlas: HTMLImageElement, cloth: Cloth, mirror: boolean): string {
  const out = document.createElement('canvas')
  out.width = out.height = 2048
  const g = out.getContext('2d')!, W = FLAG_WINDOW, k = atlas.width / 1024
  const [x0, y0, x1, y1] = cloth
  if (mirror) { g.translate(2 * W.x + W.w, 0); g.scale(-1, 1) }
  g.drawImage(atlas, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, W.x, W.y, W.w, W.h)
  return out.toDataURL('image/png')
}

export const defaultLook = (): FlagLook => ({ shape: 'rect', crest: { on: false, size: 70, dx: 0, dy: 0, rotation: 0 }, sleeve: '', stitch: { on: false, color: '#ffffff', scale: 100, opacity: 100 }, fabric: null, folds: 40 })

/** The club's or competition's emblem as a picture of the design; null when the game has none. */
export async function emblemAsset(who: { team?: number; comp?: number }, name: string): Promise<Asset | null> {
  let url: string | null = null
  if (who.team != null) {
    const b = await window.kc.readEmblem(who.team)
    if (b) url = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(new Blob([b], { type: 'image/png' })) })
  } else if (who.comp != null) url = await window.kc.compPreview('logo', String(who.comp))
  if (!url) return null
  const im = await image(url)
  return { id: uid(), name, dataUrl: url, w: im.width, h: im.height }
}

/** A plain one-colour flag kit (no shirt extras), to add layers to. */
export function blankFlagKit(color = '#d65f1a'): KitDesign {
  const k = defaultDesign('p1'), L = defaultLogos()
  return migrateKit({
    ...k, colors: { ...k.colors, shirt: color, collar: color, shirt2: '#ffffff' }, fills: {}, fabric: null, hemStitch: null, cuffs: undefined,
    torso: { ...NONE }, sleevePattern: { ...NONE }, shortsPattern: { ...NONE }, socksPattern: { ...NONE },
    logos: { ...L, crest: { ...L.crest, enabled: false }, brand: { ...L.brand, enabled: false } }, layers: [], flag: defaultLook()
  })
}

export async function flagAtlases(kit: KitDesign, assets: Record<string, Asset>, meta: FlagMeta): Promise<Record<string, string>> {
  const tex = await composeKit(kit, assets)
  const out: Record<string, string> = {}
  for (const t of meta.targets) {
    const look = kit.flag ?? defaultLook()
    const atlas = buildAtlas(tex, await sourceAtlas(meta.from, t), await window.kc.cfCloth(t, look.shape), meta, look)
    const blob = await atlas.convertToBlob({ type: 'image/png' })
    out[t] = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(blob) })
  }
  return out
}
