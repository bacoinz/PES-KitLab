/**
 * Adboard design and how the game shows it.
 *  - static / anim: the user's panels are packed into one video frame and every board of the stadium models is
 *    pointed at its panel (any board can show any panel);
 *  - video: the user's video is the whole frame and the models keep their own layout: "loop" (4×2 slots, six of
 *    them repeating round the pitch) or "sides" (a row for the far touchline and one for each goal line).
 */
export const PW = 512
export const PH = 96
/** seconds a picture takes to slide in (the core uses the same) */
export const TRANSITION = 0.5

export type Kind = 'static' | 'anim' | 'video'
export type Model = 'loop' | 'sides'
export type Trans = 'none' | 'left' | 'right' | 'up' | 'down'

export interface AbLayer {
  id: string
  kind: 'img' | 'text'
  /** centre, as fractions of the panel */
  x: number
  y: number
  /** height as a fraction of the panel's */
  h: number
  /** degrees */
  rot?: number
  src?: string
  text?: string
  color?: string
  font?: string
  /** the label of a new panel: goes away with the first picture */
  auto?: boolean
}
export interface AbShot { bg: string; layers: AbLayer[]; secs: number; trans: Trans }
export interface AbPanel { name: string; wide?: boolean; shots: AbShot[] }
export interface AbCond { compeid: number; hometeamid: number }
export interface AbDesign {
  v: 3; name: string; label: string
  /** pattern of the game or a pack it was opened from ('' for a new one) */
  base: string
  kind: Kind; model: Model; central: boolean
  panels: AbPanel[]
  /** which panel each board shows: far touchline 0–21, right goal 22–33, left goal 34–45 */
  boards: number[]
  video: string | null
  conds: AbCond[]
}

export const KINDS: Record<Kind, string> = { video: 'Vídeo', static: 'Estático', anim: 'Estático com animações' }
export const MODELS: [Model, string][] = [['loop', 'Igual no estádio todo, 6 painéis (Arsenal)'], ['sides', 'Lateral e balizas diferentes (Botafogo)']]

export const FAR = 22
export const GOAL = 12
/** the two boards in the middle of the far touchline */
export const CENTRE = [10, 11]
export const LEN = 5.09
/** pack patterns whose board models have each layout */
export const SOURCE: Record<Model, string> = { loop: 'ger_bayern', sides: 'bra_botafogo' }
export const sourceOf = (d: AbDesign): string => (d.kind === 'video' ? d.base || SOURCE[d.model] : SOURCE.loop)

const range = (a: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + i)

export interface Pos { x: number; z: number; rot: number }
/** board `i` seen from above, far side up */
export function position(i: number): Pos {
  if (i < FAR) return { x: -53.4 + i * LEN, z: -38, rot: 0 }
  const side = i < FAR + GOAL ? 1 : -1
  return { x: side * 58, z: -31 + ((i - FAR) % GOAL) * LEN, rot: side * (Math.PI / 2) }
}
export const ALL = range(0, FAR + GOAL * 2)

export const uid = (): string => Math.random().toString(36).slice(2, 9)
const COLORS = ['#c0392b', '#2471a3', '#1e8449', '#b9770e', '#7d3c98', '#117a65', '#a04000', '#283747']
export const emptyShot = (): AbShot => ({ bg: '#101820', layers: [], secs: 5, trans: 'left' })
/** a new panel shows its name on a colour, so the boards can be told apart */
export function newPanel(name: string, at: number, wide = false): AbPanel {
  return { name, wide, shots: [{ ...emptyShot(), bg: COLORS[at % COLORS.length], layers: [{ id: uid(), kind: 'text', x: 0.5, y: 0.5, h: 0.6, text: name.toUpperCase(), color: '#ffffff', font: 'Arial Black', auto: true }] }] }
}
/** a picture as tall as the panel */
export const fillLayer = (src: string): AbLayer => ({ id: uid(), kind: 'img', x: 0.5, y: 0.5, h: 1, src })

/**
 * `far` different panels on the far touchline and `goal` behind the goals, repeated over the boards; with `same`
 * the goals use the far side's panels. Panels that already exist (by name) keep their content.
 */
