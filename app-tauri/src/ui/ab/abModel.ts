/**
 * Adboard design and how the game shows it. One video frame holds 4×2 panels; the boards repeat panels 1–6
 * (7 and 8 barely show up), 5.09 m each, behind both goals and along the far touchline.
 */
export const PW = 512
export const PH = 96
export const PANELS = 6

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
export interface AbDesign { v: 1; name: string; label: string; base: string; video: string | null; slides: AbSlide[]; conds: AbCond[] }

export const uid = (): string => Math.random().toString(36).slice(2, 9)
export const emptyPanel = (): AbPanel => ({ bg: '#101820', layers: [] })
export const emptySlide = (): AbSlide => ({ secs: 6, speed: 0, panels: Array.from({ length: PANELS }, emptyPanel) })
/** a picture that fills the panel */
export const fillLayer = (src: string): AbLayer => ({ id: uid(), kind: 'img', x: 0.5, y: 0.5, h: 1, src })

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

export function layerRect(ctx: CanvasRenderingContext2D, l: AbLayer, onload?: () => void): { x: number; y: number; w: number; h: number } | null {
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
  return { x: l.x * PW - w / 2, y: l.y * PH - h / 2, w, h }
}

export function drawPanel(ctx: CanvasRenderingContext2D, p: AbPanel, dx: number, onload?: () => void): void {
  ctx.save()
  ctx.translate(dx, 0)
  ctx.beginPath(); ctx.rect(0, 0, PW, PH); ctx.clip()
  ctx.fillStyle = p.bg; ctx.fillRect(0, 0, PW, PH)
  for (const l of p.layers) {
    const r = layerRect(ctx, l, onload)
    if (!r) continue
    if (l.kind === 'img') ctx.drawImage(image(l.src!)!, r.x, r.y, r.w, r.h)
    else {
      ctx.fillStyle = l.color || '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(l.text || '', l.x * PW, l.y * PH)
    }
  }
  ctx.restore()
}

export function renderStrip(s: AbSlide, onload?: () => void, into?: HTMLCanvasElement): HTMLCanvasElement {
  const c = into ?? document.createElement('canvas')
  c.width = PW * PANELS; c.height = PH
  const ctx = c.getContext('2d')!
  s.panels.forEach((p, i) => drawPanel(ctx, p, i * PW, onload))
  return c
}

/** every image of a slide decoded (before rendering it for the game) */
export async function ready(d: AbDesign): Promise<void> {
  await Promise.all(d.slides.flatMap((s) => s.panels.flatMap((p) => p.layers.filter((l) => l.src).map((l) => loadImage(l.src!)))))
}

/** Panels 1–6 cut out of a video frame (4 on top, 2 bottom left). */
export function sliceFrame(frame: CanvasImageSource, width: number, height: number, sy: number): string[] {
  const c = document.createElement('canvas')
  c.width = PW; c.height = PH
  const ctx = c.getContext('2d')!
  return Array.from({ length: PANELS }, (_, i) => {
    ctx.drawImage(frame, (i % 4) * (width / 4), sy + Math.floor(i / 4) * (height / 2), width / 4, height / 2, 0, 0, PW, PH)
    return c.toDataURL('image/png')
  })
}

// ---------------------------------------------------------------- top view of the stadium (metres, far side up)
export const VIEW = { x0: -64, z0: -45, w: 128, h: 80, depth: 2.6, len: 5.09 }
/** every board: centre, rotation and the panel it shows (positions read from the game's board models) */
export const BOARDS: { x: number; z: number; rot: number; slot: number }[] = [
  ...Array.from({ length: 22 }, (_, i) => ({ x: -53.4 + i * VIEW.len, z: -38, rot: 0, slot: (i + 1) % PANELS })),
  ...Array.from({ length: 12 }, (_, i) => ({ x: -58, z: -31 + i * VIEW.len, rot: -Math.PI / 2, slot: (11 - i) % PANELS })),
  ...Array.from({ length: 12 }, (_, i) => ({ x: 58, z: -31 + i * VIEW.len, rot: Math.PI / 2, slot: i % PANELS }))
]
