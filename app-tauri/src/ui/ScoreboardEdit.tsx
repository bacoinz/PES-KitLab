/**
 * Editors of the Scoreboards tab: the rectangle of a plate (UV), its colours, and the vertices of a shape. Everything is written
 * straight into the app's own copy of the pack (KitCreator_*); on the game's own packs the fields are read-only.
 */
import { useCallback, useEffect, useState } from 'react'
import type { SbColor, SbShape, SbUv } from '@shared/ipc'
import { useApp } from '../state'
import { Section } from './common'

type Rect = [number, number, number, number]
const hex = (c: [number, number, number]): string => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')
const unhex = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
const num = (v: string): number => (v.trim() === '' || Number.isNaN(Number(v)) ? NaN : Number(v))

function Hint({ own, editable = true }: { own: boolean; editable?: boolean }): JSX.Element | null {
  if (!own) return <div className="muted small">Cria uma cópia editável (botão em cima) para poderes alterar.</div>
  if (!editable) return <div className="muted small">Esta textura é uma máscara de 8 bits: ainda só leitura.</div>
  return null
}

export function PlateEditor({ folder, rel, own, editable, uv, onDraft, onChanged }: {
  folder: string; rel: string; own: boolean; editable: boolean; uv: SbUv
  onDraft: (r: Rect | null) => void; onChanged: () => Promise<void>
}): JSX.Element {
  const { notify } = useApp()
  const [vals, setVals] = useState<string[]>([])
  const [colors, setColors] = useState<SbColor[]>([])
  const [pick, setPick] = useState<Record<number, string>>({})
  const [busy, setBusy] = useState(false)
  const can = own && editable

  useEffect(() => { setVals([uv.x1, uv.y1, uv.x2, uv.y2].map(String)); onDraft(null) }, [uv.index, uv.x1, uv.y1, uv.x2, uv.y2, onDraft])
  const loadColors = useCallback(async () => {
    try { const c = await window.kc.sbPlateColors(folder, rel, uv.index); setColors(c); setPick({}) } catch { setColors([]) }
  }, [folder, rel, uv.index])
  useEffect(() => { void loadColors() }, [loadColors])

  const rect = (v: string[]): Rect | null => { const r = v.map(num); return r.every((x) => !Number.isNaN(x)) ? (r as Rect) : null }
  const setVal = (i: number, s: string): void => { const n = vals.map((x, k) => (k === i ? s : x)); setVals(n); onDraft(rect(n)) }
  const changed = vals.some((s, k) => num(s) !== [uv.x1, uv.y1, uv.x2, uv.y2][k])
  const apply = async (): Promise<void> => {
    const r = rect(vals)
    if (!r) { notify('err', 'Valores inválidos'); return }
    setBusy(true)
    try { await window.kc.sbSetUv(folder, rel, uv.index, r); await onChanged(); notify('ok', 'Placa alterada') } catch (e) { notify('err', String((e as Error)?.message ?? e)) } finally { setBusy(false) }
  }
  const recolor = async (c: SbColor, i: number): Promise<void> => {
    const to = unhex(pick[i] ?? hex(c.rgb))
    setBusy(true)
    try {
      const n = await window.kc.sbRecolor(folder, rel, uv.index, c.rgb, to, 8)
      await onChanged(); await loadColors()
      notify('ok', n ? `${n} píxeis pintados` : 'Nada para pintar')
    } catch (e) { notify('err', String((e as Error)?.message ?? e)) } finally { setBusy(false) }
  }

  return (
    <>
      <Section title={`Placa: ${uv.name ?? 'UV ' + uv.index}`}>
        <div className="sb-edit-grid">
          {['x1', 'y1', 'x2', 'y2'].map((l, i) => (
            <label key={l} className="small muted">{l}<input type="number" step={0.5} value={vals[i] ?? ''} disabled={!can || busy} onChange={(e) => setVal(i, e.target.value)} /></label>
          ))}
        </div>
        <div className="sb-edit-row">
          <button className="btn small primary" disabled={!can || busy || !changed} onClick={() => void apply()}>Aplicar</button>
          <button className="btn small ghost" disabled={busy || !changed} onClick={() => { setVals([uv.x1, uv.y1, uv.x2, uv.y2].map(String)); onDraft(null) }}>Repor</button>
          <span className="muted small grow">pixels da textura</span>
        </div>
        <Hint own={own} editable={editable} />
      </Section>
      <Section title="Cores da placa">
        <div className="sb-colors">
          {colors.map((c, i) => (
            <div key={i} className="sb-color">
              <span className="sb-swatch" style={{ background: hex(c.rgb) }} title={hex(c.rgb)} />
              <span className="muted small grow">{hex(c.rgb)} · {c.count.toLocaleString()} px</span>
              <input type="color" value={pick[i] ?? hex(c.rgb)} disabled={!can || busy} onChange={(e) => setPick({ ...pick, [i]: e.target.value })} title="Nova cor" />
              <button className="btn small" disabled={!can || busy || !pick[i] || pick[i] === hex(c.rgb)} onClick={() => void recolor(c, i)}>Pintar</button>
            </div>
          ))}
          {!colors.length && <span className="muted small">Sem cores visíveis nesta placa.</span>}
        </div>
        <Hint own={own} editable={editable} />
      </Section>
    </>
  )
}

export function ShapeEditor({ folder, rel, own, shape, onChanged }: {
  folder: string; rel: string; own: boolean; shape: SbShape; onChanged: () => Promise<void>
}): JSX.Element {
  const { notify } = useApp()
  const [vals, setVals] = useState<string[][]>([])
  const [busy, setBusy] = useState(false)
  useEffect(() => { setVals(shape.vertices.map(([x, y]) => [String(x), String(y)])) }, [shape])
  const parsed = vals.map(([x, y]) => [num(x), num(y)] as [number, number])
  const bad = parsed.some(([x, y]) => Number.isNaN(x) || Number.isNaN(y))
  const changed = parsed.some(([x, y], i) => x !== shape.vertices[i]?.[0] || y !== shape.vertices[i]?.[1])
  const apply = async (): Promise<void> => {
    setBusy(true)
    try { await window.kc.sbSetShape(folder, rel, shape.index, parsed); await onChanged(); notify('ok', 'Shape alterada') } catch (e) { notify('err', String((e as Error)?.message ?? e)) } finally { setBusy(false) }
  }
  if (!shape.vertices.length) return <div className="muted small">Esta shape não tem vértices legíveis.</div>
  return (
    <Section title={`Shape: ${shape.name}`}>
      <div className="sb-verts">
        {vals.map((p, i) => (
          <div key={i} className="sb-vert">
            <span className="muted small">{i + 1}</span>
            {[0, 1].map((k) => (
              <input key={k} type="number" step={0.5} value={p[k]} disabled={!own || busy} onChange={(e) => setVals(vals.map((q, j) => (j === i ? q.map((s, m) => (m === k ? e.target.value : s)) : q)))} />
            ))}
          </div>
        ))}
      </div>
      <div className="sb-edit-row">
        <button className="btn small primary" disabled={!own || busy || bad || !changed} onClick={() => void apply()}>Aplicar</button>
        <span className="muted small grow">x (→) e y (↓) · −1000 a 1000</span>
      </div>
      <Hint own={own} />
    </Section>
  )
}