export function arrange(d: AbDesign, far: number, goal: number, same: boolean): void {
  const old = new Map(d.panels.map((p) => [p.name, p]))
  const panels: AbPanel[] = []
  const add = (name: string, wide = false): number => panels.push(old.get(name) ?? newPanel(name, panels.length, wide)) - 1
  const lat = range(1, far).map((n) => add(same ? `Painel ${n}` : `Lateral ${n}`))
  const end = same ? lat : range(1, goal).map((n) => add(`Fundo ${n}`))
  const mid = d.central ? add('Central', true) : -1
  d.boards = ALL.map((i) => {
    if (d.central && CENTRE.includes(i)) return mid
    if (i < FAR) return lat[(d.central && i > CENTRE[1] ? i - CENTRE.length : i) % lat.length]
    return end[((i - FAR) % GOAL) % end.length]
  })
  d.panels = panels
}

/** how many different panels each side has now (for the counters) */
export function counts(d: AbDesign): { far: number; goal: number; same: boolean } {
  const far = new Set(d.boards.filter((_, i) => i < FAR && !(d.central && CENTRE.includes(i))))
  const goal = new Set(d.boards.slice(FAR))
  return { far: far.size || 1, goal: goal.size || 1, same: [...goal].every((p) => far.has(p)) }
}

export function removePanel(d: AbDesign, at: number): void {
  if (d.panels.length < 2) return
  d.panels.splice(at, 1)
  const first = Math.max(0, d.panels.findIndex((p) => !p.wide))
  d.boards = d.boards.map((p) => (p === at ? first : p > at ? p - 1 : p))
}

export function setCentral(d: AbDesign, on: boolean): void {
  if (on === d.central) return
  d.central = on
  if (d.kind === 'video') return
  if (on) {
    const at = d.panels.push(newPanel('Central', d.panels.length, true)) - 1
    for (const i of CENTRE) d.boards[i] = at
  } else {
    const at = d.panels.findIndex((p) => p.wide)
    if (at >= 0) removePanel(d, at)
  }
}

export const slug = (s: string): string => 'kc_' + (s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^kc_/, '') || 'novo').slice(0, 17)

export function blank(label: string, kind: Kind, model: Model = 'loop', base = ''): AbDesign {
  return { v: 3, name: slug(label), label, base, kind, model, central: false, panels: [], boards: ALL.map(() => 0), video: null, conds: [] }
}

/** designs saved by earlier versions (a list of pictures with the six panels each) */
export function upgrade(o: any): AbDesign {
  if (o.v === 3) return o as AbDesign
  const kind: Kind = o.video ? 'video' : (o.slides?.length ?? 0) > 1 ? 'anim' : 'static'
  const d = blank(o.label ?? o.name, kind)
  d.name = o.name; d.conds = o.conds ?? []; d.video = o.video ?? null; d.central = o.layout === 'centre'
  if (kind !== 'video') {
    arrange(d, 6, 6, true)
    d.panels.forEach((p, i) => {
      const shots = (o.slides ?? []).filter((s: any) => s.panels[i]).map((s: any): AbShot => ({ bg: s.panels[i].bg, layers: s.panels[i].layers, secs: s.secs, trans: 'none' }))
      if (shots.length) p.shots = shots
    })
  }
  return d
}

// ---------------------------------------------------------------- the video frame
export interface Rect { x: number; y: number; w: number; h: number }
/** where each panel goes in the frame of a static / animated adboard: 4 cells of 384×72 a row, the central takes 2 */
export function atlas(d: AbDesign): { frame: [number, number]; cells: Rect[] } {
  const cells: Rect[] = []
  let at = 0
  // the central first, so its two cells never straddle two rows
  for (const i of d.panels.map((_, i) => i).sort((a, b) => Number(!!d.panels[b].wide) - Number(!!d.panels[a].wide))) {
    const span = d.panels[i].wide ? 2 : 1
    cells[i] = { x: (at % 4) * 384, y: Math.floor(at / 4) * 72, w: 384 * span, h: 72 }
    at += span
  }
  // an even number of rows keeps the height a multiple of 16
  return { frame: [1536, Math.ceil(at / 8) * 144], cells }
}

