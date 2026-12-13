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
  /** pictures: 'mono' paints the whole silhouette in `color` */
  tint?: 'original' | 'mono'
  /** outline width, in pixels of a 96 px tall panel */
  outline?: number
  outlineColor?: string
  hidden?: boolean
  /** the label of a new panel: goes away with the first picture */
  auto?: boolean
}
export interface AbShot { bg: string; layers: AbLayer[] }
/** which list of the layers tab a panel belongs to */
export type Cat = 'mid' | 'far' | 'right' | 'left' | 'goal' | 'group' | 'solo'
export interface AbPanel { name: string; cat: Cat; shots: AbShot[] }
export interface AbCond { compeid: number; hometeamid: number }
/**
 * groups: each position shows one of a few groups; symmetric: the far touchline mirrors about the middle and the two
 * goals mirror each other; all: every position has its own panel.
 */
export type Mode = 'groups' | 'symmetric' | 'all'
export type Side = 'far' | 'right' | 'left'
export interface AbDesign {
  v: 4; name: string; label: string
  /** pattern of the game or a pack it was opened from ('' for a new one) */
  base: string
  kind: Kind; model: Model; central: boolean; mode: Mode
  panels: AbPanel[]
  /** the panel of each position of a side, left to right as seen from the pitch; they share the side's length */
  slots: Record<Side, number[]>
  /** panel of the central board (-1 without one) */
  mid: number
  video: string | null
  /** animated: seconds each picture stays and how the next one comes in, the same for the whole adboard */
  secs: number; trans: Trans
  /** a thin line between one panel and the next */
  separators: boolean
  /** video adboards, "loop" model: a video or picture of its own for the central board */
  centre: string | null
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
export const emptyShot = (): AbShot => ({ bg: '#101820', layers: [] })
/** a new panel shows its name on a colour, so the boards can be told apart */
export function newPanel(name: string, cat: Cat, at: number): AbPanel {
  return { name, cat, shots: [{ ...emptyShot(), bg: COLORS[at % COLORS.length], layers: [{ id: uid(), kind: 'text', x: 0.5, y: 0.5, h: 0.6, text: name.toUpperCase(), color: '#ffffff', font: 'Arial Black', auto: true }] }] }
}
/** a picture as tall as the panel */
export const fillLayer = (src: string): AbLayer => ({ id: uid(), kind: 'img', x: 0.5, y: 0.5, h: 1, src })

export const SIDES: Side[] = ['far', 'right', 'left']
export const SIDE_MAX: Record<Side, number> = { far: FAR * 2, right: GOAL * 2, left: GOAL * 2 }
const BASE: Record<Cat, string> = { mid: 'Central', far: 'Lateral', right: 'Direita', left: 'Esquerda', goal: 'Baliza', group: 'Grupo', solo: 'Painel' }
const freeName = (panels: AbPanel[], cat: Cat): string => {
  if (cat === 'mid') return BASE.mid
  let n = 1
  while (panels.some((p) => p.name === `${BASE[cat]} ${n}`)) n++
  return `${BASE[cat]} ${n}`
}
/** a copy under another name (a label nobody touched follows the name) */
const copyPanel = (p: AbPanel, name: string, cat: Cat): AbPanel => {
  const c = structuredClone(p)
  c.name = name; c.cat = cat
  for (const s of c.shots) for (const l of s.layers) if (l.auto) l.text = name.toUpperCase()
  return c
}
/** `half` mirrored to `n` positions */
const mirror = (half: number[], n: number): number[] => range(0, n).map((k) => half[Math.min(k, n - 1 - k)])

/** Changes how the positions share panels, keeping what each one shows as far as the new way allows. */
export function setMode(d: AbDesign, mode: Mode, groups?: number): void {
  const old = d.panels
  const cur = { far: d.slots.far.map((i) => old[i]), right: d.slots.right.map((i) => old[i]), left: d.slots.left.map((i) => old[i]) }
  const panels: AbPanel[] = []
  const add = (p: AbPanel, cat: Cat): number => panels.push(copyPanel(p, freeName(panels, cat), cat)) - 1
  const slots: AbDesign['slots'] = { far: [], right: [], left: [] }
  const mid = d.central ? add(old[d.mid] ?? newPanel('Central', 'mid', 7), 'mid') : -1
  if (mode === 'all') {
    for (const side of SIDES) slots[side] = cur[side].map((p) => add(p, side))
  } else if (mode === 'symmetric') {
    // with a central board both halves have the same number of positions
    const n = cur.far.length + (d.central ? cur.far.length % 2 : 0)
    slots.far = mirror(range(0, Math.ceil(n / 2)).map((k) => add(cur.far[k] ?? cur.far[0], 'far')), n)
    slots.right = cur.right.map((p) => add(p, 'goal'))
    slots.left = [...slots.right].reverse()
  } else {
    const distinct = [...new Set(SIDES.flatMap((side) => cur[side]))]
    const g = Math.max(1, groups ?? Math.min(12, distinct.length))
    const made = range(0, g).map((k) => add(distinct[k] ?? newPanel(`Grupo ${k + 1}`, 'group', k), 'group'))
    for (const side of SIDES) slots[side] = cur[side].map((p, k) => made[distinct.indexOf(p)] ?? made[k % g])
  }
  d.mode = mode; d.panels = panels; d.slots = slots; d.mid = mid
}

/** the panels and positions of a new static / animated adboard */
export function init(d: AbDesign, mode: Mode, far: number, goal: number, groups: number): void {
  const n: Record<Side, number> = { far, right: goal, left: goal }
  d.panels = []; d.mid = -1; d.mode = 'all'
  for (const side of SIDES) d.slots[side] = range(0, Math.max(1, Math.min(SIDE_MAX[side], n[side]))).map(() => d.panels.push(newPanel(freeName(d.panels, side), side, d.panels.length)) - 1)
  if (mode !== 'all') setMode(d, mode, groups)
  else if (d.central) d.mid = d.panels.push(newPanel('Central', 'mid', 7)) - 1
}

function dropPanel(d: AbDesign, at: number): void {
  d.panels.splice(at, 1)
  for (const side of SIDES) d.slots[side] = d.slots[side].map((p) => (p > at ? p - 1 : p))
  if (d.mid > at) d.mid--
}
/** the positions of the far side that have their own panel when it is symmetric */
const half = (d: AbDesign): number[] => d.slots.far.slice(0, Math.ceil(d.slots.far.length / 2))

/** one more panel in a list: the others on that side get narrower */
export function addPanel(d: AbDesign, cat: Cat): number {
  const at = d.panels.push(newPanel(freeName(d.panels, cat), cat, d.panels.length)) - 1
  if (cat === 'group') return at
  if (d.mode === 'symmetric' && cat === 'far') {
    const h = half(d), odd = d.slots.far.length % 2
    if (d.slots.far.length + 2 > SIDE_MAX.far) { d.panels.pop(); return at - 1 }
    h.splice(h.length - odd, 0, at)
    d.slots.far = mirror(h, h.length * 2 - odd)
  } else if (cat === 'goal') {
    if (d.slots.right.length >= SIDE_MAX.right) { d.panels.pop(); return at - 1 }
    d.slots.right.push(at); d.slots.left = [...d.slots.right].reverse()
  } else if (cat === 'far' || cat === 'right' || cat === 'left') {
    if (d.slots[cat].length >= SIDE_MAX[cat]) { d.panels.pop(); return at - 1 }
    d.slots[cat].push(at)
  }
  return at
}

/** false when it is the last one of its side */
export function canRemove(d: AbDesign, at: number): boolean {
  const p = d.panels[at]
  if (!p || p.cat === 'mid' || p.cat === 'solo') return false
  return d.panels.filter((x) => x.cat === p.cat).length > 1
}
export function removePanel(d: AbDesign, at: number): void {
  if (!canRemove(d, at)) return
  const cat = d.panels[at].cat
  if (cat === 'group') {
    const rest = d.panels.map((_, i) => i).filter((i) => i !== at && d.panels[i].cat === 'group')
    for (const side of SIDES) d.slots[side] = d.slots[side].map((p, k) => (p === at ? rest[k % rest.length] : p))
  } else if (d.mode === 'symmetric' && cat === 'far') {
    const h = half(d), odd = d.slots.far.length % 2, i = h.indexOf(at)
    // taking the middle one leaves an even row
    const stillOdd = odd && i !== h.length - 1 ? 1 : 0
    h.splice(i, 1)
    d.slots.far = mirror(h, h.length * 2 - stillOdd)
  } else {
    for (const side of SIDES) d.slots[side] = d.slots[side].filter((p) => p !== at)
  }
  dropPanel(d, at)
}

/** number of positions on a side (groups): the new ones repeat the existing ones */
export function setCount(d: AbDesign, side: Side, n: number): void {
  const old = d.slots[side]
  d.slots[side] = range(0, Math.max(1, Math.min(SIDE_MAX[side], n))).map((k) => old[k] ?? old[k % old.length])
  prune(d)
}
/** a panel taken out of the groups lives only while a position shows it */
function prune(d: AbDesign): void {
  for (let i = d.panels.length - 1; i >= 0; i--) if (d.panels[i].cat === 'solo' && !uses(d, i)) dropPanel(d, i)
}
/** grouped: puts a position in the group, or takes it out (it gets a panel of its own) when it is already there */
export function toggleSlot(d: AbDesign, side: Side, k: number, group: number): void {
  d.slots[side][k] = d.slots[side][k] === group ? d.panels.push(newPanel(freeName(d.panels, 'solo'), 'solo', d.panels.length)) - 1 : group
  prune(d)
}
export function renamePanel(d: AbDesign, at: number, name: string): void {
  const p = d.panels[at]
  p.name = name
  for (const s of p.shots) for (const l of s.layers) if (l.auto) l.text = name.toUpperCase()
}
export function setGroups(d: AbDesign, g: number): void {
  const list = (): number[] => d.panels.map((_, i) => i).filter((i) => d.panels[i].cat === 'group')
  g = Math.max(1, Math.min(24, g))
  while (list().length < g) addPanel(d, 'group')
  while (list().length > g) removePanel(d, list()[list().length - 1])
}

export function setCentral(d: AbDesign, on: boolean): void {
  if (on === d.central) return
  d.central = on
  if (d.kind === 'video') return
  // 22 positions do not fit evenly on the 20 boards the central one leaves
  if (d.mode === 'groups' && d.slots.far.length === (on ? FAR : FAR - 2)) setCount(d, 'far', on ? FAR - 2 : FAR)
  if (on) {
    d.mid = d.panels.push(newPanel('Central', 'mid', 7)) - 1
    if (d.mode === 'symmetric' && d.slots.far.length % 2) d.slots.far = mirror(half(d), d.slots.far.length + 1)
  } else if (d.mid >= 0) {
    const at = d.mid
    d.mid = -1
    dropPanel(d, at)
  }
}

/** two panels change places: the pictures move, the names and positions stay */
export function swapPanels(d: AbDesign, a: number, b: number): void {
  const x = d.panels[a], y = d.panels[b]
  if (!x || !y || a === b || x.cat === 'mid' || y.cat === 'mid') return
  ;[x.shots, y.shots] = [y.shots, x.shots]
}

export const slug = (s: string): string => 'kc_' + (s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^kc_/, '') || 'novo').slice(0, 17)

