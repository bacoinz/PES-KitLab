import type { StageState } from './useStage'
import type { ViewPrefs } from './useViewPrefs'
import type { useKitRender } from './useKitRender'
import type { Zone2D } from '../select2d'
import type { KitDesign } from '../../model/design'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../../state'
import { KitViewer, LIGHT_PRESETS, ENVS, CAMS, saveCam, resetCams, type CamView } from '../../three/KitViewer'
import { uvWireframe } from '../../compositor/uvmesh'
import { kitTemplate } from '../../compositor/template'
import { TexView, type Tool2D } from '../TexView'
import { Icon, type IconName } from '../icons'
import { RefMenu } from '../ReferencePanel'
import { ReferenceWindow } from '../ReferenceWindow'
import { useRef2, useReferenceInput } from '../reference'
import { layerBox, handleAt, hitLayer, toFrame, dragTo, boxOutline, type DragStart } from '../select2d'
import { Row, Slider, Select, TeamColors, Pop } from '../common'
import { CAM_LABELS } from './consts'
import { useCleanTool } from './cleanTool'
import { uid } from '../../model/design'

export interface ViewportProps {
  stage: StageState; prefs: ViewPrefs; kit: KitDesign; ab: NonNullable<KitDesign['armband']>
  render: ReturnType<typeof useKitRender>; cfg: (key: string, d: number) => number
  openLayer: string | null; setOpenLayer: (id: string | null) => void
  sel: { id: string; z: Zone2D } | null; setSel: (s: { id: string; z: Zone2D } | null) => void
  dims: Record<string, { w: number; h: number }>; teamColors: string[]; onPickColor: (hex: string) => void
}

