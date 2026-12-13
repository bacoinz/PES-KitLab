/**
 * Adboard editor. Left: one parent layer per panel (its pictures and texts inside), the video and the rules.
 * Right: the boards seen from above (drag one onto another to swap the two panels) and the panels to lay out.
 * Saving renders each slide as a strip and the core turns them into the game's video.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { AbPattern, AbPreview, CompCatalog } from '@shared/ipc'
import type { TeamInfo } from '@shared/types'
import { useApp } from '../../state'
import { Icon } from '../icons'
import { askConfirm } from '../dialogs'
import { sbHooks } from '../sb/sbHistory'
import { forgetThumb } from './AbTab'
import {
  LAYOUTS, PH, PW, VIEW, drawPanel, emptyPanel, emptySlide, fillLayer, layerRect, loadImage, ready, renderStrip, sliceFrame, slug, toLayout, uid,
  type AbDesign, type AbLayer, type AbPanel, type Layout, type LayoutId
} from './abModel'

const msg = (e: unknown): string => String((e as Error)?.message ?? e)
const IMG = [{ name: 'Imagem', extensions: ['png', 'jpg', 'jpeg', 'webp'] }]
const FONTS = ['Arial', 'Arial Black', 'Impact', 'Verdana', 'Georgia', 'Trebuchet MS', 'Segoe UI']
const SPEEDS: [number, string][] = [[0, 'Parado'], [0.25, 'Devagar para a esquerda'], [0.75, 'Rápido para a esquerda'], [-0.25, 'Devagar para a direita'], [-0.75, 'Rápido para a direita']]

const asDataUrl = async (path: string): Promise<string> => {
  const bytes = await window.kc.readFile(path)
  const type = /\.jpe?g$/i.test(path) ? 'image/jpeg' : /\.webp$/i.test(path) ? 'image/webp' : 'image/png'
  return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(new Blob([new Uint8Array(bytes)], { type })) })
}
const pngBytes = (dataUrl: string): Uint8Array => Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0))

/** the video frame of a pattern cut into the panels of `into` (by position) */
const cut = (im: HTMLImageElement, width: number, height: number, sy: number, from: LayoutId, into: AbDesign, slide: number): void => {
  sliceFrame(im, width, height, sy, LAYOUTS[from]).forEach((src, i) => { if (into.slides[slide].panels[i]) into.slides[slide].panels[i].layers = [fillLayer(src)] })
}

/** a new design from a pattern of the game: its first picture cut into the panels, and its rules */
async function fromPattern(p: AbPattern): Promise<AbDesign> {
  const layout = (await window.kc.abLayout(p.name)) as LayoutId
  const d: AbDesign = { v: 2, name: slug(p.name), label: p.name, base: p.name, layout, baseLayout: layout, video: null, slides: [emptySlide(layout)], conds: p.conds.map(({ compeid, hometeamid }) => ({ compeid, hometeamid })) }
  try {
    const pv = await window.kc.abPreview(p.name, 1)
    cut(await loadImage(pv.url), pv.width, pv.height, 0, layout, d, 0)
  } catch { /* a pattern without a readable video starts empty */ }
  return d
}

/** designs saved by the first version had the repeating layout only */
const upgrade = (d: AbDesign): AbDesign => ({ ...d, v: 2, layout: d.layout ?? 'loop', baseLayout: d.baseLayout ?? 'loop' })

