/**
 * Guide lines of the 2D texture view: the current set (kept between sessions), the ruler switch, and how they are
 * painted. Presets, colour and the Shift snap angle live in the app settings (KitCreatorData/settings.json).
 * While a project is open the set is also in `project.guides`, so changes go into the undo history.
 * Guides are preview only: drawn over the 2D view and into the 3D preview, never into the kit texture.
 */
import { create } from 'zustand'
import { useApp } from '../state'
import { REGIONS, TORSO, rect, type Pt } from '../compositor/uv'
import { askPrompt } from './dialogs'
import { uid } from '../model/design'
import type { Guide, GuidePart } from '@shared/ipc'

export type { Guide, GuidePart }
export const GUIDE_PARTS: [GuidePart, string][] = [['shirt', 'Camisola'], ['shorts', 'Calções'], ['socks', 'Meias'], ['collar', 'Gola'], ['armband', 'Capitão']]
const PART_POLYS: Record<GuidePart, Pt[][]> = {
  // the torso stops where the collar strip starts
  shirt: [rect(TORSO.x0, 0, TORSO.x1, 1866), ...REGIONS.sleeves, ...REGIONS.longSleeves],
  shorts: REGIONS.shorts, socks: REGIONS.socks, collar: REGIONS.collar, armband: REGIONS.armband
}

/** The stretches of a guide (along its own axis, texture px) that lie on its parts. */
export function guideSegments(g: Guide): [number, number][] {
  if (!g.parts) return [[0, 2048]]
  const across = g.axis === 'h' ? 1 : 0, along = 1 - across
  const found: [number, number][] = []
  for (const poly of g.parts.flatMap((p) => PART_POLYS[p] ?? [])) {
    const cuts: number[] = []
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length]
      if ((a[across] <= g.pos) !== (b[across] <= g.pos)) cuts.push(a[along] + ((g.pos - a[across]) / (b[across] - a[across])) * (b[along] - a[along]))
    })
    cuts.sort((x, y) => x - y)
    for (let i = 0; i + 1 < cuts.length; i += 2) found.push([cuts[i], cuts[i + 1]])
  }
  const out: [number, number][] = []
  for (const [a, b] of found.sort((x, y) => x[0] - y[0])) {
    const last = out[out.length - 1]
    if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b); else out.push([a, b])
  }
  return out
}
export const GUIDE_COLOR = '#00e5ff'
export const SNAP_ANGLE = 45

const get = (k: string, d: string): string => { try { return localStorage.getItem(k) ?? d } catch { return d } }
const put = (k: string, v: string): void => { try { localStorage.setItem(k, v) } catch { /* no storage: lasts until the app closes */ } }
const readList = (): Guide[] => { try { const l = JSON.parse(get('kc.guides', '[]')); return Array.isArray(l) ? l : [] } catch { return [] } }

interface GuideState {
  list: Guide[]; show: boolean; show3d: boolean; ruler: boolean
  /** `record` false: part of the same undo step as the change before (a drag) */
  setList: (list: Guide[], record?: boolean) => void; setShow: (v: boolean) => void; setShow3d: (v: boolean) => void; setRuler: (v: boolean) => void
}

export const useGuides = create<GuideState>((set) => ({
  list: readList(), show: get('kc.guidesShow', '1') !== '0', show3d: get('kc.guides3d', '1') !== '0', ruler: get('kc.ruler', '0') === '1',
  setList: (list, record = true) => { if (useApp.getState().project) useApp.getState().setProject((p) => ({ ...p, guides: list }), record); else keep(list) },
  setShow3d: (show3d) => { put('kc.guides3d', show3d ? '1' : '0'); set({ show3d }) },
  setShow: (show) => { put('kc.guidesShow', show ? '1' : '0'); set({ show }) },
  setRuler: (ruler) => { put('kc.ruler', ruler ? '1' : '0'); set({ ruler }) }
}))

function keep(list: Guide[]): void {
  put('kc.guides', JSON.stringify(list))
  useGuides.setState({ list })
}

// project ↔ current set: a project just opened (no history yet) takes the current set; afterwards (edits, undo,
// redo) the current set follows the project
function follow(s: ReturnType<typeof useApp.getState>): void {
  const p = s.project
  if (!p) return
  const list = useGuides.getState().list
  if (p.guides === list) return
  if (p.guides && (s.past.length || s.future.length)) { keep(p.guides); return }
  const next = { ...p, guides: list }
  useApp.setState({ project: next, savedProject: s.savedProject === p ? next : s.savedProject })
}
useApp.subscribe(follow)
follow(useApp.getState())

export async function savePresets(guidePresets: NonNullable<ReturnType<typeof useApp.getState>['settings']>['guidePresets']): Promise<void> {
  useApp.setState({ settings: await window.kc.saveSettings({ guidePresets }) })
}

export async function saveCurrentAsPreset(): Promise<void> {
  const name = (await askPrompt('Nome do preset de guias:'))?.trim()
  if (!name) return
  const old = useApp.getState().settings?.guidePresets ?? []
  // the same name replaces the preset
  await savePresets([...old.filter((p) => p.name !== name), { name, guides: useGuides.getState().list }])
}

export const newGuide = (axis: Guide['axis'], pos: number, n: number): Guide => ({ id: uid(), axis, pos, label: String(n) })
export const guideTag = (g: Guide): string => g.label || String(g.pos)

/** Lines and tags in texture px, for the 3D preview (a guide on every part repeats its tag so each part of the kit shows one). */
export function paintGuidesOnTexture(g: OffscreenCanvasRenderingContext2D, list: Guide[], color: string): void {
  g.save()
  g.strokeStyle = color; g.lineWidth = 3
  g.font = 'bold 22px Arial'; g.textBaseline = 'middle'; g.textAlign = 'center'
  for (const l of list) {
    const h = l.axis === 'h', text = guideTag(l), w = g.measureText(text).width + 12
    const segs = guideSegments(l)
    for (const [a, b] of segs) { g.beginPath(); if (h) { g.moveTo(a, l.pos); g.lineTo(b, l.pos) } else { g.moveTo(l.pos, a); g.lineTo(l.pos, b) } g.stroke() }
    const spots = l.parts ? segs.map(([a, b]) => (a + b) / 2) : h ? [180, 780, 1860] : [400, 1060, 1500]
    for (const at of spots) {
      const x = h ? at : l.pos + w / 2 + 3, y = h ? l.pos - 16 : at
      g.save()
      g.translate(x, y)
      // the back of the shirt is stored upside down above the shoulder seam
      if (y < 960 && x > 704 && x < 1344) g.rotate(Math.PI)
      g.fillStyle = color; g.fillRect(-w / 2, -13, w, 26)
      g.fillStyle = '#000'; g.fillText(text, 0, 1)
      g.restore()
    }
  }
  g.restore()
}

// hook for the automated UI scenarios
;(window as unknown as { __kcGuides: object }).__kcGuides = { useGuides, guideSegments }