export function blank(label: string, kind: Kind, model: Model = 'loop', base = ''): AbDesign {
  return { v: 4, name: slug(label), label, base, kind, model, central: false, mode: 'groups', panels: [], slots: { far: [], right: [], left: [] }, mid: -1, video: null, secs: 5, trans: 'left', separators: false, centre: null, conds: [] }
}

/** designs saved by earlier versions: v3 said which panel each of the 46 boards showed, older ones only had six */
export function upgrade(o: any): AbDesign {
  // earlier versions kept the duration and the transition on each picture
  const first = o.panels?.[0]?.shots?.[0]
  const timing = { secs: o.secs ?? first?.secs ?? 5, trans: o.trans ?? first?.trans ?? 'left' }
  if (o.v === 4) return { separators: false, centre: null, ...o, ...timing }
  const kind: Kind = o.kind ?? (o.video ? 'video' : (o.slides?.length ?? 0) > 1 ? 'anim' : 'static')
  const d = blank(o.label ?? o.name, kind, o.model ?? 'loop', o.v === 3 ? o.base : '')
  Object.assign(d, timing)
  d.name = o.name; d.conds = o.conds ?? []; d.video = o.video ?? null
  d.central = o.v === 3 ? !!o.central : o.layout === 'centre'
  if (kind === 'video') return d
  if (o.v === 3) {
    d.panels = o.panels.map((p: any, i: number): AbPanel => ({ name: p.wide ? 'Central' : `Grupo ${i + 1}`, cat: p.wide ? 'mid' : 'group', shots: p.shots }))
    const at = (k: number): number => o.boards[k]
    d.slots = { far: range(0, FAR).filter((i) => !(d.central && CENTRE.includes(i))).map(at), right: range(FAR, GOAL).map(at), left: range(FAR + GOAL, GOAL).reverse().map(at) }
    d.mid = d.central ? at(CENTRE[0]) : -1
  } else {
    init(d, 'groups', d.central ? FAR - 2 : FAR, GOAL, 6)
    d.panels.filter((p) => p.cat === 'group').forEach((p, i) => {
      const shots = (o.slides ?? []).filter((s: any) => s.panels[i]).map((s: any): AbShot => ({ bg: s.panels[i].bg, layers: s.panels[i].layers }))
      if (shots.length) p.shots = shots
    })
  }
  return d
}