export function AbEditor({ pattern, comps, teams, onClose }: { pattern: AbPattern; comps: CompCatalog['comps']; teams: TeamInfo[]; onClose: () => void }): JSX.Element {
  const notify = useApp((s) => s.notify)
  const [hist, setHist] = useState<{ steps: AbDesign[]; at: number; saved: AbDesign | null }>({ steps: [], at: 0, saved: null })
  const d = hist.steps[hist.at]
  const [tab, setTab] = useState<'panels' | 'video' | 'rules'>('panels')
  const [si, setSi] = useState(0)
  const [pi, setPi] = useState(0)
  const [lid, setLid] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [tick, setTick] = useState(0) // redraw when a picture finishes loading
  const redraw = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    let live = true
    void (async () => {
      const saved = pattern.source === 'own' ? ((await window.kc.abLoad(pattern.name)) as AbDesign | null) : null
      const first = saved ? upgrade(saved) : await fromPattern(pattern)
      if (live) setHist({ steps: [first], at: 0, saved: saved ? first : null })
    })().catch((e) => notify('err', msg(e)))
    return () => { live = false }
  }, [pattern, notify])

  /** a step of history; `merge` folds drags and typing into the previous one */
  const last = useRef('')
  const change = useCallback((fn: (next: AbDesign) => void, merge = '') => {
    const same = !!merge && last.current === merge
    last.current = merge
    setHist((h) => {
      const next = structuredClone(h.steps[h.at])
      fn(next)
      const keep = h.steps.slice(0, same ? h.at : h.at + 1).slice(-60)
      return { ...h, steps: [...keep, next], at: keep.length }
    })
  }, [])
  const undo = useCallback(() => { last.current = ''; setHist((h) => ({ ...h, at: Math.max(0, h.at - 1) })) }, [])
  const redo = useCallback(() => { last.current = ''; setHist((h) => ({ ...h, at: Math.min(h.steps.length - 1, h.at + 1) })) }, [])
  useEffect(() => { sbHooks.undo = undo; sbHooks.redo = redo; return () => { sbHooks.undo = sbHooks.redo = undefined } }, [undo, redo])

  if (!d) return <div className="pv-empty"><div className="muted">A ler adboard…</div></div>
  const slide = d.slides[Math.min(si, d.slides.length - 1)]
  const layout = LAYOUTS[d.layout]
  const at = Math.min(pi, layout.panels.length - 1)
  const panel = slide.panels[at]
  const nameOf = (i: number): JSX.Element => <><span>{layout.panels[i].name}</span>{layout.panels[i].name !== 'Central' && <span data-notr> {layout.panels[i].n}</span>}</>
  const layer = panel.layers.find((l) => l.id === lid) ?? null
  const sIdx = Math.min(si, d.slides.length - 1)
  const editPanel = (fn: (p: AbPanel) => void, merge = '', i = at): void => change((n) => fn(n.slides[sIdx].panels[i]), merge)
  const editLayer = (id: string, fn: (l: AbLayer) => void, merge: string, i = at): void => editPanel((p) => { const l = p.layers.find((x) => x.id === id); if (l) fn(l) }, merge, i)
  /** swap two panels in every slide: the boards change place in the game */
  const swap = (a: number, b: number): void => {
    if (a === b || layout.panels[a].w !== layout.panels[b].w) return
    change((n) => n.slides.forEach((s) => { [s.panels[a], s.panels[b]] = [s.panels[b], s.panels[a]] }))
    setPi(b)
  }
  const add = (l: AbLayer): void => { editPanel((p) => { p.layers.push(l) }); setLid(l.id) }
  const addImage = async (replace: boolean): Promise<void> => {
    const [path] = await window.kc.pickFiles(IMG)
    if (!path) return
    try {
      const src = await asDataUrl(path)
      await loadImage(src)
      if (replace) editPanel((p) => { p.layers = [fillLayer(src)] })
      else add({ ...fillLayer(src), h: 0.8 })
    } catch (e) { notify('err', msg(e)) }
  }
  const exportPng = async (all: boolean): Promise<void> => {
    await ready(d)
    let data: string
    if (all) {
      // every strip of the layout, one under the other
      const strips = layout.tracks.map((t) => renderStrip(slide, layout, t))
      const c = document.createElement('canvas')
      c.width = Math.max(...strips.map((x) => x.width)); c.height = PH * strips.length
      strips.forEach((x, i) => c.getContext('2d')!.drawImage(x, 0, i * PH))
      data = c.toDataURL('image/png')
    } else {
      const c = document.createElement('canvas')
      c.width = layout.panels[at].w; c.height = PH
      drawPanel(c.getContext('2d')!, panel, c.width, 0)
      data = c.toDataURL('image/png')
    }
    const to = await window.kc.saveFile(all ? `${d.name}_paineis.png` : `${d.name}_painel${at + 1}.png`, pngBytes(data))
    if (to) notify('ok', 'Guardado em ' + to)
  }
  /** a PNG exported before (every strip, one under the other) back into the panels */
  const importStrip = async (): Promise<void> => {
    const [path] = await window.kc.pickFiles(IMG)
    if (!path) return
    try {
      const im = await loadImage(await asDataUrl(path))
      const widths = layout.tracks.map((t) => t.panels.reduce((a, i) => a + layout.panels[i].w, 0))
      const kx = im.naturalWidth / Math.max(...widths), rowH = im.naturalHeight / layout.tracks.length
      const c = document.createElement('canvas'); c.height = PH
      const srcs: string[] = []
      layout.tracks.forEach((t, row) => {
        let x = 0
        for (const i of t.panels) {
          const w = layout.panels[i].w
          c.width = w
          c.getContext('2d')!.drawImage(im, x * kx, row * rowH, w * kx, rowH, 0, 0, w, PH)
          srcs[i] = c.toDataURL('image/png')
          x += w
        }
      })
      change((n) => n.slides[sIdx].panels.forEach((p, i) => { p.layers = [fillLayer(srcs[i])] }))
    } catch (e) { notify('err', msg(e)) }
  }
  const save = async (): Promise<void> => {
    setBusy(true)
    try {
      await ready(d)
      const strips = d.video ? [] : d.slides.flatMap((s) => layout.tracks.map((t) => renderStrip(s, layout, t).toDataURL('image/png')))
      await window.kc.abSave({ ...d, source: layout.source, frame: layout.frame, tracks: layout.tracks }, strips)
      forgetThumb(d.name)
      setHist((h) => ({ ...h, saved: d }))
      notify('ok', d.conds.length ? 'Adboard guardado no jogo. Reinicia o Sider para o veres.' : 'Adboard guardado. Sem regras, o jogo não o mostra: junta uma no separador Regras.')
    } catch (e) { notify('err', msg(e)) } finally { setBusy(false) }
  }
  const close = async (): Promise<void> => {
    if (hist.saved !== d && hist.at > 0 && !(await askConfirm('Há alterações por guardar. Fechar o editor?', { ok: 'Fechar', danger: true }))) return
    onClose()
  }
  const remove = async (): Promise<void> => {
    if (!(await askConfirm('Apagar este adboard do jogo e da app?', { ok: 'Apagar', danger: true }))) return
    try { await window.kc.abDelete(d.name); onClose() } catch (e) { notify('err', msg(e)) }
  }

  return (
    <div className="editor">
      <aside className="panel">
        <div className="panel-head">
          <div className="team-title"><input className="search" value={d.label} aria-label="Nome do adboard" onChange={(e) => { const v = e.target.value; change((n) => { n.label = v; if (!hist.saved && pattern.source !== 'own') n.name = slug(v) }, 'label') }} /><span className="muted small">{'Base: '}<span data-notr>{d.base}</span></span></div>
          <label className="small muted ab-layout">Modelo dos painéis
            <select value={d.layout} onChange={(e) => { const v = e.target.value as LayoutId; change((n) => toLayout(n, v)); setPi(0); setLid(null) }}>
              {Object.values(LAYOUTS).map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            </select>
          </label>
          {layout.fixedCentre && <div className="muted small">Neste modelo o centro da lateral é uma imagem fixa do próprio modelo (Betano), não muda.</div>}
          <div className="cat-tabs">
            {([['panels', 'Painéis'], ['video', 'Vídeo'], ['rules', 'Regras']] as const).map(([id, l]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{l}</button>)}
          </div>
          {tab === 'panels' && (
            <div className="slot-tabs">
              {d.slides.map((_, i) => <button key={i} className={'slot-tab' + (sIdx === i ? ' active' : '')} onClick={() => setSi(i)}><span>Imagem</span> <span data-notr>{i + 1}</span></button>)}
              <button className="slot-tab" title="Junta uma imagem à sequência (cópia da atual)" onClick={() => { change((n) => { n.slides.splice(sIdx + 1, 0, structuredClone(n.slides[sIdx])) }); setSi(sIdx + 1) }}>＋</button>
              {d.slides.length > 1 && <button className="slot-tab" title="Apaga esta imagem da sequência" onClick={() => { change((n) => { n.slides.splice(sIdx, 1) }); setSi(Math.max(0, sIdx - 1)) }}>−</button>}
            </div>
          )}
        </div>
        <div className="panel-scroll">
          {tab === 'panels' && (
            <div className="layers-panel">
              <div className="ab-row">
                <label className="small muted">Duração (s) <input type="number" min={0.5} max={120} step={0.5} value={slide.secs} onChange={(e) => { const v = Number(e.target.value); change((n) => { n.slides[sIdx].secs = v }, 'secs') }} /></label>
                <select value={slide.speed} onChange={(e) => { const v = Number(e.target.value); change((n) => { n.slides[sIdx].speed = v }) }}>{SPEEDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              </div>
              {d.video && <div className="muted small ab-row">Este adboard usa um vídeo importado. Os painéis só contam se voltares às imagens (separador Vídeo).</div>}
              <div className="lrows">
                {slide.panels.map((p, i) => (
                  <div key={i} className="lrow-wrap" draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/ab-panel', String(i))}
                    onDragOver={(e) => { if (e.dataTransfer.types.includes('text/ab-panel')) e.preventDefault() }}
                    onDrop={(e) => { const from = e.dataTransfer.getData('text/ab-panel'); if (from) { e.preventDefault(); swap(Number(from), i) } }}>
                    <div className={'lrow ab-lrow' + (at === i ? ' active' : '')} onClick={() => { setPi(i); setLid(null) }}>
                      <span className="lr-ico"><Icon name="panel" /></span>
                      <span className="lr-name">{nameOf(i)}</span>
                      <span className="muted small" data-notr>{p.layers.length || ''}</span>
                    </div>
                    {at === i && (
                      <div className="lrow-body ab-body">
                        <label className="small muted">Fundo <input type="color" value={p.bg} onChange={(e) => { const v = e.target.value; editPanel((x) => { x.bg = v }, 'bg' + i) }} /></label>
                        {[...p.layers].reverse().map((l) => (
                          <div key={l.id} className={'lrow ab-lrow' + (lid === l.id ? ' active' : '')} onClick={() => setLid(l.id)}>
                            <span className="lr-name" data-notr={l.kind === 'text' || undefined}>{l.kind === 'img' ? 'Imagem' : l.text || '…'}</span>
                            <button className="btn tiny ghost" title="Trazer para a frente" onClick={(e) => { e.stopPropagation(); editPanel((x) => { const at = x.layers.findIndex((y) => y.id === l.id); x.layers.push(...x.layers.splice(at, 1)) }) }}>↑</button>
                            <button className="btn tiny ghost danger" title="Apagar camada" onClick={(e) => { e.stopPropagation(); editPanel((x) => { x.layers = x.layers.filter((y) => y.id !== l.id) }) }}><Icon name="trash" size={12} /></button>
                          </div>
                        ))}
                        {layer && (
                          <div className="ab-props">
                            {layer.kind === 'text' && <>
                              <input className="search" value={layer.text ?? ''} aria-label="Texto" onChange={(e) => { const v = e.target.value; editLayer(layer.id, (l) => { l.text = v }, 'text' + layer.id) }} />
                              <select value={layer.font} onChange={(e) => { const v = e.target.value; editLayer(layer.id, (l) => { l.font = v }, '') }} data-notr>{FONTS.map((f) => <option key={f}>{f}</option>)}</select>
                              <input type="color" value={layer.color} aria-label="Cor" onChange={(e) => { const v = e.target.value; editLayer(layer.id, (l) => { l.color = v }, 'color' + layer.id) }} />
                            </>}
                            <label className="small muted">Tamanho <input type="range" min={0.1} max={3} step={0.01} value={layer.h} onChange={(e) => { const v = Number(e.target.value); editLayer(layer.id, (l) => { l.h = v }, 'size' + layer.id) }} /></label>
                            <button className="btn small" onClick={() => editLayer(layer.id, (l) => { l.x = 0.5; l.y = 0.5 }, '')}>Centrar</button>
                          </div>
                        )}
                        <div className="btn-row">
                          <button className="btn small" onClick={() => void addImage(false)}>＋ Imagem…</button>
                          <button className="btn small" onClick={() => add({ id: uid(), kind: 'text', x: 0.5, y: 0.5, h: 0.6, text: 'TEXTO', color: '#ffffff', font: 'Arial Black' })}>＋ Texto</button>
                          <button className="btn small" title="Troca tudo o que o painel tem por uma imagem" onClick={() => void addImage(true)}>Importar PNG…</button>
                          <button className="btn small" onClick={() => void exportPng(false)}>Exportar PNG…</button>
                          <button className="btn small ghost" onClick={() => { editPanel((x) => { Object.assign(x, emptyPanel()) }); setLid(null) }}>Limpar</button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="btn-row ab-row">
                <button className="btn small" title="Um PNG com todos os painéis, uma tira por fila" onClick={() => void exportPng(true)}>Exportar todos…</button>
                <button className="btn small" title="Volta a pôr um PNG exportado com todos" onClick={() => void importStrip()}>Importar todos…</button>
                <button className="btn small ghost" title="Põe o que o painel escolhido tem nos outros do mesmo tamanho" onClick={() => change((n) => { const s = n.slides[sIdx]; s.panels = s.panels.map((x, i) => (layout.panels[i].w === layout.panels[at].w ? structuredClone(s.panels[at]) : x)) })}>Repetir este nos outros</button>
              </div>
            </div>
          )}
          {tab === 'video' && <VideoTab d={d} change={change} onFrame={(im, w, h, sy) => { change((n) => { n.video = null; cut(im, w, h, sy, n.baseLayout, n, sIdx) }); setTab('panels') }} />}
          {tab === 'rules' && <Rules d={d} comps={comps} teams={teams} change={change} />}
        </div>
      </aside>
      <section className="stage">
        <div className="stage-bar">
          <button className="btn small" onClick={() => setPlaying((v) => !v)}>{playing ? 'Parar' : 'Reproduzir'}</button>
          <span className="muted small">Arrasta um painel para cima de outro para trocarem de lugar.</span>
          <div className="grow" />
          <button className="btn ghost" disabled={!hist.at} onClick={undo} title="Desfazer (Ctrl+Z)" aria-label="Desfazer"><Icon name="undo" size={16} /></button>
          <button className="btn ghost" disabled={hist.at >= hist.steps.length - 1} onClick={redo} title="Refazer (Ctrl+Y)" aria-label="Refazer"><Icon name="redo" size={16} /></button>
          {pattern.source === 'own' || hist.saved ? <button className="btn small ghost danger" disabled={busy} onClick={() => void remove()}>Apagar</button> : null}
          <button className="btn small primary" disabled={busy} onClick={() => void save()}>{busy ? 'A criar o vídeo…' : 'Guardar no jogo'}</button>
          <button className="btn small" onClick={() => void close()}>Fechar</button>
        </div>
        <div className="ab-stage">
          <Stadium d={d} si={sIdx} pi={at} tick={tick} redraw={redraw} playing={playing} pick={(i) => { setPi(i); setLid(null); setTab('panels') }} swap={swap} />
          <div className="ab-panels">
            {slide.panels.map((p, i) => (
              <PanelCanvas key={d.layout + i} width={layout.panels[i].w} name={nameOf(i)} panel={p} active={at === i} layer={at === i ? lid : null} tick={tick} redraw={redraw}
                pick={(id) => { setPi(i); setLid(id); setTab('panels') }}
                move={(id, x, y) => editLayer(id, (l) => { l.x = x; l.y = y }, 'move' + id, i)} />
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

function PanelCanvas({ width, name, panel, active, layer, tick, redraw, pick, move }: {
  width: number; name: JSX.Element; panel: AbPanel; active: boolean; layer: string | null; tick: number; redraw: () => void
  pick: (id: string | null) => void; move: (id: string, x: number, y: number) => void
}): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    drawPanel(ctx, panel, width, 0, redraw)
    const l = panel.layers.find((x) => x.id === layer)
    const r = l && layerRect(ctx, l, width)
    if (r) { ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(r.x, r.y, r.w, r.h); ctx.setLineDash([]) }
  }, [panel, width, layer, tick, redraw])
  const at = (e: React.PointerEvent): { x: number; y: number } => {
    const b = ref.current!.getBoundingClientRect()
    return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }
  }
  return (
    <figure className={'ab-panel' + (active ? ' active' : '')} style={width > PW ? { gridColumn: '1 / -1', width: `${Math.min(100, (width / PW) * 40)}%` } : undefined}>
      <canvas ref={ref} width={width} height={PH} style={{ aspectRatio: `${width} / ${PH}` }}
        onPointerDown={(e) => {
          const p = at(e), ctx = ref.current!.getContext('2d')!
          const hit = [...panel.layers].reverse().find((l) => { const r = layerRect(ctx, l, width); return r && p.x * width >= r.x && p.x * width <= r.x + r.w && p.y * PH >= r.y && p.y * PH <= r.y + r.h })
          pick(hit?.id ?? null)
          if (hit) { drag.current = { id: hit.id, dx: p.x - hit.x, dy: p.y - hit.y }; e.currentTarget.setPointerCapture(e.pointerId) }
        }}
        onPointerMove={(e) => { if (drag.current) { const p = at(e); move(drag.current.id, p.x - drag.current.dx, p.y - drag.current.dy) } }}
        onPointerUp={() => { drag.current = null }} />
      <figcaption className="muted small">{name}</figcaption>
    </figure>
  )
}

/** the boards from above; the camera looks from the bottom side, which has none */
function Stadium({ d, si, pi, tick, redraw, playing, pick, swap }: {
  d: AbDesign; si: number; pi: number; tick: number; redraw: () => void; playing: boolean; pick: (i: number) => void; swap: (a: number, b: number) => void
}): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)
  const from = useRef<number | null>(null)
  const S = 10
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    const layout: Layout = LAYOUTS[d.layout]
    // where each panel sits: which track strip and at what x
    const where: { t: number; x: number; w: number }[] = []
    layout.tracks.forEach((t, k) => { let x = 0; for (const i of t.panels) { where[i] = { t: k, x, w: layout.panels[i].w }; x += layout.panels[i].w } })
    const strips = d.slides.map((s) => layout.tracks.map((t) => renderStrip(s, layout, t, redraw)))
    const total = d.slides.reduce((a, s) => a + s.secs, 0)
    let raf = 0
    const start = performance.now()
    const frame = (now: number): void => {
      let i = si, t = 0
      if (playing) {
        t = ((now - start) / 1000) % total
        for (i = 0; i < d.slides.length - 1 && t >= d.slides[i].secs; i++) t -= d.slides[i].secs
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, VIEW.w * S, VIEW.h * S)
      ctx.setTransform(S, 0, 0, S, -VIEW.x0 * S, -VIEW.z0 * S)
      ctx.fillStyle = '#1f5c33'; ctx.fillRect(-56, -36, 112, 72)
      ctx.strokeStyle = '#ffffff99'; ctx.lineWidth = 0.25
      ctx.strokeRect(-52.5, -34, 105, 68)
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 34); ctx.stroke()
      ctx.beginPath(); ctx.arc(0, 0, 9.15, 0, Math.PI * 2); ctx.stroke()
      for (const x of [-52.5, 36]) ctx.strokeRect(x, -20.15, 16.5, 40.3)
      if (layout.fixedCentre) { ctx.fillStyle = '#555c66'; ctx.fillRect(-6.7, -38 - VIEW.depth / 2, 13.4, VIEW.depth) }
      for (const b of layout.boards) {
        const at = where[b.panel], strip = strips[i][at.t]
        const off = layout.tracks[at.t].scroll ? t * d.slides[i].speed * PW : 0
        const sx = ((at.x + b.u0 * at.w + off) % strip.width + strip.width) % strip.width
        const sw = (b.u1 - b.u0) * at.w
        const first = Math.min(sw, strip.width - sx)
        const k = b.len / sw
        ctx.save()
        ctx.translate(b.x, b.z); ctx.rotate(b.rot)
        ctx.drawImage(strip, sx, 0, first, PH, -b.len / 2, -VIEW.depth / 2, first * k, VIEW.depth)
        if (first < sw) ctx.drawImage(strip, 0, 0, sw - first, PH, -b.len / 2 + first * k, -VIEW.depth / 2, (sw - first) * k, VIEW.depth)
        ctx.strokeStyle = b.panel === pi ? '#ffd400' : '#00000088'; ctx.lineWidth = b.panel === pi ? 0.4 : 0.15
        ctx.strokeRect(-b.len / 2, -VIEW.depth / 2, b.len, VIEW.depth)
        ctx.restore()
      }
      if (playing) raf = requestAnimationFrame(frame)
    }
    frame(start)
    return () => cancelAnimationFrame(raf)
  }, [d, si, pi, tick, redraw, playing])
  const slotAt = (e: React.PointerEvent): number | null => {
    const r = ref.current!.getBoundingClientRect()
    const x = VIEW.x0 + ((e.clientX - r.left) / r.width) * VIEW.w, z = VIEW.z0 + ((e.clientY - r.top) / r.height) * VIEW.h
    const hit = LAYOUTS[d.layout].boards.find((b) => {
      const [w, h] = b.rot ? [VIEW.depth, b.len] : [b.len, VIEW.depth]
      return Math.abs(x - b.x) <= w / 2 && Math.abs(z - b.z) <= h / 2
    })
    return hit ? hit.panel : null
  }
  return (
    <canvas ref={ref} className="ab-stadium" width={VIEW.w * S} height={VIEW.h * S}
      onPointerDown={(e) => { const s = slotAt(e); from.current = s; if (s != null) { pick(s); e.currentTarget.setPointerCapture(e.pointerId) } }}
      onPointerUp={(e) => { const s = slotAt(e); if (from.current != null && s != null) swap(from.current, s); from.current = null }} />
  )
}

function VideoTab({ d, change, onFrame }: { d: AbDesign; change: (fn: (n: AbDesign) => void) => void; onFrame: (im: HTMLImageElement, width: number, height: number, sy: number) => void }): JSX.Element {
  const notify = useApp((s) => s.notify)
  const [pv, setPv] = useState<AbPreview | null>(null)
  const [error, setError] = useState('')
  const [t, setT] = useState(0)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    window.kc.abPreview(d.base, 60).then((p) => { if (live) setPv(p) }, (e) => { if (live) setError(msg(e)) })
    return () => { live = false }
  }, [d.base])
  const use = async (): Promise<void> => {
    if (!pv) return
    const im = await loadImage(pv.url)
    onFrame(im, pv.width, pv.height, t * pv.height)
  }
  const exportVideo = async (ext: string): Promise<void> => {
    const dir = await window.kc.pickFolder('Pasta onde guardar o vídeo')
    if (!dir) return
    setBusy(true)
    const to = `${dir}\\${d.base}.${ext}`
    try { await window.kc.abExportVideo(d.base, to); notify('ok', 'Guardado em ' + to) } catch (e) { notify('err', msg(e)) } finally { setBusy(false) }
  }
  return (
    <div className="layers-panel ab-video">
      <div className="small muted">Vídeo do adboard de base (um momento por segundo, até 1 minuto)</div>
      {pv ? <>
        <div className="ab-frame" style={{ aspectRatio: `${pv.width} / ${pv.height}`, backgroundImage: `url(${pv.url})`, backgroundSize: `100% ${pv.count * 100}%`, backgroundPositionY: pv.count > 1 ? `${(t / (pv.count - 1)) * 100}%` : 0 }} />
        <input type="range" min={0} max={pv.count - 1} value={t} aria-label="Momento do vídeo" onChange={(e) => setT(Number(e.target.value))} />
        <button className="btn small" title="Corta este momento nos painéis para os editares" onClick={() => void use()}>Usar este momento nos painéis</button>
      </> : <div className="muted small">{error || 'A ler o vídeo…'}</div>}
      <div className="btn-row">
        <button className="btn small" disabled={busy} onClick={() => void exportVideo('mp4')}>Exportar vídeo (MP4)…</button>
        <button className="btn small ghost" disabled={busy} title="O ficheiro do jogo, tal como está" onClick={() => void exportVideo('usm')}>Exportar USM…</button>
      </div>
      <hr />
      <div className="small muted">Substituir por um vídeo teu (é ajustado ao tamanho do original)</div>
      {d.video && <code className="small" data-notr>{d.video}</code>}
      <div className="btn-row">
        <button className="btn small" onClick={async () => { const [f] = await window.kc.pickFiles([{ name: 'Vídeo', extensions: ['mp4', 'mov', 'avi', 'mkv', 'webm', 'm1v', 'gif'] }]); if (f) change((n) => { n.video = f }) }}>Importar vídeo…</button>
        {d.video && <button className="btn small ghost" onClick={() => change((n) => { n.video = null })}>Voltar às imagens</button>}
      </div>
    </div>
  )
}

function Rules({ d, comps, teams, change }: { d: AbDesign; comps: CompCatalog['comps']; teams: TeamInfo[]; change: (fn: (n: AbDesign) => void) => void }): JSX.Element {
  const add = (compeid: number, hometeamid: number): void => change((n) => { if (!n.conds.some((c) => c.compeid === compeid && c.hometeamid === hometeamid)) n.conds.push({ compeid, hometeamid }) })
  return (
    <div className="layers-panel ab-video">
      <div className="small muted">Em que jogos aparece este adboard</div>
      {d.conds.map((c, i) => (
        <div key={i} className="lrow ab-lrow">
          <span className="lr-name" data-notr>{c.hometeamid >= 0 ? teams.find((t) => t.id === c.hometeamid)?.name ?? `#${c.hometeamid}` : comps.find((x) => x.id === c.compeid)?.name ?? `#${c.compeid}`}</span>
          <button className="btn tiny ghost danger" title="Retirar regra" onClick={() => change((n) => { n.conds.splice(i, 1) })}><Icon name="trash" size={12} /></button>
        </div>
      ))}
      {!d.conds.length && <div className="muted small">Sem regras, o jogo não o mostra.</div>}
      <select value="" onChange={(e) => { if (e.target.value) add(Number(e.target.value), -1) }}>
        <option value="">＋ Competição…</option>
        {[...comps].sort((a, b) => a.name.localeCompare(b.name, 'pt')).map((c) => <option key={c.id} value={c.id} data-notr>{c.name}</option>)}
      </select>
      <select value="" onChange={(e) => { if (e.target.value) add(-1, Number(e.target.value)) }}>
        <option value="">＋ Equipa da casa…</option>
        {[...teams].sort((a, b) => a.name.localeCompare(b.name, 'pt')).map((t) => <option key={t.id} value={t.id} data-notr>{t.name}</option>)}
      </select>
    </div>
  )
}
