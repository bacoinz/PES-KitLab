/**
 * Adboard design and how the game shows it. The board models of a pattern decide which piece of the video each
 * board shows; three layouts cover the packs (positions and pieces read from those models):
 *  - loop: the frame holds 4×2 panels, boards repeat panels 1–6 behind both goals and on the far touchline;
 *  - centre: the same, plus panels 7+8 as one wide fixed panel in the middle of the far touchline;
 *  - sides: the top half is a cycle of 5 panels for the far touchline, then one row for each goal line.
 */
export const PW = 512
export const PH = 96

export type LayoutId = 'loop' | 'centre' | 'sides'

export interface AbLayer {
  id: string
  kind: 'img' | 'text'
  /** centre, as fractions of the panel */
  x: number
  y: number
  /** height as a fraction of the panel's */
  h: number
  src?: string
  text?: string
  color?: string
  font?: string
}
export interface AbPanel { bg: string; layers: AbLayer[] }
export interface AbSlide { secs: number; /** panels per second, positive = moves left */ speed: number; panels: AbPanel[] }
export interface AbCond { compeid: number; hometeamid: number }
export interface AbDesign {
  v: 2; name: string; label: string; base: string; layout: LayoutId; baseLayout: LayoutId
  video: string | null; slides: AbSlide[]; conds: AbCond[]
}

/** source x, source width, x, y, width, height: a piece of a strip laid onto the video frame */
type Place = [number, number, number, number, number, number]
export interface Track { panels: number[]; places: Place[]; scroll: boolean }
/** a board seen from above: centre (metres), rotation, length and the stretch u0..u1 of the panel it shows */
export interface Board { x: number; z: number; rot: number; len: number; panel: number; u0: number; u1: number }
export interface Layout {
  id: LayoutId
  label: string
  /** pack pattern whose board models have this layout */
  source: string
  frame: [number, number]
  panels: { name: string; n: number; w: number }[]
  tracks: Track[]
  boards: Board[]
  /** the middle of the far touchline shows a picture of the models, not the video */
  fixedCentre?: boolean
}

const range = (a: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + i)
const named = (name: string, n: number, w = PW): Layout['panels'] => range(1, n).map((i) => ({ name, n: i, w }))
const LEN = 5.09
const farX = (i: number): number => -53.4 + i * LEN
const goalZ = (i: number): number => -31 + i * LEN
const board = (x: number, z: number, rot: number, panel: number, u0 = 0, u1 = 1, len = LEN): Board => ({ x, z, rot, len, panel, u0, u1 })

const LOOP_GOALS: Board[] = [
  ...range(0, 12).map((i) => board(-58, goalZ(i), -Math.PI / 2, (11 - i) % 6)),
  ...range(0, 12).map((i) => board(58, goalZ(i), Math.PI / 2, i % 6))
]
const LOOP_TRACK: Track = { panels: range(0, 6), scroll: true, places: [[0, 2048, 0, 0, 1536, 72], [2048, 1024, 0, 72, 768, 72]] }

const loop: Layout = {
  id: 'loop', label: '6 painéis que se repetem (Arsenal, Bayern)', source: 'ger_bayern', frame: [1536, 144],
  panels: named('Painel', 6),
  // panels 7 and 8 of the frame barely show with these models: they copy 1 and 2
  tracks: [{ ...LOOP_TRACK, places: [...LOOP_TRACK.places, [0, 1024, 768, 72, 768, 72]] }],
  boards: [...range(0, 22).map((i) => board(farX(i), -38, 0, (i + 1) % 6)), ...LOOP_GOALS]
}

const centre: Layout = {
  id: 'centre', label: '6 painéis e um central (Ligue 1)', source: 'fra_ligue1', frame: [1536, 144],
  panels: [...named('Painel', 6), { name: 'Central', n: 1, w: PW * 2 }],
  tracks: [LOOP_TRACK, { panels: [6], scroll: false, places: [[0, 1024, 768, 72, 768, 72]] }],
  boards: [
    ...range(0, 22).map((i) => (i === 10 ? board(farX(i), -38, 0, 6, 0, 0.5) : i === 11 ? board(farX(i), -38, 0, 6, 0.5, 1) : board(farX(i), -38, 0, (i + 1) % 6))),
    ...LOOP_GOALS
  ]
}

// sides: the far touchline is 5 boards of 5 m repeating each way from the middle; each goal row is 4 panels of 3 boards
const goalRow = (x: number, rot: number, first: number, order: (i: number) => number): Board[] =>
  range(0, 12).map((i) => { const j = order(i); return board(x, goalZ(i), rot, first + Math.floor(j / 3), (j % 3) / 3, (j % 3 + 1) / 3) })