// ---------------------------------------------------------------- panels on the boards, and the video frame
/** a stretch of contiguous boards (in reading order) and the positions that share it */
function segments(d: AbDesign): { boards: number[]; slots: number[] }[] {
  const far = d.slots.far
  const out: { boards: number[]; slots: number[] }[] = []
  if (d.central) {
    const cut = Math.ceil(far.length / 2)
    out.push({ boards: range(0, CENTRE[0]), slots: far.slice(0, cut) })
    out.push({ boards: CENTRE, slots: [d.mid] })
    out.push({ boards: range(CENTRE[1] + 1, FAR - 1 - CENTRE[1]), slots: far.length > cut ? far.slice(cut) : far })
  } else out.push({ boards: range(0, FAR), slots: far })
  out.push({ boards: range(FAR, GOAL), slots: d.slots.right })
  out.push({ boards: range(FAR + GOAL, GOAL).reverse(), slots: d.slots.left })
  return out
}

/** how many boards wide the panel is (its first place; 1 when it is nowhere) */
export function spanOf(d: AbDesign, panel: number): number {
  const s = segments(d).find((x) => x.slots.includes(panel))
  return s ? s.boards.length / s.slots.length : 1
}
/** how many positions show the panel */
export const uses = (d: AbDesign, panel: number): number =>
  d.mid === panel ? 1 : SIDES.reduce((a, side) => a + d.slots[side].filter((p) => p === panel).length, 0)

