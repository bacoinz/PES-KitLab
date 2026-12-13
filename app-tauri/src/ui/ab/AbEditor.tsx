/**
 * Adboard editor. Left: "general" (name, type, how many panels, rules) and "layers" (one parent layer per panel
 * with its pictures, or the single video layer). Right: the panel being edited, the stadium and the player.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { AbPattern, CompCatalog } from '@shared/ipc'
import type { TeamInfo } from '@shared/types'
import { useApp } from '../../state'
import { Icon } from '../icons'
import { askConfirm } from '../dialogs'
import { sbHooks } from '../sb/sbHistory'
import { forgetThumb } from './AbTab'
import { AbPreviewView } from './AbPreviewView'
import {
  CENTRE, FAR, GOAL, KINDS, MODELS, PH, PW, SOURCE, arrange, atlas, blank, counts, drawShot, emptyShot, fillLayer, layerRect, loadImage, newPanel, panelShots, ready,
  removePanel, renderAtlas, setCentral, shotCanvas, shown, slug, sourceOf, uid, upgrade, videoFrame, videoTemplate,
  type AbDesign, type AbLayer, type AbPanel, type AbShot, type Model, type Trans
} from './abModel'

const msg = (e: unknown): string => String((e as Error)?.message ?? e)
const IMG = [{ name: 'Imagem', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif'] }]
const VIDEO = [{ name: 'Vídeo', extensions: ['mp4', 'mov', 'avi', 'mkv', 'webm', 'm1v', 'usm', 'gif'] }]
const FONTS = ['Arial', 'Arial Black', 'Impact', 'Verdana', 'Georgia', 'Trebuchet MS', 'Segoe UI']
const TRANS: [Trans, string][] = [['none', 'Sem transição'], ['left', 'Entra para a esquerda'], ['right', 'Entra para a direita'], ['up', 'Entra para cima'], ['down', 'Entra para baixo']]

const blobUrl = (b: Blob): Promise<string> => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(b) })
const asDataUrl = async (path: string): Promise<string> => {
  const bytes = await window.kc.readFile(path)
  const type = /\.jpe?g$/i.test(path) ? 'image/jpeg' : /\.webp$/i.test(path) ? 'image/webp' : /\.gif$/i.test(path) ? 'image/gif' : /\.bmp$/i.test(path) ? 'image/bmp' : 'image/png'
  return blobUrl(new Blob([new Uint8Array(bytes)], { type }))
}
const pngBytes = (dataUrl: string): Uint8Array => Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0))

/** a pattern of the game opened as a design: its own video on its own boards, with its rules */
async function fromPattern(p: AbPattern): Promise<AbDesign> {
  const layout = await window.kc.abLayout(p.name)
  const d = blank(p.name, 'video', layout === 'sides' ? 'sides' : 'loop', p.name)
  d.central = layout === 'centre'
  d.conds = p.conds.map(({ compeid, hometeamid }) => ({ compeid, hometeamid }))
  return d
}