/** what one board shows: its piece of the frame as fractions, and the panel (-1 for a video) */
export interface Shown extends Pos { index: number; panel: number; uv: [number, number, number, number] }
export function shown(d: AbDesign): Shown[] {
  if (d.kind !== 'video') {
    const { frame: [W, H], cells } = atlas(d)
    return ALL.map((i) => {
      const panel = d.boards[i], c = cells[panel] ?? cells[0]
      const half = d.panels[panel]?.wide ? 0.5 : 1
      const x = c.x + (half < 1 && i === CENTRE[1] ? c.w / 2 : 0)
      // half a pixel in, so the neighbour never bleeds through
      return { ...position(i), index: i, panel, uv: [(x + 0.5) / W, (c.y + 0.5) / H, (c.w * half - 1) / W, (c.h - 1) / H] }
    })
  }
  const slot = (n: number): Shown['uv'] => [(n % 4) / 4, Math.floor(n / 4) / 2, 0.25, 0.5]
  return ALL.map((i) => {
    const goal = (i - FAR) % GOAL, right = i < FAR + GOAL
    let uv: Shown['uv']
    if (d.model === 'loop') uv = i < FAR ? (d.central && CENTRE.includes(i) ? slot(6 + i - CENTRE[0]) : slot((i + 1) % 6)) : slot(right ? goal % 6 : (11 - goal) % 6)
    else if (i < FAR) uv = [(i % 5) / 5, 0, 0.2, 0.5]
    else uv = right ? [(162 + goal * (1758 / 12)) / 1920, 0.5, 1758 / 12 / 1920, 0.25] : [((11 - goal) * (1748 / 12)) / 1920, 0.75, 1748 / 12 / 1920, 0.25]
    return { ...position(i), index: i, panel: -1, uv }
  })
}

// ---------------------------------------------------------------- drawing
const images = new Map<string, HTMLImageElement>()
/** cached image; `onload` runs once if it was not ready yet */
export function image(src: string, onload?: () => void): HTMLImageElement | null {
  let im = images.get(src)
  if (!im) { im = new Image(); im.src = src; images.set(src, im) }
  if (im.complete && im.naturalWidth) return im
  if (onload) im.addEventListener('load', onload, { once: true })
  return null
}

export const loadImage = (src: string): Promise<HTMLImageElement> => new Promise((ok, fail) => {
  const ready = image(src)
  if (ready) return ok(ready)
  const im = images.get(src)!
  im.addEventListener('load', () => ok(im), { once: true })
  im.addEventListener('error', () => fail(new Error('imagem inválida')), { once: true })
})

/** unrotated box of a layer in a panel `pw` wide */
export function layerRect(ctx: CanvasRenderingContext2D, l: AbLayer, pw: number, onload?: () => void): Rect | null {
  const h = l.h * PH
  let w: number
  if (l.kind === 'img') {
    const im = l.src ? image(l.src, onload) : null
    if (!im) return null
    w = h * (im.naturalWidth / im.naturalHeight)
  } else {
    ctx.font = `bold ${h}px "${l.font || 'Arial'}", sans-serif`
    w = ctx.measureText(l.text || '').width
  }
  return { x: l.x * pw - w / 2, y: l.y * PH - h / 2, w, h }
}

export function drawShot(ctx: CanvasRenderingContext2D, s: AbShot, pw: number, onload?: () => void): void {
  ctx.save()
  ctx.beginPath(); ctx.rect(0, 0, pw, PH); ctx.clip()
  ctx.fillStyle = s.bg; ctx.fillRect(0, 0, pw, PH)
  for (const l of s.layers) {
    const r = layerRect(ctx, l, pw, onload)
    if (!r) continue
    ctx.save()
    ctx.translate(l.x * pw, l.y * PH); ctx.rotate(((l.rot ?? 0) * Math.PI) / 180)
    if (l.kind === 'img') ctx.drawImage(image(l.src!)!, -r.w / 2, -r.h / 2, r.w, r.h)
    else {
      ctx.fillStyle = l.color || '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(l.text || '', 0, 0)
    }
    ctx.restore()
  }
  ctx.restore()
}

/** a picture of a panel as a canvas of `w`×`h` */
export function shotCanvas(s: AbShot, wide: boolean | undefined, w: number, h: number, onload?: () => void): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d')!, pw = wide ? PW * 2 : PW
  ctx.scale(w / pw, h / PH)
  drawShot(ctx, s, pw, onload)
  return c
}