export interface Rect { x: number; y: number; w: number; h: number }
/** a panel drawn `span` boards wide (the same panel at two widths is two sources) */
export interface Source { panel: number; w: number; h: number }
/** `w` pixels of a source from `sx`, put at (x, y) of the frame */
export interface Copy { src: number; sx: number; x: number; y: number; w: number; h: number }
export interface Atlas {
  frame: [number, number]; sources: Source[]; copies: Copy[]
  /** for each board: its cell in the frame and the panels on it, the widest first */
  boards: { cell: Rect; panels: number[] }[]
}
/**
 * The frame of a static / animated adboard: one cell per different board content (boards that show the same thing
 * share it), each cell put together from the panels that cross that board.
 */
export function atlas(d: AbDesign): Atlas {
  type Piece = { src: number; panel: number; a: number; dx: number; len: number }
  const sources: { panel: number; span: number }[] = []
  const source = (panel: number, span: number): number => {
    const i = sources.findIndex((s) => s.panel === panel && Math.abs(s.span - span) < 1e-6)
    return i >= 0 ? i : sources.push({ panel, span }) - 1
  }
  const pieces: Piece[][] = ALL.map(() => [])
  for (const s of segments(d)) {
    const span = s.boards.length / s.slots.length
    s.boards.forEach((board, p) => {
      s.slots.forEach((panel, k) => {
        const a = Math.max(p, k * span), b = Math.min(p + 1, (k + 1) * span)
        if (b - a > 1e-6) pieces[board].push({ src: source(panel, span), panel, a: a - k * span, dx: a - p, len: b - a })
      })
    })
  }
  const keys = pieces.map((list) => list.map((x) => `${x.src}:${x.a.toFixed(4)}:${x.dx.toFixed(4)}:${x.len.toFixed(4)}`).join('|'))
  const unique = [...new Set(keys)]
  // smaller cells when there are many, so the video does not grow too tall
  const [cw, ch] = unique.length <= 16 ? [384, 72] : [256, 48]
  const cols = 1536 / cw
  const cells = unique.map((_, i): Rect => ({ x: (i % cols) * cw, y: Math.floor(i / cols) * ch, w: cw, h: ch }))
  const copies: Copy[] = []
  unique.forEach((key, i) => {
    for (const x of pieces[keys.indexOf(key)]) {
      const from = Math.round(x.a * cw), to = Math.round(x.dx * cw)
      const w = Math.min(Math.round((x.dx + x.len) * cw) - to, Math.round(sources[x.src].span * cw) - from)
      if (w > 0) copies.push({ src: x.src, sx: from, x: cells[i].x + to, y: cells[i].y, w, h: ch })
    }
  })
  // a multiple of 16 high
  const rows = Math.ceil(unique.length / cols), step = ch === 72 ? 2 : 1
  return {
    frame: [1536, Math.max(144, Math.ceil((Math.ceil(rows / step) * step * ch) / 16) * 16)],
    sources: sources.map((s) => ({ panel: s.panel, w: Math.round(s.span * cw), h: ch })),
    copies,
    boards: pieces.map((list, i) => ({ cell: cells[unique.indexOf(keys[i])], panels: [...list].sort((a, b) => b.len - a.len).map((x) => x.panel) }))
  }
}