const sides: Layout = {
  id: 'sides', label: 'Uma fila por cada lado (Botafogo)', source: 'bra_botafogo', frame: [1920, 144],
  panels: [...named('Lateral', 5), ...named('Baliza direita', 4, PW * 3), ...named('Baliza esquerda', 4, PW * 3)],
  tracks: [
    { panels: range(0, 5), scroll: true, places: [[0, 2560, 0, 0, 1920, 72]] },
    { panels: range(5, 4), scroll: true, places: [[0, 6144, 162, 72, 1758, 36]] },
    { panels: range(9, 4), scroll: true, places: [[0, 6144, 0, 108, 1748, 36]] }
  ],
  boards: [
    // left of the middle: cycles start at -31.2 m; right of it at 6.8 m
    ...range(0, 10).map((i) => board(-53.6 + i * 4.98, -38, 0, i % 5, 0, 1, 4.98)),
    ...range(0, 10).map((i) => board(9.25 + i * 4.93, -38, 0, i % 5, 0, 1, 4.93)),
    ...goalRow(58, Math.PI / 2, 5, (i) => i),
    ...goalRow(-58, -Math.PI / 2, 9, (i) => 11 - i)
  ],
  fixedCentre: true
}

export const LAYOUTS: Record<LayoutId, Layout> = { loop, centre, sides }

export const uid = (): string => Math.random().toString(36).slice(2, 9)
export const emptyPanel = (): AbPanel => ({ bg: '#101820', layers: [] })
export const emptySlide = (layout: LayoutId): AbSlide => ({ secs: 6, speed: 0, panels: LAYOUTS[layout].panels.map(emptyPanel) })
/** a picture that fills the panel */
export const fillLayer = (src: string): AbLayer => ({ id: uid(), kind: 'img', x: 0.5, y: 0.5, h: 1, src })

/** Another layout: each panel keeps what the one in the same place had. */
export function toLayout(d: AbDesign, layout: LayoutId): void {
  d.layout = layout
  d.slides.forEach((s) => { s.panels = LAYOUTS[layout].panels.map((_, i) => s.panels[i] ?? emptyPanel()) })
}

export const slug = (s: string): string => 'kc_' + (s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^kc_/, '') || 'novo').slice(0, 17)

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

/** `pw` = the panel's width */
export function layerRect(ctx: CanvasRenderingContext2D, l: AbLayer, pw: number, onload?: () => void): { x: number; y: number; w: number; h: number } | null {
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

export function drawPanel(ctx: CanvasRenderingContext2D, p: AbPanel, pw: number, dx: number, onload?: () => void): void {
  ctx.save()
  ctx.translate(dx, 0)
  ctx.beginPath(); ctx.rect(0, 0, pw, PH); ctx.clip()
  ctx.fillStyle = p.bg; ctx.fillRect(0, 0, pw, PH)
  for (const l of p.layers) {
    const r = layerRect(ctx, l, pw, onload)
    if (!r) continue
    if (l.kind === 'img') ctx.drawImage(image(l.src!)!, r.x, r.y, r.w, r.h)
    else {
      ctx.fillStyle = l.color || '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(l.text || '', l.x * pw, l.y * PH)
    }
  }
  ctx.restore()
}

/** the panels of one track side by side */
export function renderStrip(s: AbSlide, layout: Layout, track: Track, onload?: () => void): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = track.panels.reduce((a, i) => a + layout.panels[i].w, 0); c.height = PH
  const ctx = c.getContext('2d')!
  let x = 0
  for (const i of track.panels) { drawPanel(ctx, s.panels[i], layout.panels[i].w, x, onload); x += layout.panels[i].w }
  return c
}

/** every image of a design decoded (before rendering it for the game) */
export async function ready(d: AbDesign): Promise<void> {
  await Promise.all(d.slides.flatMap((s) => s.panels.flatMap((p) => p.layers.filter((l) => l.src).map((l) => loadImage(l.src!)))))
}

/**
 * The panels cut out of a frame of a video with this layout. The frame is `width`×`height`, at `sy` of `source`.
 */
export function sliceFrame(source: CanvasImageSource, width: number, height: number, sy: number, layout: Layout): string[] {
  const out: string[] = layout.panels.map(() => '')
  const c = document.createElement('canvas')
  const kx = width / layout.frame[0], ky = height / layout.frame[1]
  for (const t of layout.tracks) {
    const strip = document.createElement('canvas')
    strip.width = t.panels.reduce((a, i) => a + layout.panels[i].w, 0); strip.height = PH
    const sc = strip.getContext('2d')!
    // copies first, so the piece the panels really come from is the one that stays
    for (const [sx, sw, dx, dy, dw, dh] of [...t.places].reverse()) sc.drawImage(source, dx * kx, sy + dy * ky, dw * kx, dh * ky, sx, 0, sw, PH)
    let x = 0
    for (const i of t.panels) {
      const w = layout.panels[i].w
      c.width = w; c.height = PH
      c.getContext('2d')!.drawImage(strip, x, 0, w, PH, 0, 0, w, PH)
      out[i] = c.toDataURL('image/png')
      x += w
    }
  }
  return out
}

// ---------------------------------------------------------------- top view of the stadium (metres, far side up)
export const VIEW = { x0: -64, z0: -45, w: 128, h: 80, depth: 2.6 }
