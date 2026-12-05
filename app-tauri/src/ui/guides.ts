/**
 * Guide lines of the 2D texture view: the current set (kept between sessions), the ruler switch, and how they are
 * painted. Presets, colour and the Shift snap angle live in the app settings (KitCreatorData/settings.json).
 * Guides are preview only: drawn over the 2D view and into the 3D preview, never into the kit texture.
 */
import { create } from 'zustand'
import { useApp } from '../state'
import { askPrompt } from './dialogs'
import { uid } from '../model/design'
import type { Guide } from '@shared/ipc'

export type { Guide }
export const GUIDE_COLOR = '#00e5ff'
export const SNAP_ANGLE = 45

const get = (k: string, d: string): string => { try { return localStorage.getItem(k) ?? d } catch { return d } }
const put = (k: string, v: string): void => { try { localStorage.setItem(k, v) } catch { /* no storage: lasts until the app closes */ } }
const readList = (): Guide[] => { try { const l = JSON.parse(get('kc.guides', '[]')); return Array.isArray(l) ? l : [] } catch { return [] } }

interface GuideState {
  list: Guide[]; show: boolean; ruler: boolean
  setList: (list: Guide[]) => void; setShow: (v: boolean) => void; setRuler: (v: boolean) => void
}

export const useGuides = create<GuideState>((set) => ({
  list: readList(), show: get('kc.guidesShow', '1') !== '0', ruler: get('kc.ruler', '0') === '1',
  setList: (list) => { put('kc.guides', JSON.stringify(list)); set({ list }) },
  setShow: (show) => { put('kc.guidesShow', show ? '1' : '0'); set({ show }) },
  setRuler: (ruler) => { put('kc.ruler', ruler ? '1' : '0'); set({ ruler }) }
}))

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

export async function renameGuide(id: string): Promise<void> {
  const g = useGuides.getState().list.find((x) => x.id === id)
  if (!g) return
  const label = await askPrompt('Etiqueta da guia:', g.label)
  if (label === null) return
  useGuides.getState().setList(useGuides.getState().list.map((x) => (x.id === id ? { ...x, label: label.trim() } : x)))
}

export const newGuide = (axis: Guide['axis'], pos: number, n: number): Guide => ({ id: uid(), axis, pos, label: String(n) })
export const guideTag = (g: Guide): string => g.label || String(g.pos)

/** Lines and tags in texture px, for the 3D preview (the tags are repeated so every part of the kit shows one). */
export function paintGuidesOnTexture(g: OffscreenCanvasRenderingContext2D, list: Guide[], color: string): void {
  g.save()
  g.strokeStyle = color; g.lineWidth = 3
  g.font = 'bold 22px Arial'; g.textBaseline = 'middle'; g.textAlign = 'center'
  for (const l of list) {
    const h = l.axis === 'h'
    g.beginPath(); if (h) { g.moveTo(0, l.pos); g.lineTo(2048, l.pos) } else { g.moveTo(l.pos, 0); g.lineTo(l.pos, 2048) } g.stroke()
    const text = guideTag(l), w = g.measureText(text).width + 12
    for (const at of h ? [180, 780, 1860] : [400, 1060, 1500]) {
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