export function AbEditor({ pattern, initial, comps, teams, onClose }: {
  pattern: AbPattern | null
  /** a new design from the "new adboard" dialog */
  initial: AbDesign | null
  comps: CompCatalog['comps']; teams: TeamInfo[]; onClose: () => void
}): JSX.Element {
  const notify = useApp((s) => s.notify)
  const [hist, setHist] = useState<{ steps: AbDesign[]; at: number; saved: AbDesign | null }>({ steps: initial ? [initial] : [], at: 0, saved: null })
  const d = hist.steps[hist.at]
  const [tab, setTab] = useState<'general' | 'layers'>('layers')
  const [pi, setPi] = useState(0)
  const [si, setSi] = useState(0)
  const [lid, setLid] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [placing, setPlacing] = useState(false)
  const [strip, setStrip] = useState(true)
  const [film, setFilm] = useState<string | null>(null)
  const [filmError, setFilmError] = useState('')
  const [tick, setTick] = useState(0) // redraw when a picture finishes loading
  const redraw = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    if (!pattern) return
    let live = true
    void (async () => {
      const saved = pattern.source === 'own' ? await window.kc.abLoad(pattern.name) : null
      const first = saved ? upgrade(saved) : await fromPattern(pattern)
      if (live) setHist({ steps: [first], at: 0, saved: saved ? first : null })
    })().catch((e) => notify('err', msg(e)))
    return () => { live = false }
  }, [pattern, notify])

  // the player's video: the user's file, else the video of the pattern it came from
  const source = d?.kind === 'video' ? d.video ?? d.base : ''
  useEffect(() => {
    setFilm(null); setFilmError('')
    if (!source) return
    let live = true
    window.kc.abPlayer(source).then((u) => { if (live) setFilm(u) }, (e) => { if (live) setFilmError(msg(e)) })
    return () => { live = false }
  }, [source])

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

  const at = d ? Math.min(pi, d.panels.length - 1) : -1
  const panel: AbPanel | null = d?.panels[at] ?? null
  const sIdx = panel ? Math.min(si, panel.shots.length - 1) : 0
  const shot: AbShot | null = panel?.shots[sIdx] ?? null

  const editShot = (fn: (s: AbShot) => void, merge = ''): void => change((n) => fn(n.panels[at].shots[sIdx]), merge)
  const editLayer = (id: string, fn: (l: AbLayer) => void, merge: string): void => editShot((s) => { const l = s.layers.find((x) => x.id === id); if (l) fn(l) }, merge)
  const add = (l: AbLayer): void => { editShot((s) => { s.layers = [...s.layers.filter((x) => !x.auto), l] }); setLid(l.id) }
  const addPicture = async (src: string, replace: boolean): Promise<void> => {
    await loadImage(src)
    if (replace) editShot((s) => { s.layers = [fillLayer(src)] })
    else add({ ...fillLayer(src), h: 1 })
  }
  const addImage = async (replace: boolean): Promise<void> => {
    const [path] = await window.kc.pickFiles(IMG)
    if (!path) return
    try { await addPicture(await asDataUrl(path), replace) } catch (e) { notify('err', msg(e)) }
  }
  // Ctrl+V: a picture copied from the web or anywhere goes into the panel
  const paste = useRef<(f: File) => void>(() => {})
  paste.current = (f) => { if (shot && d?.kind !== 'video') void blobUrl(f).then((u) => addPicture(u, false)).catch((e) => notify('err', msg(e))) }
  useEffect(() => {
    const onPaste = (e: ClipboardEvent): void => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'))
      if (f) { e.preventDefault(); paste.current(f) }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  if (!d) return <div className="pv-empty"><div className="muted">A ler adboard…</div></div>
  const layer = shot?.layers.find((l) => l.id === lid) ?? null
  const pickPanel = (i: number): void => { setPi(i); setSi(0); setLid(null) }
  const place = (board: number, p: number): void => {
    if (d.kind === 'video' || !d.panels[p] || d.panels[p].wide || d.panels[d.boards[board]]?.wide) return
    change((n) => { n.boards[board] = p })
  }
  const swapBoards = (a: number, b: number): void => {
    if (d.kind === 'video' || a === b || d.boards[a] === d.boards[b] || d.panels[d.boards[a]]?.wide || d.panels[d.boards[b]]?.wide) return
    change((n) => { [n.boards[a], n.boards[b]] = [n.boards[b], n.boards[a]] })
  }
  const pickBoard = (board: number): void => {
    if (d.kind === 'video') return
    if (placing) place(board, at)
    else { pickPanel(d.boards[board]); setTab('layers') }
  }
  /** drag a parent layer onto another: the two panels change places on every board */
  const swapPanels = (a: number, b: number): void => {
    if (a === b || d.panels[a].wide || d.panels[b].wide) return
    change((n) => { n.boards = n.boards.map((p) => (p === a ? b : p === b ? a : p)) })
    pickPanel(a)
  }

  const savePng = async (name: string, c: HTMLCanvasElement): Promise<void> => {
    const to = await window.kc.saveFile(name, pngBytes(c.toDataURL('image/png')))
    if (to) notify('ok', 'Guardado em ' + to)
  }
  const exportAll = async (): Promise<void> => {
    await ready(d)
    const c = document.createElement('canvas')
    renderAtlas({ ...d, panels: d.panels.map((p) => ({ ...p, shots: [p.shots[0]] })) }, 0, panelShots(d), c)
    await savePng(`${d.name}_paineis.png`, c)
  }
  /** a PNG made by "export all" (maybe edited outside) back into the panels */
  const importAll = async (): Promise<void> => {
    const [path] = await window.kc.pickFiles(IMG)
    if (!path) return
    try {
      const im = await loadImage(await asDataUrl(path))
      const { frame: [W, H], cells } = atlas(d)
      const kx = im.naturalWidth / W, ky = im.naturalHeight / H
      const srcs = cells.map((r) => {
        const c = document.createElement('canvas')
        c.width = r.w * 2; c.height = r.h * 2
        c.getContext('2d')!.drawImage(im, r.x * kx, r.y * ky, r.w * kx, r.h * ky, 0, 0, c.width, c.height)
        return c.toDataURL('image/png')
      })
      change((n) => n.panels.forEach((p, i) => { p.shots[0].layers = [fillLayer(srcs[i])] }))
    } catch (e) { notify('err', msg(e)) }
  }

  const save = async (): Promise<void> => {
    setBusy(true)
    try {
      const out: Record<string, unknown> = { ...d, source: sourceOf(d) }
      if (d.kind === 'video') {
        if (!d.video && !d.base) throw new Error('Importa primeiro um vídeo.')
        out.frame = videoFrame(d.model)
        await window.kc.abSave(out, [])
      } else {
        await ready(d)
        const { frame, cells } = atlas(d)
        const pngs: string[] = []
        out.video = null
        out.frame = frame
        out.cells = d.panels.map((p, i) => ({
          ...cells[i],
          shots: p.shots.map((s) => { pngs.push(shotCanvas(s, p.wide, cells[i].w, cells[i].h).toDataURL('image/png')); return { secs: d.kind === 'static' ? 5 : s.secs, trans: d.kind === 'static' ? 'none' : s.trans } })
        }))
        out.targets = shown(d).map(({ x, z, uv }) => ({ x, z, uv }))
        await window.kc.abSave(out, pngs)
      }
      forgetThumb(d.name)
      setHist((h) => ({ ...h, saved: d }))
      notify('ok', d.conds.length ? 'Adboard guardado no jogo. Reinicia o Sider para o veres.' : 'Adboard guardado. Sem regras, o jogo não o mostra: junta uma nas opções gerais.')
    } catch (e) { notify('err', msg(e)) } finally { setBusy(false) }
  }
  const close = async (): Promise<void> => {
    if (hist.saved !== d && (hist.at > 0 || (!!initial && !hist.saved)) && !(await askConfirm('Há alterações por guardar. Fechar o editor?', { ok: 'Fechar', danger: true }))) return
    onClose()
  }
  const remove = async (): Promise<void> => {
    if (!(await askConfirm('Apagar este adboard do jogo e da app?', { ok: 'Apagar', danger: true }))) return
    try { await window.kc.abDelete(d.name); onClose() } catch (e) { notify('err', msg(e)) }
  }
  const exportVideo = async (ext: string): Promise<void> => {
    const dir = await window.kc.pickFolder('Pasta onde guardar o vídeo')
    if (!dir) return
    setBusy(true)
    const from = hist.saved ? d.name : d.base
    const to = `${dir}\\${from}.${ext}`
    try { await window.kc.abExportVideo(from, to); notify('ok', 'Guardado em ' + to) } catch (e) { notify('err', msg(e)) } finally { setBusy(false) }
  }

  return (
    <div className="editor">
      <aside className="panel">
        <div className="panel-head">
          <div className="team-title"><b data-notr>{d.label}</b><span className="muted small">{KINDS[d.kind]}</span></div>
          <div className="cat-tabs">
            {([['general', 'Opções gerais'], ['layers', 'Camadas']] as const).map(([id, l]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{l}</button>)}
          </div>
        </div>
        <div className="panel-scroll">
          {tab === 'general' && <General d={d} comps={comps} teams={teams} change={change} canName={!hist.saved && pattern?.source !== 'own'} pickPanel={pickPanel} />}

          {tab === 'layers' && d.kind === 'video' && (
            <div className="layers-panel ab-video">
              <div className="lrow ab-lrow active"><span className="lr-ico"><Icon name="panel" /></span><span className="lr-name">Vídeo</span></div>
              {d.video ? <code className="small" data-notr>{d.video}</code> : <div className="muted small">{d.base ? <><span>Vídeo do adboard de base</span> <span data-notr>{d.base}</span></> : 'Ainda sem vídeo.'}</div>}
              {filmError && <div className="muted small">{filmError}</div>}
              <button className="btn small primary" onClick={async () => { const [f] = await window.kc.pickFiles(VIDEO); if (f) change((n) => { n.video = f }) }}>Importar vídeo…</button>
              {d.video && <button className="btn small ghost" onClick={() => change((n) => { n.video = null })}>Retirar vídeo</button>}
              <hr />
              <div className="muted small">Template com os painéis, no tamanho exato do vídeo, para montares o vídeo num editor.</div>
              <button className="btn small" onClick={() => void savePng(`template_adboard_${d.model}.png`, videoTemplate(d.model))}><span>Descarregar template PNG</span> <span data-notr>{videoFrame(d.model).join('×')}</span></button>
              {(d.base || hist.saved) && (
                <div className="btn-row">
                  <button className="btn small" disabled={busy} onClick={() => void exportVideo('mp4')}>Exportar vídeo (MP4)…</button>
                  <button className="btn small ghost" disabled={busy} title="O ficheiro do jogo, tal como está" onClick={() => void exportVideo('usm')}>Exportar USM…</button>
                </div>
              )}
            </div>
          )}

          {tab === 'layers' && d.kind !== 'video' && (
            <div className="layers-panel">
              <div className="lrows">
                {d.panels.map((p, i) => (
                  <div key={i} className="lrow-wrap" draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/ab-panel', String(i))}
                    onDragOver={(e) => { if (e.dataTransfer.types.includes('text/ab-panel')) e.preventDefault() }}
                    onDrop={(e) => { const from = e.dataTransfer.getData('text/ab-panel'); if (from) { e.preventDefault(); swapPanels(Number(from), i) } }}>
                    <div className={'lrow ab-lrow' + (at === i ? ' active' : '')} onClick={() => pickPanel(i)}>
                      <span className="lr-ico"><Icon name="panel" /></span>
                      <span className="lr-name" data-notr>{p.name}</span>
                      <span className="muted small" title="Placards que mostram este painel" data-notr>{d.boards.filter((b) => b === i).length}×</span>
                    </div>
                    {at === i && shot && (
                      <div className="lrow-body ab-body">
                        {d.kind === 'anim' && <>
                          <div className="slot-tabs">
                            {p.shots.map((_, k) => <button key={k} className={'slot-tab' + (sIdx === k ? ' active' : '')} onClick={() => { setSi(k); setLid(null) }}><span>Imagem</span> <span data-notr>{k + 1}</span></button>)}
                            <button className="slot-tab" title="Junta uma imagem a este painel" onClick={() => { change((n) => { n.panels[i].shots.splice(sIdx + 1, 0, { ...emptyShot(), bg: shot.bg, secs: shot.secs }) }); setSi(sIdx + 1) }}>＋</button>
                            {p.shots.length > 1 && <button className="slot-tab" title="Apaga esta imagem" onClick={() => { change((n) => { n.panels[i].shots.splice(sIdx, 1) }); setSi(Math.max(0, sIdx - 1)) }}>−</button>}
                          </div>
                          <label className="small muted">Duração (s) <input type="number" min={0.5} max={120} step={0.5} value={shot.secs} onChange={(e) => { const v = Math.max(0.5, Number(e.target.value) || 0.5); editShot((s) => { s.secs = v }, 'secs') }} /></label>
                          <select value={shot.trans} aria-label="Transição" onChange={(e) => { const v = e.target.value as Trans; editShot((s) => { s.trans = v }) }}>{TRANS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                        </>}
                        <label className="small muted">Fundo <input type="color" value={shot.bg} onChange={(e) => { const v = e.target.value; editShot((s) => { s.bg = v }, 'bg' + i + sIdx) }} /></label>
                        {[...shot.layers].reverse().map((l) => (
                          <div key={l.id} className={'lrow ab-lrow' + (lid === l.id ? ' active' : '')} onClick={() => setLid(l.id)}>
                            <span className="lr-name" data-notr={l.kind === 'text' || undefined}>{l.kind === 'img' ? 'Imagem' : l.text || '…'}</span>
                            <button className="btn tiny ghost" title="Trazer para a frente" onClick={(e) => { e.stopPropagation(); editShot((s) => { const k = s.layers.findIndex((y) => y.id === l.id); s.layers.push(...s.layers.splice(k, 1)) }) }}>↑</button>
                            <button className="btn tiny ghost danger" title="Apagar camada" onClick={(e) => { e.stopPropagation(); editShot((s) => { s.layers = s.layers.filter((y) => y.id !== l.id) }) }}><Icon name="trash" size={12} /></button>
                          </div>
                        ))}
                        {layer && (
                          <div className="ab-props">
                            {layer.kind === 'text' && <>
                              <input className="search" value={layer.text ?? ''} aria-label="Texto" onChange={(e) => { const v = e.target.value; editLayer(layer.id, (l) => { l.text = v; delete l.auto }, 'text' + layer.id) }} />
                              <select value={layer.font} onChange={(e) => { const v = e.target.value; editLayer(layer.id, (l) => { l.font = v }, '') }} data-notr>{FONTS.map((f) => <option key={f}>{f}</option>)}</select>
                              <input type="color" value={layer.color} aria-label="Cor" onChange={(e) => { const v = e.target.value; editLayer(layer.id, (l) => { l.color = v }, 'color' + layer.id) }} />
                            </>}
                            <label className="small muted">Zoom <input type="range" min={0.1} max={6} step={0.01} value={layer.h} onChange={(e) => { const v = Number(e.target.value); editLayer(layer.id, (l) => { l.h = v }, 'size' + layer.id) }} /></label>
                            <label className="small muted">Rotação <input type="range" min={-180} max={180} step={1} value={layer.rot ?? 0} onChange={(e) => { const v = Number(e.target.value); editLayer(layer.id, (l) => { l.rot = v }, 'rot' + layer.id) }} /></label>
                            <div className="btn-row">
                              <button className="btn small" onClick={() => editLayer(layer.id, (l) => { l.x = 0.5; l.y = 0.5; l.rot = 0 }, '')}>Centrar</button>
                              {layer.kind === 'img' && <button className="btn small" title="A imagem tapa o painel todo" onClick={() => void loadImage(layer.src!).then((im) => editLayer(layer.id, (l) => { l.x = 0.5; l.y = 0.5; l.rot = 0; l.h = Math.max(1, ((p.wide ? PW * 2 : PW) / PH) * (im.naturalHeight / im.naturalWidth)) }, ''))}>Preencher</button>}
                              {layer.kind === 'img' && <button className="btn small" title="A imagem cabe toda no painel" onClick={() => void loadImage(layer.src!).then((im) => editLayer(layer.id, (l) => { l.x = 0.5; l.y = 0.5; l.rot = 0; l.h = Math.min(1, ((p.wide ? PW * 2 : PW) / PH) * (im.naturalHeight / im.naturalWidth)) }, ''))}>Ajustar</button>}
                            </div>
                          </div>
                        )}
                        <div className="btn-row">
                          <button className="btn small" onClick={() => void addImage(false)}>＋ Imagem…</button>
                          <button className="btn small" onClick={() => add({ id: uid(), kind: 'text', x: 0.5, y: 0.5, h: 0.6, text: 'TEXTO', color: '#ffffff', font: 'Arial Black' })}>＋ Texto</button>
                          <button className="btn small" title="Troca tudo o que o painel tem por uma imagem" onClick={() => void addImage(true)}>Importar PNG…</button>
                          <button className="btn small" onClick={() => void savePng(`${d.name}_${p.name}.png`.replace(/ /g, '_'), shotCanvas(shot, p.wide, (p.wide ? PW * 2 : PW) * 2, PH * 2))}>Exportar PNG…</button>
                          <button className="btn small ghost" onClick={() => { editShot((s) => { s.layers = [] }); setLid(null) }}>Limpar</button>
                          {!p.wide && d.panels.length > 1 && <button className="btn small ghost danger" onClick={() => { change((n) => removePanel(n, i)); pickPanel(0) }}>Apagar painel</button>}
                        </div>
                        <div className="muted small">Ctrl+V cola uma imagem copiada da net.</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="btn-row ab-row">
                <button className="btn small" onClick={() => { change((n) => { n.panels.push(newPanel(`Painel ${n.panels.length + 1}`, n.panels.length)) }); pickPanel(d.panels.length) }}>＋ Painel</button>
                <button className="btn small" title="Um PNG com todos os painéis" onClick={() => void exportAll()}>Exportar todos…</button>
                <button className="btn small" title="Volta a pôr um PNG exportado com todos" onClick={() => void importAll()}>Importar todos…</button>
              </div>
            </div>
          )}
        </div>
      </aside>
      <section className="stage">
        <div className="stage-bar">
          {d.kind !== 'video' && <button className={'btn small' + (placing ? ' primary' : '')} title="Com isto ligado, cada clique num placard põe lá o painel escolhido" onClick={() => setPlacing((v) => !v)}>Colocar nos placards</button>}
          <div className="grow" />
          {d.kind === 'video' && <label className="small muted"><input type="checkbox" checked={strip} onChange={(e) => setStrip(e.target.checked)} /> <span>Vídeo a passar</span></label>}
          <button className="btn ghost" disabled={!hist.at} onClick={undo} title="Desfazer (Ctrl+Z)" aria-label="Desfazer"><Icon name="undo" size={16} /></button>
          <button className="btn ghost" disabled={hist.at >= hist.steps.length - 1} onClick={redo} title="Refazer (Ctrl+Y)" aria-label="Refazer"><Icon name="redo" size={16} /></button>
          {pattern?.source === 'own' || hist.saved ? <button className="btn small ghost danger" disabled={busy} onClick={() => void remove()}>Apagar</button> : null}
          <button className="btn small primary" disabled={busy} onClick={() => void save()}>{busy ? 'A criar o vídeo…' : 'Guardar no jogo'}</button>
          <button className="btn small" onClick={() => void close()}>Fechar</button>
        </div>
        <AbPreviewView d={d} sel={at} tick={tick} redraw={redraw} video={film} strip={strip} pick={pickBoard} swap={swapBoards} place={place}>
          {d.kind !== 'video' && panel && shot && (
            <PanelCanvas width={panel.wide ? PW * 2 : PW} name={panel.name} shot={shot} layer={lid} tick={tick} redraw={redraw}
              pick={(id) => { setLid(id); setTab('layers') }}
              move={(id, x, y) => editLayer(id, (l) => { l.x = x; l.y = y }, 'move' + id)}
              zoom={(id, k) => editLayer(id, (l) => { l.h = Math.max(0.1, Math.min(6, l.h * k)) }, 'size' + id)} />
          )}
        </AbPreviewView>
      </section>
    </div>
  )
}

/** the picture being edited: drag its layers, the wheel zooms the selected one */
function PanelCanvas({ width, name, shot, layer, tick, redraw, pick, move, zoom }: {
  width: number; name: string; shot: AbShot; layer: string | null; tick: number; redraw: () => void
  pick: (id: string | null) => void; move: (id: string, x: number, y: number) => void; zoom: (id: string, k: number) => void
}): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null)
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    drawShot(ctx, shot, width, redraw)
    const l = shot.layers.find((x) => x.id === layer)
    const r = l && layerRect(ctx, l, width)
    if (r) { ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.strokeRect(r.x, r.y, r.w, r.h); ctx.setLineDash([]) }
  }, [shot, width, layer, tick, redraw])
  const at = (e: React.PointerEvent): { x: number; y: number } => {
    const b = ref.current!.getBoundingClientRect()
    return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }
  }
  return (
    <figure className="ab-panel" style={{ maxWidth: width > PW ? 900 : 640 }}>
      <canvas ref={ref} width={width} height={PH} style={{ aspectRatio: `${width} / ${PH}` }}
        onPointerDown={(e) => {
          const p = at(e), ctx = ref.current!.getContext('2d')!
          const hit = [...shot.layers].reverse().find((l) => { const r = layerRect(ctx, l, width); return r && p.x * width >= r.x && p.x * width <= r.x + r.w && p.y * PH >= r.y && p.y * PH <= r.y + r.h })
          pick(hit?.id ?? null)
          if (hit) { drag.current = { id: hit.id, dx: p.x - hit.x, dy: p.y - hit.y }; e.currentTarget.setPointerCapture(e.pointerId) }
        }}
        onPointerMove={(e) => { if (drag.current) { const p = at(e); move(drag.current.id, p.x - drag.current.dx, p.y - drag.current.dy) } }}
        onPointerUp={() => { drag.current = null }}
        onWheel={(e) => { if (layer) zoom(layer, e.deltaY < 0 ? 1.06 : 1 / 1.06) }} />
      <figcaption className="muted small" data-notr>{name}</figcaption>
    </figure>
  )
}

function General({ d, comps, teams, change, canName, pickPanel }: {
  d: AbDesign; comps: CompCatalog['comps']; teams: TeamInfo[]; change: (fn: (n: AbDesign) => void, merge?: string) => void; canName: boolean; pickPanel: (i: number) => void
}): JSX.Element {
  const now = counts(d)
  const set = (far: number, goal: number, same: boolean): void => {
    pickPanel(0)
    change((n) => arrange(n, Math.max(1, Math.min(n.central ? FAR - CENTRE.length : FAR, far)), Math.max(1, Math.min(GOAL, goal)), same))
  }
  const add = (compeid: number, hometeamid: number): void => change((n) => { if (!n.conds.some((c) => c.compeid === compeid && c.hometeamid === hometeamid)) n.conds.push({ compeid, hometeamid }) })
  return (
    <div className="layers-panel ab-video">
      <label className="small muted">Nome <input className="search" value={d.label} onChange={(e) => { const v = e.target.value; change((n) => { n.label = v; if (canName) n.name = slug(v) }, 'label') }} /></label>
      {d.kind === 'video' ? (
        d.base ? <div className="muted small"><span>Placards do adboard de base</span> <span data-notr>{d.base}</span></div> : (
          <label className="small muted">Modelo
            <select value={d.model} onChange={(e) => { const v = e.target.value as Model; change((n) => { n.model = v }) }}>{MODELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
        )
      ) : <>
        <label className="small"><input type="checkbox" checked={d.central} onChange={(e) => { const on = e.target.checked; pickPanel(0); change((n) => setCentral(n, on)) }} /> <span>Adboard central (lateral oposta à câmara)</span></label>
        <div className="small muted">Quantos painéis diferentes</div>
        <label className="small muted">Na lateral <input type="number" min={1} max={d.central ? FAR - CENTRE.length : FAR} value={now.far} onChange={(e) => set(Number(e.target.value), now.goal, now.same)} /></label>
        <label className="small"><input type="checkbox" checked={now.same} onChange={(e) => set(now.far, now.same ? 6 : now.goal, e.target.checked)} /> <span>Atrás das balizas usa os mesmos</span></label>
        {!now.same && <label className="small muted">Atrás de cada baliza <input type="number" min={1} max={GOAL} value={now.goal} onChange={(e) => set(now.far, Number(e.target.value), false)} /></label>}
        <div className="muted small">Mudar estes números volta a distribuir os painéis pelos placards. Os painéis com o mesmo nome mantêm o que têm.</div>
        <div className="muted small"><span>Modelo dos placards no jogo</span> <span data-notr>{SOURCE.loop}</span></div>
      </>}
      <hr />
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