export const panelSecs = (p: AbPanel): number => p.shots.reduce((a, s) => a + s.secs, 0)
/** as long as the longest panel; the others start over */
export const duration = (d: AbDesign): number => Math.max(1, ...d.panels.map(panelSecs))

export const panelShots = (d: AbDesign, onload?: () => void): HTMLCanvasElement[][] => {
  const { cells } = atlas(d)
  return d.panels.map((p, i) => p.shots.map((s) => shotCanvas(s, p.wide, cells[i].w, cells[i].h, onload)))
}

/** the frame at time `t`, the same way the core builds the video */
export function renderAtlas(d: AbDesign, t: number, shots: HTMLCanvasElement[][], into: HTMLCanvasElement): void {
  const { frame: [W, H], cells } = atlas(d)
  if (into.width !== W || into.height !== H) { into.width = W; into.height = H }
  const ctx = into.getContext('2d')!
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H)
  d.panels.forEach((p, i) => {
    const c = cells[i]
    let left = t % panelSecs(p), k = 0
    while (k + 1 < p.shots.length && left >= p.shots[k].secs) { left -= p.shots[k].secs; k++ }
    const cur = p.shots[k]
    if (p.shots.length < 2 || cur.trans === 'none' || left >= TRANSITION || t < TRANSITION) { ctx.drawImage(shots[i][k], c.x, c.y); return }
    const off = 1 - left / TRANSITION
    // "left" = the new picture moves left, coming in from the right
    const [dx, dy] = cur.trans === 'left' ? [off, 0] : cur.trans === 'right' ? [-off, 0] : cur.trans === 'up' ? [0, off] : [0, -off]
    ctx.save()
    ctx.beginPath(); ctx.rect(c.x, c.y, c.w, c.h); ctx.clip()
    ctx.drawImage(shots[i][(k + p.shots.length - 1) % p.shots.length], c.x + (dx - Math.sign(dx)) * c.w, c.y + (dy - Math.sign(dy)) * c.h)
    ctx.drawImage(shots[i][k], c.x + dx * c.w, c.y + dy * c.h)
    ctx.restore()
  })
}

/** every image of a design decoded (before rendering it for the game) */
export async function ready(d: AbDesign): Promise<void> {
  await Promise.all(d.panels.flatMap((p) => p.shots.flatMap((s) => s.layers.filter((l) => l.src).map((l) => loadImage(l.src!)))))
}

// ---------------------------------------------------------------- video templates
export const videoFrame = (model: Model): [number, number] => (model === 'loop' ? [1536, 144] : [1920, 144])
/** a guide picture for a video editor, at the exact size of the video: each panel in its colour */
export function videoTemplate(model: Model): HTMLCanvasElement {
  const [W, H] = videoFrame(model)
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H)
  const box = (x: number, y: number, w: number, h: number, color: string, text: string): void => {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h)
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2)
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = `bold ${Math.round(h * 0.32)}px Arial`
    ctx.fillText(text, x + w / 2, y + h / 2)
  }
  if (model === 'loop') {
    for (let i = 0; i < 8; i++) box((i % 4) * 384, Math.floor(i / 4) * 72, 384, 72, i < 6 ? COLORS[i] : '#333333', i < 6 ? `PAINEL ${i + 1} · 384×72` : 'QUASE NÃO APARECE')
  } else {
    for (let i = 0; i < 5; i++) box(i * 384, 0, 384, 72, COLORS[i], `LATERAL ${i + 1} · 384×72`)
    for (let i = 0; i < 4; i++) box(162 + i * 439.5, 72, 439.5, 36, COLORS[(i + 5) % 8], `BALIZA DIREITA ${i + 1}`)
    for (let i = 0; i < 4; i++) box(i * 437, 108, 437, 36, COLORS[(i + 1) % 8], `BALIZA ESQUERDA ${i + 1}`)
  }
  return c
}

// ---------------------------------------------------------------- top view of the stadium (metres, far side up)
export const VIEW = { x0: -64, z0: -43, w: 128, h: 78, depth: 1.3 }