/** The preview: the 3D view or the 2D texture (with the select / move tools), the colour strip, the reference picture, light and camera buttons. */
export function Viewport({ stage, prefs, kit, ab, render, cfg, openLayer, setOpenLayer, sel, setSel, dims, teamColors, onPickColor }: ViewportProps): JSX.Element {
  const { mode, cam, go, spin, setSpin, longSleeves, camMenu, setCamMenu, devCam, setDevCam, setShot3d } = stage
  const { tex, texV, sharedTexRef, shineMap, reliefMap, sockCover, setDbgTick } = render
  const { showFabric, showStitch, texBg, showTexBg, showMesh, showOutline, tucked, view3d, light, setView3d, setLight, dev } = prefs
  const { project } = useApp()
  const notify = useApp((s) => s.notify)
  const setProject = useApp((s) => s.setProject)
  const [tool, setTool] = useState<Tool2D>('hand')
  // "Remover do kit importado": rectangles drawn on the 2D texture (the Logos tab turns the tool on)
  const cleanOn = useCleanTool((s) => s.active)
  const [draft, setDraft] = useState<[number, number][] | null>(null) // the lasso being drawn
  const lasso = useRef<[number, number][] | null>(null)
  useEffect(() => { if (cleanOn) { setTool('clean'); stage.setMode('2d') } else setTool((t) => (t === 'clean' ? 'hand' : t)) }, [cleanOn]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (cleanOn && kit.base.kind !== 'image') useCleanTool.getState().set(false) }, [cleanOn, kit.base.kind])
  const pickTool = (t: Tool2D): void => { setTool(t); if (t !== 'clean') useCleanTool.getState().set(false) }
  const dragRef = useRef<{ d: DragStart; recorded: boolean } | null>(null)
  // the kit template (KIT Template.png): its parts are where the texture is used, the same for every kit; the 2D view paints the background everywhere else
  const [islands, setIslands] = useState<OffscreenCanvas | null>(null)
  const [tplOutline, setTplOutline] = useState<OffscreenCanvas | null>(null)
  // the 3D model's mesh (UV wireframe) over the texture
  const [meshImg, setMeshImg] = useState<OffscreenCanvas | null>(null)
  const collarId = Number(kit.config.Collar ?? 66), shortsId = Number(kit.config.ShortsModel ?? 1)
  useEffect(() => { if (showMesh) uvWireframe(collarId, shortsId).then(setMeshImg).catch(() => setMeshImg(null)) }, [showMesh, collarId, shortsId])
  useEffect(() => { kitTemplate().then((t) => { setIslands(t?.mask ?? null); setTplOutline(t?.outline ?? null) }) }, [])
  const refImg = useRef2((r) => r.img), refOv = useRef2((r) => r.overlay)
  const reference = useMemo(() => (refImg ? { img: refImg, o: refOv } : null), [refImg, refOv])
  useReferenceInput(useCallback((m: string) => useApp.getState().notify('err', m), []))
  useEffect(() => {
    const h = (e: KeyboardEvent): void => { if (e.key === 'Escape') { setSel(null); useCleanTool.getState().set(false) } }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [setSel])
  return (
        <div className="viewport">
          {mode === '3d'
            ? <KitViewer texture={tex} version={texV} sharedTexture={() => sharedTexRef.current} collar={cfg('Collar', 66)} longSleeves={longSleeves} shortsModel={cfg('ShortsModel', 1)} camera={cam} armband={!!ab.show} tucked={tucked} tight={cfg('TightKit', 1) === 1} kappa={cfg('ShortSleevesModel', 1) === 2} shine={kit.shine ?? 0} shineMap={shineMap} relief={reliefMap} autoRotate={spin} snapshot={setShot3d} light={light} lightPreset={view3d.preset} env={view3d.env} background={view3d.bg || null} hideShorts={view3d.hideShorts} hideSocks={view3d.hideSocks} sockKnit={!!kit.socksFabric && showFabric} sockScale={kit.socksFabric?.scale ?? 100} sockStrength={Math.round(((kit.socksFabric?.opacity ?? 0.1) / 0.1) * 100)} sockMix={kit.socksFabric?.mix ?? 50} sockCover={sockCover} />
            : <TexView reference={reference} tex={tex} version={texV} bg={texBg} showBg={showTexBg} islands={islands} outline={showMesh ? meshImg : showOutline ? tplOutline : null} tool={tool} setTool={pickTool} onPick={onPickColor} onDebug={() => setDbgTick((t) => t + 1)}
              onSelect={(e) => {
                const dimOf = (id: string): { w: number; h: number } | undefined => dims[id]
                if (tool === 'clean') {
                  const cl = (v: number): number => Math.max(0, Math.min(2048, Math.round(v)))
                  if (e.type === 'down') { lasso.current = [[e.x, e.y]]; setDraft([[e.x, e.y]]); return }
                  const pts = lasso.current
                  if (!pts) return
                  if (e.type === 'move') {
                    const l = pts[pts.length - 1]
                    if (Math.hypot(e.x - l[0], e.y - l[1]) >= e.tol * 0.3) { pts.push([e.x, e.y]); setDraft([...pts]) }
                    return
                  }
                  lasso.current = null; setDraft(null)
                  if (pts.length < 3) return
                  const out = pts.map(([x, y]) => [cl(x), cl(y)] as [number, number])
                  const xs = out.map((q) => q[0]), ys = out.map((q) => q[1])
                  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
                  if (x1 - x0 < 6 || y1 - y0 < 6) return
                  setProject((p) => ({ ...p, kits: p.kits.map((k) => (k.slot === kit.slot ? { ...k, base: { ...k.base, cleanRects: [...(k.base.cleanRects ?? []), { id: uid(), name: 'Seleção ' + ((k.base.cleanRects ?? []).length + 1), x0, y0, x1, y1, on: true, pts: out }] } } : k)) }))
                  return
                }
                if (e.type === 'down') {
                  const cur = sel && kit.layers.find((l) => l.id === sel.id)
                  if (cur && sel) {
                    const b = layerBox(cur, dimOf)
                    const h = b && handleAt(b, sel.z, cur, e.x, e.y, e.tol)
                    if (b && h) { const [fx, fy] = toFrame(sel.z, cur, e.x, e.y); dragRef.current = { d: { L: cur, z: sel.z, h, fx, fy, box: b }, recorded: false }; return }
                  }
                  // locked layers (or members of a locked group) can't be picked in the 2D view
                  const hit = hitLayer(kit.layers.filter((l) => !l.locked && !(l.group && kit.layers.find((g) => g.id === l.group)?.locked)), e.x, e.y, dimOf)
                  if (!hit) { setSel(null); return }
                  setSel({ id: hit.L.id, z: hit.z })
                  setOpenLayer(hit.L.id)
                  const b = layerBox(hit.L, dimOf)!
                  const [fx, fy] = toFrame(hit.z, hit.L, e.x, e.y)
                  dragRef.current = { d: { L: hit.L, z: hit.z, h: 'move', fx, fy, box: b }, recorded: false }
                } else if (e.type === 'move' && dragRef.current) {
                  const r = dragRef.current
                  const patch = dragTo(r.d, e.x, e.y, e.shift)
                  // one undo step per drag
                  setProject((p) => ({ ...p, kits: p.kits.map((k) => (k.slot === kit.slot ? { ...k, layers: k.layers.map((x) => (x.id === r.d.L.id ? { ...x, ...patch } : x)) } : k)) }), !r.recorded)
                  r.recorded = true
                } else dragRef.current = null
              }}
              overlay={(g, sc) => {
                if (tool === 'clean') {
                  g.save(); g.lineWidth = 1.5 / sc; g.setLineDash([6 / sc, 4 / sc])
                  const outline = (pts: [number, number][]): void => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke() }
                  for (const r of kit.base.cleanRects ?? []) {
                    g.fillStyle = r.on ? 'rgba(255,60,60,0.28)' : 'rgba(150,150,150,0.12)'; g.strokeStyle = r.on ? '#ff4d4d' : '#999'
                    outline(r.pts && r.pts.length > 2 ? r.pts : [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]])
                  }
                  if (draft) { g.fillStyle = 'rgba(47,191,113,0.25)'; g.strokeStyle = '#2fbf71'; outline(draft) }
                  g.restore()
                  return
                }
                const L = sel && kit.layers.find((l) => l.id === sel.id)
                if (!L || !sel || tool !== 'select') return
                const b = layerBox(L, (id) => dims[id])
                if (!b) return
                const o = boxOutline(b, sel.z, L)
                g.save()
                g.lineWidth = 1.5 / sc
                g.strokeStyle = '#2fbf71'
                g.setLineDash([6 / sc, 4 / sc])
                g.beginPath(); o.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke()
                g.setLineDash([])
                const top: [number, number] = [(o.pts[0][0] + o.pts[1][0]) / 2, (o.pts[0][1] + o.pts[1][1]) / 2]
                g.beginPath(); g.moveTo(...top); g.lineTo(...o.rot); g.stroke()
                g.fillStyle = '#fff'
                const hs = 9 / sc
                for (const [x, y] of o.pts) { g.fillRect(x - hs / 2, y - hs / 2, hs, hs); g.strokeRect(x - hs / 2, y - hs / 2, hs, hs) }
                g.beginPath(); g.arc(o.rot[0], o.rot[1], hs * 0.6, 0, Math.PI * 2); g.fill(); g.stroke()
                g.restore()
              }} />}
          {cleanOn && mode === '2d' && (
            <div className="clean-banner">
              <span>Faça a sua seleção onde quer remover, à mão livre à volta do que quer tirar. Pode fazer quantas seleções quiser: cada seleção é uma parte removida.</span>
              <button className="btn small primary" onClick={() => useCleanTool.getState().set(false)}>Concluir</button>
            </div>
          )}
          <TeamColors colors={teamColors} />
          <ReferenceWindow picking={mode === '2d' && tool === 'picker'} onPick={onPickColor} />
          <div className="view-tools">
            <Pop iconOnly icon="image" title="Imagem de referência: carregar de um ficheiro ou de um endereço da net, mostrar / esconder">{() => <RefMenu />}</Pop>
            {mode === '3d' && (
              <Pop iconOnly icon="sun" title="Luz, ambiente e fundo da pré-visualização">
                {() => (
                  <div className="pop-body">
                  <Row label="Luz"><Select value={view3d.preset} options={LIGHT_PRESETS} onChange={(preset) => setView3d({ preset })} /></Row>
                  <Row label="Intensidade"><Slider value={light} min={0} max={100} onChange={(v) => setLight(v)} /></Row>
                  <Row label="Ambiente"><Select value={view3d.env} options={ENVS} onChange={(env) => setView3d({ env })} /></Row>
                  <Row label="Fundo"><Select value={view3d.bg} options={[['', 'Escuro (da app)'], ['#2a2d36', 'Cinzento escuro'], ['#8a8d95', 'Cinzento'], ['#e9e9ec', 'Claro'], ['#ffffff', 'Branco'], ['#2f6b3a', 'Relva']]} onChange={(bg) => setView3d({ bg })} /></Row>
                    <div className="muted small">Só muda a pré-visualização; o jogo usa a sua própria luz.</div>
                  </div>
                )}
              </Pop>
            )}
          </div>
          {mode === '3d' && (
            <div className="cam-buttons">
              {([['all', 'Kit completo', 'kit'], ['front', 'Camisola (frente)', 'base'], ['back', 'Camisola (costas)', 'back'], ['sleeve', 'Mangas', 'sleeves'], ['collar', 'Gola', 'collar'], ['shorts', 'Calções', 'shorts'], ['socks', 'Meias', 'sock']] as [CamView, string, IconName][]).map(([v, label, ic]) => <button key={v} className={'icon-cam' + (cam.view === v ? ' active' : '')} title={label} onClick={() => { setSpin(false); go(v, true) }}><Icon name={ic} size={18} /></button>)}
              <span className="cam-sep" />
              <button className={'icon-cam' + (camMenu ? ' active' : '')} title="Câmara: mais vistas, rodar, luz e imagem" onClick={() => setCamMenu(!camMenu)}><Icon name="camera" size={18} /></button>
            </div>
          )}
          {mode === '3d' && camMenu && (
            <div className="cam-buttons cam-buttons-2">
              {([['threeL', '¾ esquerda', 'rotL'], ['side', 'Lado esquerdo', 'sideL'], ['threeBack', '¾ costas', 'back'], ['sideR', 'Lado direito', 'sideR'], ['threeR', '¾ direita', 'rotR']] as [CamView, string, IconName][]).map(([v, label, ic]) => <button key={v} className={'icon-cam' + (cam.view === v ? ' active' : '')} title={label} onClick={() => { setSpin(false); go(v, true) }}><Icon name={ic} size={18} /></button>)}
              <button className={'icon-cam' + (spin ? ' active' : '')} title="Rodar o equipamento sem parar" onClick={() => setSpin(!spin)}><Icon name="spin" size={18} /></button>
              {dev && (
                <Pop iconOnly icon="gear" title="Desenvolvedor: guardar vistas 3D" align="right">
                  {() => (
                    <div className="pop-body">
                      <div className="muted small">Põe a câmara como queres (arrasta e usa a roda), escolhe o preset e guarda. Fica a valer neste computador.</div>
                      <Row label="Preset"><Select value={devCam} options={(Object.keys(CAMS) as CamView[]).map((k) => [k, CAM_LABELS[k]] as [string, string])} onChange={(v) => setDevCam(v as CamView)} /></Row>
                      <div className="btn-row">
                        <button className="btn small primary" onClick={() => {
                          const v = (window as unknown as { __kcGetView?: () => [[number, number, number], [number, number, number]] | null }).__kcGetView?.()
                          if (!v) { notify('err', 'Abre a vista 3D primeiro'); return }
                          saveCam(devCam, v[0], v[1]); notify('ok', 'Vista guardada: ' + CAM_LABELS[devCam])
                        }}>Guardar a vista atual</button>
                        <button className="btn small" onClick={() => { setSpin(false); go(devCam, true) }}>Ver o preset</button>
                      </div>
                      <div className="btn-row">
                        <button className="btn small" onClick={() => { void navigator.clipboard.writeText(JSON.stringify(CAMS)); notify('ok', 'Vistas copiadas (JSON)') }}>Copiar todas (JSON)</button>
                        <button className="btn small ghost" onClick={() => { resetCams(); go(devCam, true); notify('ok', 'Vistas repostas') }}>Repor predefinidas</button>
                      </div>
                    </div>
                  )}
                </Pop>
              )}
            </div>
          )}
        </div>
  )
}