/** a board on the pitch: its place, its length and what it shows (`uv` = piece of the video) */
export interface Shown extends Pos {
  /** 0 far touchline, 1 right goal line, 2 left goal line */
  side: number; len: number; panels: number[]; uv: [number, number, number, number]
  /** a fixed picture of the game's model */
  fixed?: boolean
  /** shows the central board's own video or picture: `uv` is a piece of that */
  centre?: boolean
}
const sideOf = (i: number): number => (i < FAR ? 0 : i < FAR + GOAL ? 1 : 2)
/** the boards of a side left to right as seen from the pitch */
export const reading = (boards: Shown[], side: number): Shown[] => { const list = boards.filter((b) => b.side === side); return side === 2 ? list.reverse() : list }

/** the Botafogo model as measured in its files: metres, and pixels of its 1920×144 video */
function botafogo(): Shown[] {
  const out: Shown[] = []
  const add = (side: number, x0: number, z0: number, x1: number, z1: number, u0: number, u1: number, row: number, fixed?: boolean): void => {
    out.push({ side, x: (x0 + x1) / 2, z: (z0 + z1) / 2, rot: Math.atan2(z1 - z0, x1 - x0), len: Math.hypot(x1 - x0, z1 - z0), panels: [], uv: [u0 / 1920, row / 144, (u1 - u0) / 1920, (row ? 36 : 72) / 144], fixed })
  }
  // far touchline: ten boards, the fixed central one (two halves), ten boards; five pictures in turn
  for (const from of [-56.01, 6.79]) {
    if (from > 0) { add(0, -6.71, -37.9, 0, -37.9, 0, 0, 0, true); add(0, 0, -37.9, 6.79, -37.9, 0, 0, 0, true) }
    const w = from < 0 ? 4.93 : 4.922
    for (let i = 0; i < 10; i++) add(0, from + i * w, -37.9, from + (i + 1) * w, -37.9, (i % 5) * 384, (i % 5) * 384 + 384, 0)
  }
  // behind each goal: the diagonal in the corner, a short board, then twelve
  const Z = -33.35, B = 5.09
  const right = [161, 345, 479, 622, 765, 908, 1052, 1194, 1338, 1480, 1624, 1767, 1920]
  add(1, 56.01, -37.9, 57.58, -35.89, 0, 94, 72)
  add(1, 57.58, -35.89, 57.58, Z, 94, 161, 72)
  for (let i = 0; i < 12; i++) add(1, 57.58, Z + i * B, 57.58, Z + (i + 1) * B, right[i], right[i + 1], 72)
  const left = [1748, 1575, 1431, 1287, 1145, 1001, 859, 715, 572, 430, 286, 153, 0]
  add(2, -57.58, -35.89, -56.01, -37.9, 1825, 1920, 108)
  add(2, -57.58, Z, -57.58, -35.89, 1748, 1825, 108)
  for (let i = 0; i < 12; i++) add(2, -57.58, Z + (i + 1) * B, -57.58, Z + i * B, left[i + 1], left[i], 108)
  return out
}

export function shown(d: AbDesign): Shown[] {
  const at = (i: number): Pos & { side: number; len: number } => ({ ...position(i), side: sideOf(i), len: LEN })
  if (d.kind !== 'video') {
    const { frame: [W, H], boards } = atlas(d)
    // half a pixel in, so the neighbour never bleeds through
    return ALL.map((i) => { const c = boards[i].cell; return { ...at(i), panels: boards[i].panels, uv: [(c.x + 0.5) / W, (c.y + 0.5) / H, (c.w - 1) / W, (c.h - 1) / H] } })
  }
  if (d.model === 'sides') return botafogo()
  const own = !d.base && d.central && !!d.centre
  const slot = (n: number): Shown['uv'] => [(n % 4) / 4, Math.floor(n / 4) / 2, 0.25, 0.5]
  return ALL.map((i) => {
    const goal = (i - FAR) % GOAL, mid = i < FAR && CENTRE.includes(i)
    if (own && mid) return { ...at(i), panels: [], centre: true, uv: [(i - CENTRE[0]) / 2, 0, 0.5, 1] }
    // a pack pattern with a central board has its own two pictures in the last slots
    const uv = i < FAR ? (d.base && d.central && mid ? slot(6 + i - CENTRE[0]) : slot((i + 1) % 6)) : slot(i < FAR + GOAL ? goal % 6 : (11 - goal) % 6)
    return { ...at(i), panels: [], uv }
  })
}

/** the frame of a video adboard with its own central video or picture, stacked under the main one */
export const CENTRE_FRAME: [number, number] = [1536, 216]
export const centreTargets = (boards: Shown[]): { x: number; z: number; uv: number[] }[] =>
  boards.map(({ x, z, uv: [u, v, w, h], centre }) => ({ x, z, uv: centre ? [u / 2, 2 / 3, w / 2, 1 / 3] : [u, (v * 2) / 3, w, (h * 2) / 3] }))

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

/** the picture or text of a layer on its own canvas, with its colour and outline; `pad` = the margin round it */
function stamp(l: AbLayer, r: Rect, onload?: () => void): { c: HTMLCanvasElement; pad: number } {
  const pad = Math.ceil(l.outline ?? 0) + 2
  const plain = document.createElement('canvas')
  plain.width = Math.ceil(r.w) + pad * 2; plain.height = Math.ceil(r.h) + pad * 2
  const g = plain.getContext('2d')!
  if (l.kind === 'img') g.drawImage(image(l.src!, onload)!, pad, pad, r.w, r.h)
  else {
    g.font = `bold ${r.h}px "${l.font || 'Arial'}", sans-serif`
    g.fillStyle = l.color || '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(l.text || '', plain.width / 2, plain.height / 2)
  }
  const paint = (color: string): HTMLCanvasElement => {
    const c = document.createElement('canvas')
    c.width = plain.width; c.height = plain.height
    const x = c.getContext('2d')!
    x.drawImage(plain, 0, 0)
    x.globalCompositeOperation = 'source-in'
    x.fillStyle = color; x.fillRect(0, 0, c.width, c.height)
    return c
  }
  const body = l.kind === 'img' && l.tint === 'mono' ? paint(l.color || '#ffffff') : plain
  if (!l.outline) return { c: body, pad }
  const out = document.createElement('canvas')
  out.width = plain.width; out.height = plain.height
  const o = out.getContext('2d')!
  // grown a little at a time: one jump of the whole width leaves a jagged edge
  let edge = paint(l.outlineColor || '#000000')
  for (let left = l.outline; left > 0; left -= 1.5) {
    const next = document.createElement('canvas')
    next.width = edge.width; next.height = edge.height
    const n = next.getContext('2d')!, r = Math.min(1.5, left)
    for (let k = 0; k < 8; k++) n.drawImage(edge, Math.cos((k / 8) * Math.PI * 2) * r, Math.sin((k / 8) * Math.PI * 2) * r)
    n.drawImage(edge, 0, 0)
    edge = next
  }
  o.drawImage(edge, 0, 0)
  o.drawImage(body, 0, 0)
  return { c: out, pad }
}

export function drawShot(ctx: CanvasRenderingContext2D, s: AbShot, pw: number, onload?: () => void): void {
  ctx.save()
  ctx.beginPath(); ctx.rect(0, 0, pw, PH); ctx.clip()
  ctx.fillStyle = s.bg; ctx.fillRect(0, 0, pw, PH)
  for (const l of s.layers) {
    const r = !l.hidden && layerRect(ctx, l, pw, onload)
    if (!r || r.w < 1) continue
    const { c, pad } = stamp(l, r, onload)
    ctx.save()
    ctx.translate(l.x * pw, l.y * PH); ctx.rotate(((l.rot ?? 0) * Math.PI) / 180)
    ctx.drawImage(c, -r.w / 2 - pad, -r.h / 2 - pad)
    ctx.restore()
  }
  ctx.restore()
}

/** a picture of a panel `span` boards wide, as a canvas of `w`×`h` */
export function shotCanvas(s: AbShot, span: number, w: number, h: number, onload?: () => void): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d')!, pw = PW * span
  ctx.scale(w / pw, h / PH)
  drawShot(ctx, s, pw, onload)
  return c
}

export const panelSecs = (d: AbDesign, p: AbPanel): number => p.shots.length * d.secs
/** as long as the longest panel; the others start over */
export const duration = (d: AbDesign): number => Math.max(1, ...d.panels.map((p) => panelSecs(d, p)))

/** every picture of every source of the frame */
export const sourceShots = (d: AbDesign, a: Atlas, onload?: () => void): HTMLCanvasElement[][] =>
  a.sources.map((s) => d.panels[s.panel].shots.map((x) => {
    const c = shotCanvas(x, s.w / (s.h * (16 / 3)), s.w, s.h, onload)
    // at the ends of the panel, so the lines follow the panels wherever they are
    if (d.separators) { const g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, 2, s.h); g.fillRect(s.w - 2, 0, 2, s.h) }
    return c
  }))

/** the frame at time `t`, the same way the core builds the video */
export function renderAtlas(d: AbDesign, a: Atlas, t: number, shots: HTMLCanvasElement[][], into: HTMLCanvasElement, work: HTMLCanvasElement[]): void {
  const [W, H] = a.frame
  if (into.width !== W || into.height !== H) { into.width = W; into.height = H }
  const out = into.getContext('2d')!
  out.fillStyle = '#000'; out.fillRect(0, 0, W, H)
  a.sources.forEach((s, i) => {
    const c = (work[i] ??= document.createElement('canvas'))
    if (c.width !== s.w || c.height !== s.h) { c.width = s.w; c.height = s.h }
    const ctx = c.getContext('2d')!
    const p = d.panels[s.panel]
    const now = Math.max(0, t) % panelSecs(d, p), k = Math.min(p.shots.length - 1, Math.floor(now / d.secs)), left = now - k * d.secs
    if (p.shots.length < 2 || d.trans === 'none' || left >= TRANSITION || t < TRANSITION) { ctx.drawImage(shots[i][k], 0, 0); return }
    const off = 1 - left / TRANSITION
    // "left" = the new picture moves left, coming in from the right
    const [dx, dy] = d.trans === 'left' ? [off, 0] : d.trans === 'right' ? [-off, 0] : d.trans === 'up' ? [0, off] : [0, -off]
    ctx.drawImage(shots[i][(k + p.shots.length - 1) % p.shots.length], (dx - Math.sign(dx)) * s.w, (dy - Math.sign(dy)) * s.h)
    ctx.drawImage(shots[i][k], dx * s.w, dy * s.h)
  })
  for (const x of a.copies) out.drawImage(work[x.src], x.sx, 0, x.w, x.h, x.x, x.y, x.w, x.h)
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
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = `bold ${Math.round(h * 0.32)}px Arial`
    ctx.fillText(text, x + w / 2, y + h / 2, w - 4)
  }
  if (model === 'loop') {
    for (let i = 0; i < 8; i++) box((i % 4) * 384, Math.floor(i / 4) * 72, 384, 72, i < 6 ? COLORS[i] : '#333333', i < 6 ? `PAINEL ${i + 1} · 384×72` : 'QUASE NÃO APARECE')
  } else {
    for (let i = 0; i < 5; i++) box(i * 384, 0, 384, 72, COLORS[i], `LATERAL ${i + 1} · 384×72`)
    // every board behind the goals, the two short ones by each corner included
    const boards = botafogo()
    for (const side of [1, 2]) reading(boards, side).forEach((b, i) => {
      const n = side === 1 ? i - 1 : i + 1
      const name = n >= 1 && n <= 12 ? `${side === 1 ? 'DIREITA' : 'ESQUERDA'} ${n}` : 'CANTO'
      box(Math.round(b.uv[0] * W), b.uv[1] * H, Math.round(b.uv[2] * W), 36, COLORS[(i + side * 3) % 8], name)
    })
  }
  return c
}

// ---------------------------------------------------------------- top view of the stadium (metres, far side up)
export const VIEW = { x0: -64, z0: -43, w: 128, h: 78, depth: 1.3 }
