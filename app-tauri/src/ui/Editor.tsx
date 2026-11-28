import { askConfirm, askPrompt } from './dialogs'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useApp, assetFromFile, MAX_LOGO, rawAssetFromFile, previewAssetFromFile, PRESET_TEAM, USER_TPL_TEAM, LAYERSET_TEAM, stepTime } from '../state'
import type { PanelStyle, TextPlacement, PanelKind, KitDesign, OverlayLayer, Asset, LogoPlacement, Fill, PatternSpec, FabricLayer, Logos } from '../model/design'
import { describeStep } from './history'
import { PANEL_STYLES, SLOT_LABEL, ALL_SLOTS, uid, defaultDesign, contrastOn, slotOrder, solid, fillMain, normalizeGroups, dropLayer, migrateKit, LOGO_SIZES, NUMBER_DEFAULTS, FABRIC_COLLAR, FABRIC_SLEEVE, COLLAR_FABRIC, CUFF_FABRIC, FABRIC_CUFF, SOCK_LAYER_FABRIC, HEM_STITCH, SHORTS_HEM_STITCH, MID_STITCH, STITCH_DEFAULT, mergeLogos, copyNumbers, groupColors, swapGroupColor, resolveGroups, kitAssetIds, RAGLAN_DEFAULT } from '../model/design'
import { TEMPLATES, applyTemplate, applyTpl } from '../model/templates'
import { PatternGenPanel } from './PatternGenPanel'
import { VariantsPanel } from './VariantsPanel'
import { TORSO_PATTERNS, SHORTS_PATTERNS, TEXTURES, STROKES } from '../compositor/patterns'
import { composeKit, composeLive, composeShine, composeRelief, composeSockCover, onStaleRender, composeLiveShared, COLLAR_DESIGNS, collarParams, collarDefaults, raglanBend, maskable } from '../compositor/compose'
import { decorationOverlay, type GlyphAtlas } from '../compositor/decorate'
import { loadAtlases } from '../compositor/atlases'
import { FABRICS, LAYER_FABRICS, EMBROIDERIES } from '../compositor/fabric'
import { palette, loadAsset, rgbaToCanvas, canvasToDataUrl, canvas, imgW, imgH } from '../compositor/images'
import { registerFont, findBoxes } from '../compositor/numbers'
import { addUserFont } from '../fonts'
import { KitViewer, LIGHT_PRESETS, ENVS, CAMS, readLight, saveCam, resetCams, type CamView, type LightPreset, type EnvKind } from '../three/KitViewer'
import { uvWireframe } from '../compositor/uvmesh'
import { kitTemplate } from '../compositor/template'
import { TexView, type Tool2D } from './TexView'
import { Icon, type IconName } from './icons'
import { VectorEditor } from './VectorEditor'
import { DESIGNS, designDef, dp } from '../compositor/designs'
import { Swatch, ColorCtx, type NamedColor } from './ColorPicker'
import { registerHandlers } from './shortcuts'
import { exportKitlab, parseKitlab, usePendingKitlab, type ParsedKitlab } from '../kitlab'
import { KitlabImportModal } from './KitlabImportModal'
import { LayerSetPicker, instantiateSet } from './LayerSets'
import { ContrastPanel } from './ContrastPanel'
import { ReferencePanel, RefMenu } from './ReferencePanel'
import { uvToUnit, vectorizeMask, vectorLayerFrom } from '../analyze'
import { ReferenceWindow } from './ReferenceWindow'
import { useRef2, useReferenceInput } from './reference'
import { nudgeLayer, resizeLayer, rotateLayer, reorderLayer, duplicateLayer } from './layerKeys'
import { layerBox, handleAt, hitLayer, toFrame, dragTo, boxOutline, type Zone2D, type DragStart } from './select2d'
import { Section, Row, ColorInput, Slider, Select, AssetPicker, pickColorTarget, TeamColors, Pop, MenuList, Sub, type MenuItem } from './common'
import { FillRow } from './FillInput'
import { Flyout, PreviewGrid, ThumbButton, CatGrid, type PreviewItem, type CatItem } from './Picker'
import { kitPreview3d, templatePreview, patternPreview, texturePreview, shapePreview, collarPreview, shortsPreview, shirtModelPreview, fabricPreview, numberSetPreview } from '../previews'
import type { NumberSet } from '@shared/ipc'
import type { PartNumSpec } from '../model/design'
import { type Tab, TAB_ICONS, TAB_SHORT, TABS, CLEAN_AREAS, SHAPES, STRIPED, DESIGN_CAT, SHAPE_CAT, PANEL_LABEL, type FixedRow, PANELS, SHIRT_MODELS, CUFF_STYLES, ZONES, PATTERN_LISTS, RECOLOR_PARTS, type Fly, KC_DRAG, CAM_LABELS, COLLAR_SHAPES, TEXT_PLACEMENTS, FRONT_Y, ROT_SNAPS, type ListKey } from './editor/consts'
import { catRank, graphicCat, layerLabel, readWidth, partPalettes, partSpec, newLogo, designCols, panelLabel } from './editor/helpers'
import type { TabCtx } from './editor/ctx'
import { OriginTab } from './editor/OriginTab'
import { LogosTab } from './editor/LogosTab'
import { NumbersTab } from './editor/NumbersTab'
import { ArmbandTab } from './editor/ArmbandTab'
import { LayerEditor } from './editor/LayerEditor'
import { LogoShineCtx, TextureRow, EMB_DEFAULTS, LogoBlock, FontSelect, FontPicker, Chip, Toggle, BlendSelect, ZonePicker, StitchEditor, ShineRow, patternMask } from './editor/parts'

let layerClipboard: { layers: OverlayLayer[]; assets: Record<string, Asset> } | null = null
/** Right-click copy of a logo / sponsor (its image, colours, size and place), also between kits and teams. */
let logoClipboard: { lp: LogoPlacement; asset?: Asset } | null = null


export function Editor(): JSX.Element {
  const { project, savedProject, activeSlot, setActiveSlot, updateKit, setProject, undo, redo, past, future, notify, saveProject, discardAll, setView } = useApp()
  const jumpHistory = useApp((s) => s.jumpHistory)
  const [licence, setLicence] = useState<string | null>(null)
  useEffect(() => { setLicence(null); if (project && project.teamId >= 0) window.kc.licenceHint(project.teamId).then(setLicence).catch(() => undefined) }, [project?.teamId])
  const [histOpen, setHistOpen] = useState(false)
  useEffect(() => {
    if (!histOpen) return
    const close = (): void => setHistOpen(false)
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [histOpen])
  // the GPU compositor renders into one shared canvas; `texV` bumps on every new frame
  const [tex, setTex] = useState<HTMLCanvasElement | null>(null)
  const [texV, setTexV] = useState(0)
  const [overlay, setOverlay] = useState<{ key: string; img: OffscreenCanvas } | undefined>(undefined)
  const [atlases, setAtlases] = useState<Record<string, GlyphAtlas | undefined>>({})
  const [showNames, setShowNames] = useState(() => { try { return localStorage.getItem('kc.showNames') !== '0' } catch { return true } })
  const [sampleName, setSampleName] = useState(() => { try { return localStorage.getItem('kc.sampleName') ?? 'JOGADOR' } catch { return 'JOGADOR' } })
  const [sampleNum, setSampleNum] = useState(() => { try { return localStorage.getItem('kc.sampleNum') ?? '10' } catch { return '10' } })
  const [mode, setMode] = useState<'3d' | '2d'>('3d')
  const [cam, setCam] = useState<{ view: CamView; n: number }>({ view: 'front', n: 0 })
  const [spin, setSpin] = useState(false)
  // 3D view settings (kept between sessions)
  const ls = (k: string, d: string): string => { try { return localStorage.getItem(k) ?? d } catch { return d } }
  const [view3d, setView3dState] = useState(() => ({ preset: ls('kc.v3.preset', 'hdri') as LightPreset, env: ls('kc.v3.env', 'room') as EnvKind, bg: ls('kc.v3.bg', ''), hideShorts: ls('kc.v3.hs', '0') === '1', hideSocks: ls('kc.v3.hk', '0') === '1', sockKnit: ls('kc.v3.sk', '1') === '1', sockScale: Number(ls('kc.v3.ss', '100')), sockStrength: Number(ls('kc.v3.sg', '100')), sockMix: Number(ls('kc.v3.sm', '100')) }))
  const setView3d = (patch: Partial<typeof view3d>): void => setView3dState((v) => {
    const n = { ...v, ...patch }
    try { localStorage.setItem('kc.v3.preset', n.preset); localStorage.setItem('kc.v3.env', n.env); localStorage.setItem('kc.v3.bg', n.bg); localStorage.setItem('kc.v3.hs', n.hideShorts ? '1' : '0'); localStorage.setItem('kc.v3.hk', n.hideSocks ? '1' : '0'); localStorage.setItem('kc.v3.sk', n.sockKnit ? '1' : '0'); localStorage.setItem('kc.v3.ss', String(n.sockScale)); localStorage.setItem('kc.v3.sg', String(n.sockStrength)); localStorage.setItem('kc.v3.sm', String(n.sockMix)) } catch { /* ignore */ }
    return n
  })
  const [savedFlash, setSavedFlash] = useState(false)
  const [camMenu, setCamMenu] = useState(false)
  // developer tool (Settings): save the camera as one of the preset views
  const [dev] = useState(() => { try { return localStorage.getItem('kc.dev') === '1' } catch { return false } })
  const [devCam, setDevCam] = useState<CamView>('front')
  const [light, setLight] = useState(readLight)
  const shot3d = useRef<(() => Promise<Blob | null>) | null>(null)
  const setShot3d = useCallback((f: () => Promise<Blob | null>) => { shot3d.current = f }, [])
  const [longSleeves, setLongSleeves] = useState(false)
  const [busy, setBusy] = useState(false)
  const [collars, setCollars] = useState<number[]>([])
  const [numberSets, setNumberSets] = useState<NumberSet[]>([])
  const [partPal, setPartPal] = useState<Record<string, string[]>>({})
  const [openLayer, setOpenLayer] = useState<string | null>(null)
  const dragId = useRef<string | null>(null)
  const [vecEdit, setVecEdit] = useState<string | null>(null) // vector layer open in the editor
  const [texPick, setTexPick] = useState<{ kind: 'patterns' | 'graphics'; part: 'torso' | 'shorts' | 'socks'; category?: string; replace?: string } | null>(null)
  const [collarShape, setCollarShape] = useState('')
  const [designPick, setDesignPick] = useState<string | null>(null) // design layer whose design is being chosen
  // right-click menu of the layer list (copy / paste layers, also from one kit to another)
  const [userTpl, setUserTpl] = useState<{ id: string; name: string; date: string; kit: KitDesign; assets: Record<string, Asset> }[] | null>(null) // open = side panel shown
  const [tplImgs, setTplImgs] = useState<{ path: string; name: string; category: string }[]>([])
  const loadUserTpls = (): void => {
    window.kc.listTemplateImages().then(setTplImgs).catch(() => setTplImgs([]))
    window.kc.listUserTemplates().then((l) => setUserTpl(l.map((j) => { try { return JSON.parse(j) } catch { return null } }).filter(Boolean).sort((a, b) => String(b.date).localeCompare(String(a.date))))).catch(() => setUserTpl([])) }
  const [ctx, setCtx] = useState<{ x: number; y: number; layer?: string; part: 'torso' | 'shorts' | 'socks' } | null>(null)
  const [copyColors, setCopyColors] = useState(false)
  const [logoCtx, setLogoCtx] = useState<{ x: number; y: number; lp: LogoPlacement; set: (n: LogoPlacement) => void; key?: 'sponsors' | 'backSponsors' | 'sleeveBadges' | 'shortsSponsors' | 'socksSponsors'; i?: number } | null>(null)
  useEffect(() => {
    if (!logoCtx) return
    const close = (): void => setLogoCtx(null)
    window.addEventListener('pointerdown', close); window.addEventListener('blur', close)
    return () => { window.removeEventListener('pointerdown', close); window.removeEventListener('blur', close) }
  }, [logoCtx])
  useEffect(() => {
    if (!ctx) return
    const close = (): void => setCtx(null)
    window.addEventListener('pointerdown', close)
    window.addEventListener('blur', close)
    return () => { window.removeEventListener('pointerdown', close); window.removeEventListener('blur', close) }
  }, [ctx])
  type TexItem = { path: string; name: string; category: string }
  const [texLib, setTexLib] = useState<{ root: string; items: TexItem[]; categories: string[] }>({ root: '', items: [], categories: [] })
  useEffect(() => {
    if (!texPick) return
    const load = (): void => { window.kc.listTextures(texPick.kind).then(setTexLib).catch(() => undefined) }
    load()
    window.addEventListener('kc:library', load)
    return () => window.removeEventListener('kc:library', load)
  }, [texPick?.kind]) // eslint-disable-line react-hooks/exhaustive-deps
  // free drawing: the stroke being drawn (committed as one undo step on release)
  const [brushErase, setBrushErase] = useState(false)
  const strokeRef = useRef<{ id: string; pts: number[]; w: number; color: string } | null>(null)
  const [, setStrokeTick] = useState(0)
  const [fly, setFly] = useState<Fly | null>(null)
  // only one side panel at a time
  useEffect(() => { if (fly) { setTexPick(null); setDesignPick(null) } }, [fly])
  useEffect(() => { if (texPick) { setFly(null); setDesignPick(null) } }, [texPick])
  useEffect(() => { if (designPick) { setFly(null); setTexPick(null) } }, [designPick])
  const [tab, setTab] = useState<Tab>('shirt')
  const [kitlabFile, setKitlabFile] = useState<ParsedKitlab | null>(null)
  const [setsOpen, setSetsOpen] = useState(false)
  // a .kitlab chosen on a team card in the Teams screen
  const pendingKitlab = usePendingKitlab((s) => s.file)
  useEffect(() => { if (pendingKitlab && project) { setKitlabFile(pendingKitlab); usePendingKitlab.getState().set(null) } }, [pendingKitlab, project]) // eslint-disable-line react-hooks/exhaustive-deps
  const refImg = useRef2((r) => r.img), refOv = useRef2((r) => r.overlay)
  const reference = useMemo(() => (refImg ? { img: refImg, o: refOv } : null), [refImg, refOv])
  useReferenceInput(useCallback((m: string) => useApp.getState().notify('err', m), []))
  const [width, setWidth] = useState(readWidth)
  useEffect(() => { document.documentElement.style.setProperty('--sidebar-w', width + 'px') }, [width])
  const [tucked, setTucked] = useState(() => { try { return localStorage.getItem('kc.tucked') === '1' } catch { return false } })
  const teams = useApp((st) => st.teams)
  const settings = useApp((st) => st.settings)
  const [texBg, setTexBg] = useState(() => { try { return localStorage.getItem('kc.texBg') ?? '#1b1e25' } catch { return '#1b1e25' } })
  const [showTexBg, setShowTexBg] = useState(() => { try { return localStorage.getItem('kc.showTexBg') !== '0' } catch { return true } })
  // fabric textures in the preview (the 3D uses the same texture; export always has them)
  const [showFabric, setShowFabric] = useState(() => { try { return localStorage.getItem('kc.showFabric') !== '0' } catch { return true } })
  const [showStitch, setShowStitch] = useState(() => { try { return localStorage.getItem('kc.showStitch') !== '0' } catch { return true } })
  const canvas2d = useRef<HTMLCanvasElement>(null)
  const kit = project?.kits.find((k) => k.slot === activeSlot) ?? project?.kits[0]
  const assets = useMemo(() => project?.assets ?? {}, [project?.assets])
  const go = useCallback((view: CamView, force = false) => setCam((c) => (c.view === view && !force ? c : { view, n: c.n + 1 })), [])
  const at = (view: CamView) => (e: React.PointerEvent): void => { e.stopPropagation(); go(view) }

  useEffect(() => {
    window.kc.listCollars().then(setCollars).catch(() => setCollars([]))
    window.kc.listNumberSets().then(setNumberSets).catch(() => setNumberSets([]))
  }, [])

  // GPU render, at most once per animation frame (cached masks make colour/position edits a few ms)
  const renderSeq = useRef(0)
  const sharedTexRef = useRef<WebGLTexture | null>(null)
  // stitching kept while a slider moved: draw again once it stops
  const [staleTick, setStaleTick] = useState(0)
  const [dbgTick, setDbgTick] = useState(0) // debug paint changed
  useEffect(() => { onStaleRender(() => setStaleTick((v) => v + 1)); return () => onStaleRender(null) }, [])
  const live = mode === '3d' && showNames ? overlay : undefined
  useEffect(() => {
    if (!kit || !project) return
    const seq = ++renderSeq.current
    const raf = requestAnimationFrame(() => {
      const o = { overlay: live, skipFabric: !showFabric, skipStitch: !showStitch }
      // 3D: drawn straight into the 3D view's WebGL context (no copy of the texture); 2D: the compositor's own canvas
      const draw = mode === '3d'
        ? composeLiveShared(kit, project.assets, o).then(async (t) => { if (t) { sharedTexRef.current = t; return null } return composeLive(kit, project.assets, o) })
        : composeLive(kit, project.assets, o)
      draw
        .then((c) => { if (seq === renderSeq.current) { if (c) setTex(c); setTexV((v) => v + 1) } })
        .catch((e) => notify('err', 'Erro a desenhar: ' + e))
    })
    return () => cancelAnimationFrame(raf)
  }, [kit, project, notify, live, showFabric, showStitch, staleTick, mode, dbgTick])

  const numKey = kit ? JSON.stringify([project?.teamId, kit.slot, kit.numbers]) : ''
  useEffect(() => {
    if (!kit || !project) return
    let alive = true
    // wait until a slider / colour drag settles: building the atlases is the slow part of the number preview
    const t = setTimeout(() => { loadAtlases(project.teamId, kit.slot, kit.numbers, project.assets).then((a) => { if (alive) setAtlases(a) }).catch(() => setAtlases({})) }, 250)
    return () => { alive = false; clearTimeout(t) }
  }, [numKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // preview name / numbers: a transparent overlay, rebuilt only when they change
  const ovSeq = useRef(0)
  useEffect(() => {
    try { localStorage.setItem('kc.showNames', showNames ? '1' : '0'); localStorage.setItem('kc.sampleName', sampleName); localStorage.setItem('kc.sampleNum', sampleNum) } catch { /* ignore */ }
    if (!showNames || !kit) { setOverlay(undefined); return }
    setOverlay({ key: 'deco:' + ++ovSeq.current, img: decorationOverlay({ back: atlases.back, leg: atlases.leg, name: atlases.name, config: kit.config, playerName: sampleName, number: sampleNum, nameBelow: kit.numbers.nameBelow }) })
  }, [atlases, showNames, sampleName, sampleNum, kit?.config, kit?.numbers.nameBelow]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    try { localStorage.setItem('kc.texBg', texBg); localStorage.setItem('kc.showTexBg', showTexBg ? '1' : '0') } catch { /* ignore */ }
  }, [texBg, showTexBg])

  // keyboard shortcuts of the editor (catalogue in ui/shortcuts.ts); the handlers are filled in on every render, below
  const kbd = useRef<Record<string, () => boolean | void>>({})
  useEffect(() => registerHandlers((id) => (id === 'view.toggle' ? () => setMode((m) => (m === '3d' ? '2d' : '3d')) : kbd.current[id])), [])
  const [tool, setTool] = useState<Tool2D>('hand')
  // 2D select / transform tool
  const [sel, setSel] = useState<{ id: string; z: Zone2D } | null>(null)
  const dragRef = useRef<{ d: DragStart; recorded: boolean } | null>(null)
  const [dims, setDims] = useState<Record<string, { w: number; h: number }>>({})
  useEffect(() => {
    for (const L of kit?.layers ?? []) {
      const a = L.assetId && project?.assets[L.assetId]
      if (L.kind !== 'image' || !a || dims[a.id]) continue
      loadAsset(a).then((b) => setDims((d) => ({ ...d, [a.id]: { w: b.width, h: b.height } }))).catch(() => undefined)
    }
  }, [kit?.layers, project?.assets]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const h = (e: KeyboardEvent): void => { if (e.key === 'Escape') setSel(null) }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  const [nsQ, setNsQ] = useState('')
  const [favOnly, setFavOnly] = useState(false)
  const [favs, setFavs] = useState<string[]>([])
  useEffect(() => { window.kc.getSettings().then((s) => setFavs(((s as unknown as { favNumberSets?: string[] }).favNumberSets) ?? [])).catch(() => undefined) }, [])
  const toggleFav = (id: string): void => {
    const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id]
    setFavs(next)
    window.kc.saveSettings({ favNumberSets: next } as never).catch(() => undefined)
  }
  const onPickColor = useCallback((hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => undefined)
    notify('ok', pickColorTarget(hex) ? `Cor ${hex} aplicada ao último campo de cor` : `Cor ${hex} copiada — clica num campo de cor para a usar`)
  }, [notify])
  // every colour already used by the team's kits, offered as swatches by all colour fields
  const teamColors = useMemo(() => {
    const set = new Set<string>()
    const walk = (v: unknown): void => {
      if (typeof v === 'string') { if (/^#[0-9a-f]{6}$/i.test(v)) set.add(v.toLowerCase()) }
      else if (Array.isArray(v)) v.forEach(walk)
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'dataUrl') walk(x)
    }
    for (const k of project?.kits ?? []) walk([k.colors, k.fills, k.collar, k.cuffs, k.layers, k.armband, k.numbers])
    return [...set].slice(0, 40)
  }, [project?.kits])

  // shininess map for the 3D preview (only when some layer has its own shininess; refreshed once edits settle)
  const [shineMap, setShineMap] = useState<{ width: number; height: number; data: Uint8Array } | null>(null)
  useEffect(() => {
    if (!kit || !project || mode !== '3d') return
    let alive = true
    const t = setTimeout(() => {
      // the preview name / numbers, one image per part, when they have their own shininess
      const decos = kit.numberShine && showNames ? (['back', 'name', 'chest', 'leg'] as const).map((part) => ({ part, key: part + JSON.stringify([kit.config, sampleName, sampleNum, kit.numbers.nameBelow, Object.keys(atlases)]), img: decorationOverlay({ back: atlases.back, leg: atlases.leg, name: atlases.name, config: kit.config, playerName: sampleName, number: sampleNum, nameBelow: kit.numbers.nameBelow, only: part }) })) : []
      composeShine(kit, project.assets, 512, decos).then((m) => { if (alive) setShineMap(m) }).catch(() => undefined)
    }, 700)
    return () => { alive = false; clearTimeout(t) }
  }, [kit, project, mode, atlases, showNames, sampleName, sampleNum]) // eslint-disable-line react-hooks/exhaustive-deps

  // relief (seams / outlines that stand out) for the 3D preview; null when nothing has relief
  const [reliefMap, setReliefMap] = useState<OffscreenCanvas | null>(null)
  useEffect(() => {
    if (!kit || !project || mode !== '3d') return
    let alive = true
    const t = setTimeout(() => { (showStitch ? composeRelief(kit, project.assets) : Promise.resolve(null)).then((m) => { if (alive) setReliefMap(m) }).catch(() => undefined) }, 700)
    return () => { alive = false; clearTimeout(t) }
  }, [kit, project, mode, showStitch])

  // what the sock layers cover: the sock relief in 3D belongs to the sock base only
  const [sockCover, setSockCover] = useState<OffscreenCanvas | null>(null)
  useEffect(() => {
    if (!kit || !project || mode !== '3d' || !kit.socksFabric) { setSockCover(null); return }
    let alive = true
    const t = setTimeout(() => { composeSockCover(kit, project.assets).then((m) => { if (alive) setSockCover(m) }).catch(() => undefined) }, 700)
    return () => { alive = false; clearTimeout(t) }
  }, [kit, project, mode])

  // small copy for the collar / shorts picker previews (refreshed once edits settle)
  const [smallTex, setSmallTex] = useState<OffscreenCanvas | null>(null)
  useEffect(() => {
    if (!kit || !project) return
    let alive = true
    // drawn on its own (the 3D view's texture is not a canvas)
    const t = setTimeout(() => { composeKit(kit, project.assets, { size: 512 }).then((c) => { if (alive) setSmallTex(c) }).catch(() => undefined) }, 700)
    return () => { alive = false; clearTimeout(t) }
  }, [kit, project])

  // UV islands of the models the 3D view uses: the 2D view paints the background everywhere else
  // the kit template (KIT Template.png): its parts are where the texture is used; the same for every kit
  const [islands, setIslands] = useState<OffscreenCanvas | null>(null)
  const [tplOutline, setTplOutline] = useState<OffscreenCanvas | null>(null)
  const [showOutline] = useState(() => { try { return localStorage.getItem('kc.tplOutline') === '1' } catch { return false } })
  // the 3D model's mesh (UV wireframe) over the texture
  const [showMesh, setShowMesh] = useState(() => { try { return localStorage.getItem('kc.mesh3d') === '1' } catch { return false } })
  const [meshImg, setMeshImg] = useState<OffscreenCanvas | null>(null)
  const collarId = Number(kit?.config.Collar ?? 66), shortsId = Number(kit?.config.ShortsModel ?? 1)
  useEffect(() => { if (showMesh) uvWireframe(collarId, shortsId).then(setMeshImg).catch(() => setMeshImg(null)) }, [showMesh, collarId, shortsId])
  useEffect(() => { kitTemplate().then((t) => { setIslands(t?.mask ?? null); setTplOutline(t?.outline ?? null) }) }, [])

  const baseId = kit?.base.kind === 'image' ? kit.base.imageAssetId : undefined
  useEffect(() => {
    setPartPal({})
    if (!baseId || !project?.assets[baseId]) return
    loadAsset(project.assets[baseId]).then((b) => setPartPal(partPalettes(b)))
  }, [baseId, project?.assets])

  const startDrag = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const x0 = e.clientX, w0 = width
    let last = w0
    const move = (ev: MouseEvent): void => { last = Math.max(360, Math.min(900, w0 + ev.clientX - x0)); setWidth(last) }
    const up = (): void => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
      try { localStorage.setItem('kc.sidebar', String(last)) } catch { /* ignore */ }
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }, [width])

  if (!project || !kit) return <div className="pad">Nenhum projeto aberto.</div>

  const up = (fn: (k: KitDesign) => KitDesign): void => updateKit(kit.slot, fn)
  const addAsset = (a: Asset): void => setProject((p) => ({ ...p, assets: { ...p.assets, [a.id]: a } }), false)
  const setLayer = (id: string, fn: (l: OverlayLayer) => OverlayLayer): void => up((k) => ({ ...k, layers: k.layers.map((x) => (x.id === id ? fn(x) : x)) }))
  {
    // the layer the keys act on: the one selected on the 2D view, else the open one in the list
    const cur = (sel?.id ?? openLayer) ? kit.layers.find((l) => l.id === (sel?.id ?? openLayer)) : undefined
    const onLayer = (fn: (L: OverlayLayer) => boolean | void, edits = true) => (): boolean | void => { if (!cur || (edits && cur.locked)) return false; return fn(cur) }
    const nudge = (dx: number, dy: number) => onLayer((L) => { const p = nudgeLayer(L, dx, dy, (id) => dims[id]); if (!p) return false; setLayer(L.id, (x) => ({ ...x, ...p })) })
    const goTab = (i: number): void => { const [t, , view] = TABS[(i + TABS.length) % TABS.length]; setTab(t); go(view); setFly(null) }
    const tabAt = TABS.findIndex(([t]) => t === tab)
    const k: Record<string, () => boolean | void> = {
      'ref.toggle': () => { const r = useRef2.getState(); if (!r.url) return false; r.setWin({ open: !r.win.open, min: false }) },
      'tab.prev': () => goTab(tabAt - 1),
      'tab.next': () => goTab(tabAt + 1),
      'layer.left': nudge(-1, 0), 'layer.right': nudge(1, 0), 'layer.up': nudge(0, -1), 'layer.down': nudge(0, 1),
      'layer.left10': nudge(-10, 0), 'layer.right10': nudge(10, 0), 'layer.up10': nudge(0, -10), 'layer.down10': nudge(0, 10),
      'layer.forward': onLayer((L) => { const r = reorderLayer(kit.layers, L.id, 1); if (!r) return false; up((x) => ({ ...x, layers: r })) }),
      'layer.backward': onLayer((L) => { const r = reorderLayer(kit.layers, L.id, -1); if (!r) return false; up((x) => ({ ...x, layers: r })) }),
      'layer.delete': onLayer((L) => {
        void (async () => {
          if (L.kind === 'group' && kit.layers.some((x) => x.group === L.id) && !(await askConfirm('Apagar o grupo e todas as camadas dele? (Para manter as camadas usa "Desagrupar".)', { ok: 'Apagar', danger: true }))) return
          up((x) => ({ ...x, layers: x.layers.filter((y) => y.id !== L.id && y.group !== L.id) }))
          setSel(null); setOpenLayer(null)
        })()
      }),
      'layer.duplicate': onLayer((L) => { up((x) => ({ ...x, layers: duplicateLayer(x.layers, L) })) }, false),
      'layer.hide': onLayer((L) => { setLayer(L.id, (x) => ({ ...x, visible: !x.visible })) }, false),
      'layer.lock': onLayer((L) => { setLayer(L.id, (x) => ({ ...x, locked: !x.locked || undefined })) }, false),
      'layer.bigger': onLayer((L) => { setLayer(L.id, (x) => ({ ...x, ...resizeLayer(x, true) })) }),
      'layer.smaller': onLayer((L) => { setLayer(L.id, (x) => ({ ...x, ...resizeLayer(x, false) })) }),
      'layer.rotate': onLayer((L) => { setLayer(L.id, (x) => ({ ...x, ...rotateLayer(x) })) })
    }
    TABS.forEach((_, i) => { k['tab.' + (i + 1)] = () => goTab(i) })
    kbd.current = k
  }
  const setLogos = (fn: (l: Logos) => Logos): void => up((k) => ({ ...k, logos: fn(k.logos) }))
  const setCfg = (key: string, v: number | string): void => up((k) => ({ ...k, config: { ...k.config, [key]: v } }))
  const cfg = (key: string, d: number): number => { const v = Number(kit.config[key]); return kit.config[key] !== undefined && Number.isFinite(v) ? v : d }
  const F = kit.fills ?? {}
  const setFill = (part: 'shirt' | 'sleeves' | 'shorts' | 'socks', f: Fill): void => up((k) => ({ ...k, fills: { ...k.fills, [part]: f }, colors: { ...k.colors, [part]: fillMain(f, k.colors[part]) } }))
  /** Swap one colour for another everywhere in this kit (layers, fills, collar, cuffs, armband, numbers…). */
  const swapColor = (from: string, to: string): void => {
    const f = from.toLowerCase()
    const swap = (v: unknown): unknown => typeof v === 'string' ? (v.toLowerCase() === f ? to : v)
      : Array.isArray(v) ? v.map(swap) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'dataUrl' || k === 'config' ? x : swap(x)])) : v
    up((k) => swap(k) as KitDesign)
  }
  /** Every colour this kit uses, most used first. */
  const kitPalette = (() => {
    const n = new Map<string, number>()
    const walk = (v: unknown, key = ''): void => {
      if (typeof v === 'string') { if (/^#[0-9a-f]{6}$/i.test(v)) n.set(v.toLowerCase(), (n.get(v.toLowerCase()) ?? 0) + 1) }
      else if (Array.isArray(v)) v.forEach((x) => walk(x))
      else if (v && typeof v === 'object' && key !== 'config') for (const [k, x] of Object.entries(v)) if (k !== 'dataUrl') walk(x, k)
    }
    const visible = (l: OverlayLayer): boolean => l.visible && (!l.group || kit.layers.find((g) => g.id === l.group)?.visible !== false)
    walk([kit.colors.shirt, kit.colors.sleeves, kit.colors.shorts, kit.colors.socks, kit.fills, kit.base.kind === 'template' ? [kit.collar, kit.cuffs?.style !== 'none' ? kit.cuffs : null] : null,
      [kit.sleevePattern, kit.shortsPattern, kit.socksPattern].filter((p) => p.id !== 'none'), kit.layers.filter((l) => l.kind !== 'group' && visible(l))])
    return [...n].sort((a, b) => b[1] - a[1]).map(([c]) => c)
  })()
  const dirty = project !== savedProject
  const collarKey = JSON.stringify([kit.collar, kit.colors.shirt, F.shirt, kit.base.imageAssetId, kit.base.recolor, kit.layers.length])
  const shortsKey = JSON.stringify([F.shorts, kit.colors.shorts, kit.shortsPattern, kit.base.imageAssetId, kit.base.recolor])

  const presetMode = project.teamId === PRESET_TEAM
  const tplMode = project.teamId === USER_TPL_TEAM
  const lsMode = project.teamId === LAYERSET_TEAM
  const exportKitlabNow = async (): Promise<void> => {
    try {
      if (!localStorage.getItem('kc.kitlabWarned')) {
        if (!(await askConfirm('O ficheiro .kitlab leva o emblema, a marca e todas as imagens deste kit. Logótipos e marcas oficiais podem ter direitos de autor: partilha-o só se tiveres esse direito. Exportar?', { ok: 'Exportar' }))) return
        localStorage.setItem('kc.kitlabWarned', '1')
      }
    } catch { /* no storage: ask every time */ if (!(await askConfirm('O ficheiro .kitlab leva o emblema, a marca e todas as imagens deste kit. Logótipos e marcas oficiais podem ter direitos de autor: partilha-o só se tiveres esse direito. Exportar?', { ok: 'Exportar' }))) return }
    try {
      const r = await exportKitlab(project, kit, await window.kc.getVersion())
      if (r.path) notify('ok', 'Kit exportado: ' + r.path)
    } catch (e) { notify('err', String((e as Error).message ?? e)) }
  }
  const doSave = async (): Promise<void> => {
    setBusy(true)
    if (lsMode) {
      try { await useApp.getState().saveLayerSet(); notify('ok', 'Camadas guardadas na biblioteca') } catch (e) { notify('err', String((e as Error).message ?? e)) } finally { setBusy(false) }
      return
    }
    if (tplMode) {
      try { await useApp.getState().saveUserTemplate(); notify('ok', 'Template guardado') } catch (e) { notify('err', String((e as Error).message ?? e)) } finally { setBusy(false) }
      return
    }
    if (presetMode) {
      // sandbox for the "new kit" templates: every kit here becomes the template of its type
      try { await useApp.getState().savePresets(); notify('ok', 'Guardado: ' + project.kits.map((k) => SLOT_LABEL[k.slot] ?? k.slot).join(', ') + ' — usados nos kits novos') }
      catch (e) { notify('err', String((e as Error).message ?? e)) }
      finally { setBusy(false) }
      return
    }
    try { await saveProject(); notify('ok', 'Alterações guardadas. Exporta para o jogo no ecrã Equipas.') }
    catch (e) { notify('err', String((e as Error).message ?? e)) }
    finally { setBusy(false) }
  }
  const addSlot = (slot: string): void => {
    const src = project.kits.find((k) => k.slot === (slot.startsWith('g') ? 'g1' : 'p1')) ?? kit
    const d = { ...JSON.parse(JSON.stringify(src)), slot } as KitDesign
    setProject((p) => ({ ...p, kits: [...p.kits, d].sort((a, b) => slotOrder(a.slot, b.slot)) }))
    setActiveSlot(slot)
  }
  const copyFrom = (slot: string, invert: boolean): void => {
    const src = project.kits.find((k) => k.slot === slot)
    if (!src) return
    up((k) => {
      const d = JSON.parse(JSON.stringify(src)) as KitDesign
      d.slot = k.slot
      // a game kit used as base has its crest / brand / sponsors printed into the texture: copying it would carry those
      // along (and hiding the logo layers would not remove them). Erase the printed ones; the crests that were
      // printed come back as layers so they can still be hidden or moved.
      if (d.base.kind === 'image' && d.base.imageAssetId?.startsWith('game_')) {
        const printed = d.base.clean ?? (d.base.cleanLogos ? CLEAN_AREAS.map((c) => c[0]) : [])
        const all = CLEAN_AREAS.map((c) => c[0])
        if (all.some((a) => !printed.includes(a))) {
          d.base = { ...d.base, cleanLogos: undefined, clean: all }
          if (!printed.includes('crest') && !d.logos.crest.enabled && d.logos.crest.assetId) d.logos.crest.enabled = true
          if (!printed.includes('shorts') && !d.logos.shortsCrest.enabled && d.logos.shortsCrest.assetId) d.logos.shortsCrest.enabled = true
        }
      }
      if (invert) {
        const c = d.colors
        d.colors = { ...c, shirt: c.shirt2, shirt2: c.shirt, sleeves: c.sleeves === c.shirt ? c.shirt2 : c.shirt, cuffs: c.shirt, collar: c.shirt, shorts: c.shorts2, shorts2: c.shorts, socks: c.socks2, socks2: c.socks }
        d.fills = {}
        for (const l of d.layers) if (l.color === c.shirt2) { l.color = c.shirt; l.fill = undefined }
        d.numbers = { ...d.numbers, fill: contrastOn(d.colors.shirt) }
      }
      return d
    })
  }
  const importAtlas = async (part: 'backAsset' | 'legAsset' | 'nameAsset'): Promise<void> => {
    const f = await window.kc.pickFiles([{ name: 'Texturas', extensions: ['ftex', 'dds', 'png'] }])
    if (!f[0]) return
    const img = await window.kc.decodeImageFile(f[0])
    if (!img) return notify('err', 'Não consegui ler o ficheiro')
    const a: Asset = { id: uid(), name: f[0].split(/[\\/]/).pop()!, dataUrl: await canvasToDataUrl(rgbaToCanvas(img)) }
    addAsset(a)
    up((k) => ({ ...k, numbers: { ...k.numbers, mode: 'file', [part]: a.id } }))
  }
  /** Number/name textures from the kit-server sets or from any team in the game. */
  const readSet = async (id: string, part: 'back' | 'leg' | 'name'): Promise<Asset | null> => {
    let img = null
    if (id.startsWith('team:')) img = await window.kc.readKitTexture(Number(id.slice(5)), 'p1', part, 0).catch(() => null)
    else { const s = numberSets.find((x) => x.id === id); const path = s?.[part]; if (path) img = await window.kc.decodeImageFile(path) }
    if (!img) return null
    const a: Asset = { id: uid(), name: `${id} ${part}`, dataUrl: await canvasToDataUrl(rgbaToCanvas(img)) }
    addAsset(a)
    return a
  }
  const useNumberSet = async (id: string, target: 'both' | 'numbers' | 'name' | 'chest' | 'leg'): Promise<void> => {
    if (target === 'chest' || target === 'leg') {
      const a = await readSet(id, target === 'leg' ? 'leg' : 'back') ?? await readSet(id, 'back')
      if (!a) return notify('err', 'Essa equipa não tem números')
      up((k) => ({ ...k, numbers: { ...k.numbers, [target]: { ...partSpec(k, target), mode: 'file', asset: a.id } } }))
      return
    }
    const ids: Partial<Record<'backAsset' | 'legAsset' | 'nameAsset', string>> = {}
    if (target !== 'name') { const b = await readSet(id, 'back'); if (b) ids.backAsset = b.id; const l = await readSet(id, 'leg'); if (l) ids.legAsset = l.id }
    if (target !== 'numbers') { const n = await readSet(id, 'name'); if (n) ids.nameAsset = n.id }
    if (!Object.keys(ids).length) return notify('err', 'Essa equipa não tem esses ficheiros')
    up((k) => ({ ...k, numbers: { ...k.numbers, mode: 'file', ...ids } }))
  }

  const recolorRows = (group: string): JSX.Element | null => {
    if (kit.base.kind !== 'image') return null
    return (
      <>
        <div className="muted small">Cores detetadas no kit importado — muda a cor e o sombreado/tecido mantém-se.</div>
        {RECOLOR_PARTS[group].map(([part, label]) => (
          <div key={part} className="recolor-part">
            <div className="sub-title">{label}</div>
            {(partPal[part] ?? []).map((from, i) => {
              const m = kit.base.recolor?.find((r) => r.from === from && r.part === part)
              return (
                <Row key={from} label="">
                  <span className="swatch big" style={{ background: from }} /> →
                  <ColorInput value={m?.to ?? from} onChange={(to) => up((k) => ({
                    ...k,
                    colors: i === 0 ? { ...k.colors, [part]: to } : k.colors,
                    base: { ...k.base, recolor: [...(k.base.recolor ?? []).filter((r) => !(r.from === from && r.part === part)), ...(to === from ? [] : [{ from, to, part }])] }
                  }))} />
                  {m && <button className="btn tiny ghost" title="Repor" onClick={() => up((k) => ({ ...k, base: { ...k.base, recolor: (k.base.recolor ?? []).filter((r) => !(r.from === from && r.part === part)) } }))}>↺</button>}
                </Row>
              )
            })}
            {!partPal[part]?.length && <span className="muted small">a analisar…</span>}
          </div>
        ))}
      </>
    )
  }


  /**
   * Layer list in the PES Master style: compact rows (eye · colour swatch · type icon · name · duplicate · delete),
   * the top row is drawn on top, drag a row to move it (onto a group member = join that group), fixed rows at the
   * bottom (base, collar, sleeves…) and the "Adicionar camada" grid. Clicking a row opens its settings below it.
   */
  const layerList = (part: 'torso' | 'shorts' | 'socks', fixed: FixedRow[] = []): JSX.Element => {
    const inPart = (l: OverlayLayer): boolean => (part === 'torso' ? l.part === 'torso' || l.part === 'shirt' || l.part === 'sleeves' : l.part === part)
    // where the layer is drawn ("Mostrar em"): chest first, then back, then the sleeves (a single sleeve → that side)
    const camFor = (l: OverlayLayer): CamView => {
      if (part !== 'torso') return part as CamView
      const zs = l.zones ?? (l.part === 'sleeves' ? ['sleeves'] : ['front', 'back'])
      if (zs.includes('front') || !zs.length) return 'front'
      if (zs.includes('back')) return 'back'
      return l.sleeveSide === 'right' ? 'sideR' : 'sleeve'
    }
    // display order: top of the list = drawn last; a group shows its header first, then its members (top first)
    const ordered = normalizeGroups(kit.layers).filter(inPart)
    const units: OverlayLayer[][] = []
    for (const l of ordered) if (l.group && units.length && units[units.length - 1][0].kind === 'group' && units[units.length - 1][0].id === l.group) units[units.length - 1].push(l); else units.push([l])
    const display = units.reverse().flatMap((u) => (u[0].kind === 'group' ? [u[0], ...u.slice(1).reverse()] : u))
    const addLayer = (L: OverlayLayer, fly?: () => void): void => { up((k) => ({ ...k, layers: [...k.layers, L] })); setOpenLayer(L.id); fly?.() }
    const base = (kind: OverlayLayer['kind'], more: Partial<OverlayLayer> = {}): OverlayLayer => ({
      id: uid(), kind, part, visible: true, opacity: kind === 'texture' ? 0.25 : 1,
      color: kind === 'texture' ? contrastOn(kit.colors.shirt) : kit.colors.shirt2, pattern: kind === 'pattern' ? 'stripes' : 'dots', count: 3, width: 40,
      shape: 'band', text: 'TEXTO', size: kind === 'image' ? 300 : 60, dx: 0, dy: 0, rotation: 0, zones: part === 'torso' ? ['front', 'back'] : undefined, ...more
    })
    const panel = (p: PanelKind): OverlayLayer => ({ id: uid(), kind: 'panel', panel: p, part, visible: true, opacity: 1, color: kit.colors.shirt2, size: PANELS.find((x) => x[0] === p)?.[3] ?? 60 })
    const adds: [string, IconName, () => void][] = [
      ['Padrão', 'pattern', () => setTexPick({ kind: 'patterns', part })],
      ['Designs', 'design', () => setTexPick({ kind: 'graphics', part })],
      ['Padrão personalizado', 'tile', () => addLayer(base('image', { fit: 'tile', tileTint: 'original', size: 160, gap: 0 }))],
      ['Caneta', 'freeform', () => { const id = uid(); addLayer({ id, kind: 'vector', part, visible: true, opacity: 1, color: kit.colors.shirt2, vpaths: [], zones: part === 'torso' ? ['front', 'back'] : undefined }); setVecEdit(id) }],
      ['Imagem/textura', 'logo', () => addLayer(base('image'))],
      ['Da biblioteca', 'image', () => setSetsOpen(true)],
      ['Texto', 'text', () => addLayer(base('text', { x: 1024, y: 1350, size: 90 }))],
      ['Grupo', 'group', () => addLayer({ id: uid(), kind: 'group', part, visible: true, opacity: 1, color: '#888888', name: 'Grupo ' + (kit.layers.filter((x) => x.kind === 'group').length + 1) })]
    ]
    const addItem = (n: string): MenuItem => { const a = adds.find((x) => x[0] === n)!; return { label: n, icon: a[1], onClick: a[2] } }
    const iconOf = (L: OverlayLayer): IconName => L.kind === 'collar' ? 'collar' : L.kind === 'pattern' || L.kind === 'design' ? 'design' : L.kind === 'texture' ? 'pattern' : L.kind === 'shape' ? 'graphic' : L.kind === 'text' ? 'text'
      : L.kind === 'image' ? (L.fit === 'tile' ? 'tile' : 'logo') : L.kind === 'panel' ? 'panel' : L.kind === 'freeform' || L.kind === 'vector' ? 'freeform' : 'group'
    // drag & drop: a layer moves; the mask handle of a layer dropped on another makes it that layer's mask (and
    // hides it, it only shapes the other one); the sleeves row goes just above the row it is dropped on
    const dropOn = (target: OverlayLayer): void => {
      const id = dragId.current
      dragId.current = null
      if (!id || id === target.id) return
      if (id.startsWith('mask:')) {
        const src = id.slice(5)
        if (src === target.id || target.group === src) return
        up((k) => ({ ...k, layers: k.layers.map((x) => (x.id === target.id ? { ...x, maskLayer: src, maskInvert: undefined } : x.id === src ? { ...x, visible: false } : x)) }))
        notify('ok', 'Máscara: ' + layerLabel(kit.layers.find((x) => x.id === src) ?? target) + ' → ' + layerLabel(target))
        return
      }
      if (id === 'fixed:sleeves') { up((k) => ({ ...k, sleeveAfter: target.id })); return }
      if (id === 'fixed:shortsBase' || id === 'fixed:socksBase') { const which = id === 'fixed:shortsBase' ? 'shorts' : 'socks'; up((k) => ({ ...k, baseAfter: { ...k.baseAfter, [which]: target.kind === 'group' || !target.group ? target.id : target.group } })); return }
      up((k) => ({ ...reanchor(k, id), layers: dropLayer(k.layers, id, target.id) }))
    }
    // a fixed row (Mangas / base of the shorts or socks) placed right above a layer that is now being moved stays
    // where it is: it is tied to the layer below the moved one instead of following it
    const reanchor = (k: KitDesign, moved: string): KitDesign => {
      const ls = normalizeGroups(k.layers)
      const L = ls.find((x) => x.id === moved)
      if (!L) return k
      const block = new Set(ls.filter((x) => x.id === moved || x.group === moved).map((x) => x.id))
      const below = (): string => { const i = ls.findIndex((x) => block.has(x.id)); for (let j = i - 1; j >= 0; j--) if (!block.has(ls[j].id)) return ls[j].group && !block.has(ls[j].group!) && ls.find((g) => g.id === ls[j].group) ? ls[j].group! : ls[j].id; return '' }
      const fix = (a: string | undefined): string | undefined => (a && block.has(a) ? below() : a)
      const sa = fix(k.sleeveAfter)
      const bs = fix(k.baseAfter?.shorts), bk = fix(k.baseAfter?.socks)
      return { ...k, sleeveAfter: sa, baseAfter: k.baseAfter ? { ...k.baseAfter, shorts: bs || undefined, socks: bk || undefined } : k.baseAfter }
    }
    const row = (L: OverlayLayer): JSX.Element | null => {
      const isGroup = L.kind === 'group'
      const parent = L.group ? kit.layers.find((g) => g.id === L.group) : undefined
      if (parent?.collapsed) return null
      const count = kit.layers.filter((x) => x.group === L.id).length
      const asset = L.assetId ? assets[L.assetId] : undefined
      const open = openLayer === L.id
      const locked = !!L.locked || !!parent?.locked
      return (
        <div key={L.id} className={'lrow-wrap' + (parent ? ' in-group' : '') + (locked ? ' locked' : '')}>
          <div className={'lrow' + (open ? ' open' : '') + (L.visible ? '' : ' hidden') + (isGroup ? ' group' : '')}
            onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); setCtx({ x: e.clientX, y: e.clientY, layer: L.id, part }) }}
            draggable={!locked} onDragStart={(e) => { if (locked) { e.preventDefault(); return } dragId.current = L.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData(KC_DRAG, L.id) }} onDragEnd={() => { dragId.current = null }}
            onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drop') }} onDragLeave={(e) => e.currentTarget.classList.remove('drop')}
            onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove('drop'); if (!e.dataTransfer.types.includes(KC_DRAG)) { dragId.current = null; return } dropOn(L) }}
            onPointerDown={at(camFor(L))} onClick={() => setOpenLayer(open ? null : L.id)}>
            <button className="lr-eye" title={L.visible ? 'Esconder' : 'Mostrar'} onClick={(e) => { e.stopPropagation(); setLayer(L.id, (x) => ({ ...x, visible: !x.visible })) }}><Icon name={L.visible ? 'eye' : 'eyeOff'} /></button>
            {isGroup
              ? <button className="lr-fold" title={L.collapsed ? 'Mostrar camadas' : 'Recolher'} onClick={(e) => { e.stopPropagation(); setLayer(L.id, (x) => ({ ...x, collapsed: !x.collapsed })) }}>{L.collapsed ? '▸' : '▾'}</button>
              : L.kind === 'image' && asset && L.tileTint !== 'color'
                ? <img className="lr-thumb" src={asset.dataUrl} alt="" />
                : L.kind === 'design'
                  ? <span className="lr-sws" onClick={(e) => e.stopPropagation()}>{(designDef(L.design).stops ? (L.stops ?? []).map((x) => x.c) : Array.from({ length: designCols(L) }, (_, i) => L.colors?.[i] ?? L.color)).slice(0, 6).map((c, i) => (
                      <Swatch key={i} value={c} title={'Cor ' + (i + 1)} className="swatch-btn lr-sw" onChange={(v) => setLayer(L.id, (x) => designDef(x.design).stops
                        ? { ...x, stops: (x.stops ?? []).map((st, k) => (k === i ? { ...st, c: v } : st)) }
                        : { ...x, colors: Array.from({ length: designDef(x.design).colors }, (_, k) => (k === i ? v : x.colors?.[k] ?? x.color)), color: i === 0 ? v : x.color })} />
                    ))}</span>
                  : <span onClick={(e) => e.stopPropagation()}><Swatch value={fillMain(L.fill, L.color)} title={layerLabel(L)} onChange={(c) => setLayer(L.id, (x) => ({ ...x, color: c, fill: undefined }))} className="swatch-btn lr-sw" /></span>}
            <span className="lr-ico"><Icon name={iconOf(L)} /></span>
            <span className="lr-name">{layerLabel(L)}{isGroup ? ` (${count})` : ''}</span>
            {L.maskLayer && <button className="lr-mask" title={'Máscara: ' + (L.maskLayer === '__sleeves' ? 'Mangas' : layerLabel(kit.layers.find((x) => x.id === L.maskLayer) ?? L)) + ' — clica para tirar'} onClick={(e) => { e.stopPropagation(); setLayer(L.id, (x) => ({ ...x, maskLayer: undefined, maskInvert: undefined })) }}>◐</button>}
            <button className="lr-act mask-handle" draggable title="Máscara: arrasta este botão para cima de outra camada — esta passa a ser a máscara dela"
              onDragStart={(e) => { e.stopPropagation(); dragId.current = 'mask:' + L.id; e.dataTransfer.effectAllowed = 'link'; e.dataTransfer.setData(KC_DRAG, 'mask:' + L.id) }} onDragEnd={() => { dragId.current = null }}
              onClick={(e) => { e.stopPropagation(); notify('ok', 'Arrasta o botão de máscara para cima da camada que queres mascarar') }}><Icon name="mask" size={13} /></button>
            <button className={'lr-act' + (L.locked ? ' show on' : '')} title={L.locked ? 'Desbloquear' : 'Bloquear (não se seleciona, move nem edita)'} onClick={(e) => { e.stopPropagation(); setLayer(L.id, (x) => ({ ...x, locked: !x.locked || undefined })) }}><Icon name="lock" size={13} /></button>
            <button className="lr-act" title="Mais ações (duplicar, copiar, apagar)" aria-label="Mais ações" onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); setCtx({ x: Math.max(8, r.right - 190), y: r.bottom + 4, layer: L.id, part }) }}><Icon name="dotsH" size={15} /></button>
          </div>
          {open && <div className="lrow-body" onClick={(e) => e.stopPropagation()}>{locked ? <><div className="muted small">Camada bloqueada — desbloqueia-a (cadeado) para a mudar.</div><fieldset disabled className="locked-body">{<LayerEditor ctx={tctx} L={L} part={part} setTexPick={setTexPick} setVecEdit={setVecEdit} pv3={(...a: Parameters<typeof pv3>) => pv3(...a)} /> /* pv3 is defined further down: call it lazily */}</fieldset></> : <LayerEditor ctx={tctx} L={L} part={part} setTexPick={setTexPick} setVecEdit={setVecEdit} pv3={(...a: Parameters<typeof pv3>) => pv3(...a)} />}</div>}
        </div>
      )
    }
    const fixedRow = (f: FixedRow): JSX.Element => {
      const id = 'fixed:' + f.id, open = openLayer === id
      const onDrop = (): void => {
        const d = dragId.current
        dragId.current = null
        if (!d) return
        if (d.startsWith('mask:') && f.id === 'sleeves') {
          const src = d.slice(5)
          up((k) => ({ ...k, sleevePattern: { ...k.sleevePattern, maskLayer: src, maskInvert: undefined }, layers: k.layers.map((x) => (x.id === src ? { ...x, visible: false } : x)) }))
        } else if (d === 'fixed:sleeves') up((k) => ({ ...k, sleeveAfter: '' }))
        else if (d === 'fixed:shortsBase' || d === 'fixed:socksBase') { const which = d === 'fixed:shortsBase' ? 'shorts' : 'socks'; up((k) => ({ ...k, baseAfter: { ...k.baseAfter, [which]: undefined } })) }
        else if (!d.startsWith('mask:') && !d.startsWith('fixed:')) {
          // dropped on a fixed row placed among the layers: the layer goes right above that row (over what it draws);
          // on a fixed row at the bottom: under every layer
          const anchor = afterOf(f)
          up((k) => ({ ...reanchor(k, d), layers: dropLayer(k.layers, d, anchor && anchor !== d && k.layers.some((x) => x.id === anchor) ? anchor : '') }))
        }
      }
      return (
        <div key={id} className="lrow-wrap">
          <div className={'lrow fixed' + (open ? ' open' : '') + (f.movable ? ' movable' : '')} onPointerDown={f.cam ? at(f.cam) : undefined} onClick={() => setOpenLayer(open ? null : id)}
            draggable={!!f.movable} onDragStart={(e) => { if (!f.movable) return; dragId.current = id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData(KC_DRAG, id) }} onDragEnd={() => { dragId.current = null }}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!e.dataTransfer.types.includes(KC_DRAG)) { dragId.current = null; return } onDrop() }}>
            <span className="lr-eye off">{f.movable ? <span className="lr-grip">⋮⋮</span> : <Icon name="lock" />}</span>
            {f.color && f.setColor ? <span onClick={(e) => e.stopPropagation()}><Swatch value={f.color} title={f.label} onChange={f.setColor} className="swatch-btn lr-sw" /></span> : <span className="lr-sw-empty" />}
            <span className="lr-ico"><Icon name={f.icon} /></span>
            <span className="lr-name">{f.label}</span>
            {f.mask && <span className="lr-mask" title={'Máscara: ' + f.mask}>◐</span>}
          </div>
          {open && <div className="lrow-body" onClick={(e) => e.stopPropagation()}>{f.body}</div>}
        </div>
      )
    }
    // the sleeves row, once dragged among the layers, is shown where it is drawn
    const afterOf = (f: FixedRow): string | undefined => (f.id === 'sleeves' ? kit.sleeveAfter : f.id === 'shortsBase' ? kit.baseAfter?.shorts : f.id === 'socksBase' ? kit.baseAfter?.socks : undefined)
    const placedAll = fixed.filter((f) => f.movable && afterOf(f) && display.some((l) => l.id === afterOf(f)))
    return (
      <>
        <div className="lrows" onContextMenu={(e) => { e.preventDefault(); setCtx({ x: e.clientX, y: e.clientY, part }) }}>
          {display.map((l) => { const here = placedAll.filter((f) => afterOf(f) === l.id); return here.length ? [...here.map(fixedRow), row(l)] : row(l) })}
          {fixed.filter((f) => !placedAll.includes(f)).map(fixedRow)}
        </div>
        <div className="add-pop">
          <Pop block primary icon="plus" label="Adicionar camada">
            {(close) => (
              <MenuList close={close} items={[
                { caption: 'Padrões' }, addItem('Designs'), addItem('Padrão'), addItem('Padrão personalizado'),
                { caption: 'Criar' }, addItem('Caneta'), addItem('Texto'), addItem('Imagem/textura'),
                { caption: 'Organizar' }, addItem('Da biblioteca'), addItem('Grupo')
              ]} />
            )}
          </Pop>
        </div>
      </>
    )
  }


  const patternBlock = (part: 'sleeves' | 'shorts' | 'socks', field: 'sleevePattern' | 'shortsPattern' | 'socksPattern', label: string): JSX.Element => {
    const p = kit[field] as PatternSpec
    return (
      <div className="pattern-row">
        <ThumbButton label={`${label}: ${PATTERN_LISTS[part].find((x) => x[0] === p.id)?.[1] ?? ''}`} onClick={() => setFly({ kind: 'pattern', part })}
          load={() => kitPreview3d({ ...stripLogos(kit), layers: [], [field]: p }, assets, part === 'sleeves' ? 'torso' : part, 'pb:' + field + JSON.stringify([p, kit.colors, kit.fills, kit.config.Collar]))} deps={[JSON.stringify(p), JSON.stringify(kit.colors), JSON.stringify(kit.fills)]} />
        {p.id !== 'none' && (
          <>
            <FillRow label="Cor do design" value={p.fill ?? solid(p.color)} onChange={(f) => up((k) => ({ ...k, [field]: { ...p, fill: f.kind === 'solid' ? undefined : f, color: fillMain(f, p.color) } }))} />
            <Row label="Quantidade"><Slider value={p.count} min={1} max={20} onChange={(count) => up((k) => ({ ...k, [field]: { ...p, count } }))} /></Row>
            <Row label="Largura"><Slider value={p.width} min={5} max={95} onChange={(width) => up((k) => ({ ...k, [field]: { ...p, width } }))} /></Row>
            <Row label="Rotação"><Slider value={p.angle ?? 0} min={-180} max={180} snaps={ROT_SNAPS} onChange={(angle) => up((k) => ({ ...k, [field]: { ...p, angle: angle || undefined } }))} /></Row>
            <Row label="Deslocamento (x)"><Slider value={p.dx ?? 0} min={-400} max={400} snaps={[0]} onChange={(dx) => up((k) => ({ ...k, [field]: { ...p, dx: dx || undefined } }))} /></Row>
            <Row label="Deslocamento (y)"><Slider value={p.dy ?? 0} min={-400} max={400} snaps={[0]} onChange={(dy) => up((k) => ({ ...k, [field]: { ...p, dy: dy || undefined } }))} /></Row>
            {part === 'sleeves' && <Row label="Curvar"><Slider value={p.warp ?? 0} min={-150} max={150} snaps={[0]} onChange={(warp) => up((k) => ({ ...k, [field]: { ...p, warp: warp || undefined } }))} /></Row>}
            {part !== 'sleeves' && <StitchEditor value={p.stitch} onChange={(stitch) => up((k) => ({ ...k, [field]: { ...p, stitch } }))} />}
            {part !== 'sleeves' && <TextureRow label="Tecido" list={LAYER_FABRICS} value={p.fabric} onChange={(fabric) => up((k) => ({ ...k, [field]: { ...p, fabric } }))} />}
            {part === 'sleeves' && p.id === 'three' && <Row label="Espaçamento"><Slider value={p.gap ?? Math.round(((80 * Math.max(5, p.width) / 100) / 0.4) * 0.45 * 0.9)} min={0} max={120} onChange={(gap) => up((k) => ({ ...k, [field]: { ...p, gap } }))} /></Row>}
          </>
        )}
      </div>
    )
  }

  // ---------------------------------------------------------------- flyout content
  let flyTitle = ''
  let flyExtra: JSX.Element | undefined
  let items: PreviewItem[] = []
  let value: string | undefined
  let pick: (id: string) => void = () => undefined
  const flyLayer = fly && 'layer' in fly ? kit.layers.find((l) => l.id === fly.layer) : undefined
  if (fly?.kind === 'template') {
    flyTitle = 'Templates completos'
    items = TEMPLATES.map((t) => ({ id: t.id, label: t.name, load: () => templatePreview(kit, t.id, assets) }))
    value = kit.templateId
    pick = (id) => up((k) => ({ ...applyTemplate(k, id, k.colors.shirt, k.colors.shirt2, k.colors.shirt3), logos: k.logos, numbers: k.numbers, fabrics: k.fabrics, armband: k.armband }))
  } else if (fly?.kind === 'pattern') {
    const part = fly.part
    const field = part === 'sleeves' ? 'sleevePattern' : part === 'shorts' ? 'shortsPattern' : 'socksPattern'
    flyTitle = { sleeves: 'Design das mangas', shorts: 'Design dos calções', socks: 'Design das meias' }[part]
    items = PATTERN_LISTS[part].map(([id, label]) => ({ id, label, load: () => kitPreview3d({ ...stripLogos(pvKit), [field]: { ...kit[field], id, color: PV[0], fill: undefined } }, assets, part === 'sleeves' ? 'torso' : part, 'pl:' + field + id + JSON.stringify([kit[field], PV, PVB])) }))
    value = kit[field].id
    pick = (id) => up((k) => ({ ...k, [field]: { ...k[field], id } }))
  } else if (fly?.kind === 'layerPattern' && flyLayer) {
    flyTitle = 'Designs'
    items = TORSO_PATTERNS.filter((t) => t[0] !== 'none').map(([id, label]) => ({ id, label, load: () => patternPreview({ ...kit, layers: [], torso: { id: 'none', color: flyLayer.color, count: flyLayer.count ?? 3, width: flyLayer.width ?? 40 } }, 'torso', id, assets) }))
    value = flyLayer.pattern
    pick = (id) => setLayer(flyLayer.id, (l) => ({ ...l, pattern: id }))
  } else if (fly?.kind === 'texture' && flyLayer) {
    flyTitle = 'Texturas gráficas'
    items = TEXTURES.map(([id, label]) => ({ id, label, load: () => texturePreview(id, fillMain(flyLayer.fill, flyLayer.color), kit.colors.shirt, flyLayer.scale) }))
    value = flyLayer.pattern
    pick = (id) => setLayer(flyLayer.id, (l) => ({ ...l, pattern: id }))
  } else if (fly?.kind === 'shape' && flyLayer) {
    flyTitle = 'Formas'
    items = SHAPES.map(([id, label]) => ({ id, label, load: () => shapePreview(kit, flyLayer, id, assets) }))
    value = flyLayer.shape
    pick = (id) => setLayer(flyLayer.id, (l) => ({ ...l, shape: id as OverlayLayer['shape'] }))
  } else if (fly?.kind === 'collar') {
    const every = collars.length ? collars : Array.from({ length: 130 }, (_, i) => i + 1)
    // categories by neckline (the rest under "Outras golas"); opening the screen shows one example of each
    const cats: [string, string, number[]][] = COLLAR_SHAPES.map(([k, n, ids]) => [k, n, ids.filter((x) => every.includes(x))] as [string, string, number[]])
    cats.push(['other', 'Outras golas', every.filter((n) => !COLLAR_SHAPES.some((c) => c[2].includes(n)))])
    const cat = cats.find((c) => c[0] === collarShape)
    const shown = Number(kit.config.Collar ?? 66)
    value = String(kit.config.Collar ?? 66)
    pick = (id) => up((k) => ({ ...k, config: { ...k.config, Collar: Number(id), WinterCollar: Number(id) } }))
    if (cat) {
      flyTitle = `${cat[1]} (${cat[2].length})`
      items = cat[2].map((n) => ({ id: String(n), label: `Gola ${n}`, load: () => collarPreview(n, smallTex, collarKey) }))
      flyExtra = <button className="btn small" onClick={() => setCollarShape('')}>← Categorias</button>
    } else {
      flyTitle = `Golas — ${cats.length} categorias`
      items = cats.filter((c) => c[2].length).map((c) => ({ id: 'cat:' + c[0], label: `${c[1]} (${c[2].length})`, load: () => collarPreview(c[2].includes(shown) ? shown : c[2][0], smallTex, collarKey) }))
      value = 'cat:' + (cats.find((c) => c[2].includes(shown))?.[0] ?? '')
      pick = (id) => setCollarShape(id.slice(4))
    }
  } else if (fly?.kind === 'shirtModel') {
    flyTitle = 'Modelo da camisola'
    items = SHIRT_MODELS.map(([n, label]) => ({ id: String(n), label, load: () => shirtModelPreview(n, fillMain(F.shirt, kit.colors.shirt)) }))
    value = String(kit.config.ShirtModel ?? 144)
    pick = (id) => setCfg('ShirtModel', Number(id))
  } else if (fly?.kind === 'shortsModel') {
    flyTitle = 'Modelo dos calções'
    items = Array.from({ length: 15 }, (_, i) => i + 1).map((n) => ({ id: String(n), label: `Calções ${n}`, load: () => shortsPreview(n, smallTex, shortsKey) }))
    value = String(kit.config.ShortsModel ?? 1)
    pick = (id) => setCfg('ShortsModel', Number(id))
  } else if (fly?.kind === 'fabric') {
    const fid = fly.id
    const fab = kit.fabrics?.find((f) => f.id === fid)
    flyTitle = 'Texturas de tecido'
    items = FABRICS.map(([id, label]) => ({ id, label, load: () => fabricPreview(id, fillMain(F.shirt, kit.colors.shirt), fab?.opacity ?? 0.3, id === 'seams' ? 'multiply' : fab?.blend ?? 'soft-light', fab?.scale ?? 100) }))
    value = fab?.source
    pick = (id) => up((k) => ({ ...k, fabrics: (k.fabrics ?? []).map((f) => (f.id === fid ? { ...f, source: id, blend: id === 'seams' ? 'multiply' : f.blend === 'multiply' ? 'soft-light' : f.blend } : f)) }))
  } else if (fly?.kind === 'numberSet') {
    const target = fly.target
    const withKits = teams.filter((t) => t.slots.some((sl) => sl.slot === 'p1'))
    flyTitle = { both: 'Números e letras', numbers: 'Números', name: 'Letras do nome', chest: 'Número do peito', leg: 'Número dos calções' }[target] + ` — de qualquer equipa do jogo (${numberSets.length + withKits.length})`
    items = [
      ...numberSets.map((s) => ({
        id: s.id, label: s.label, load: async () => {
          const b = s.back ? await window.kc.decodeImageFile(s.back) : null
          const n = s.name ? await window.kc.decodeImageFile(s.name) : null
          return numberSetPreview(s.id, b ? rgbaToCanvas(b) : null, n ? rgbaToCanvas(n) : null, findBoxes('back', b), findBoxes('name', n))
        }
      })),
      ...withKits.map((t) => ({
        id: 'team:' + t.id, label: t.name, load: async () => {
          const b = await window.kc.readKitTexture(t.id, 'p1', 'back', 0).catch(() => null)
          const n = await window.kc.readKitTexture(t.id, 'p1', 'name', 0).catch(() => null)
          return numberSetPreview('team:' + t.id, b ? rgbaToCanvas(b) : null, n ? rgbaToCanvas(n) : null, findBoxes('back', b), findBoxes('name', n))
        }
      }))
    ]
    // search + favourites (★, kept in KitCreatorData/settings.json)
    const q = nsQ.trim().toLowerCase()
    items = items
      .filter((it) => (!q || it.label.toLowerCase().includes(q) || it.id.toLowerCase().includes(q)) && (!favOnly || favs.includes(it.id)))
      .map((it) => ({ ...it, starred: favs.includes(it.id), onStar: () => toggleFav(it.id) }))
      .sort((a, b) => Number(b.starred) - Number(a.starred))
    flyExtra = (
      <>
        <input className="fly-search" placeholder="Pesquisar…" value={nsQ} onChange={(e) => setNsQ(e.target.value)} />
        <button className={'btn small' + (favOnly ? ' primary' : '')} title="Mostrar só os favoritos" onClick={() => setFavOnly(!favOnly)}>★</button>
      </>
    )
    pick = (id) => { useNumberSet(id, target) }
  }

  // ---------------------------------------------------------------- tabs
  const clean = kit.base.clean ?? (kit.base.cleanLogos ? CLEAN_AREAS.map((c) => c[0]) : [])
  const logos = kit.logos
  // "add to the other kits": a sponsor / badge goes into the same list of every other kit of the team (not twice)
  const toOtherKits = (key: ListKey, lp: LogoPlacement): void => {
    if (!lp.assetId) return notify('err', 'Escolhe primeiro a imagem deste logo')
    let n = 0
    setProject((p) => ({ ...p, kits: p.kits.map((k) => {
      if (k.slot === kit.slot) return k
      const list = k.logos[key] ?? []
      if (list.some((x) => x.assetId === lp.assetId)) return k
      n++
      return { ...k, logos: { ...k.logos, [key]: [...list, JSON.parse(JSON.stringify(lp))] } }
    }) }))
    setTimeout(() => notify('ok', n ? `Adicionado a ${n} kit(s)` : 'Os outros kits já o têm'), 0)
  }
  const toOthersBtn = (key: ListKey, lp: LogoPlacement): JSX.Element => <button className="btn tiny" title="Põe este logo também nos outros equipamentos da equipa (os que já o têm ficam como estão)" onClick={() => toOtherKits(key, lp)}>Adicionar aos outros kits</button>
  // right-click on a logo row: copy its look, paste over another logo, duplicate (lists), add to the other kits
  const logoMenu = (lp: LogoPlacement, set: (n: LogoPlacement) => void, key?: ListKey, i?: number) => ({
    onContextMenu: (e: React.MouseEvent): void => { e.preventDefault(); e.stopPropagation(); setLogoCtx({ x: e.clientX, y: e.clientY, lp, set, key, i }) }
  })
  const listOf = (key: ListKey): LogoPlacement[] => logos[key] ?? []
  const setList = (key: ListKey, list: LogoPlacement[]): void => setLogos((l) => ({ ...l, [key]: list }))

  const tctx: TabCtx = { tab, kit, project, assets, atlases, up, setProject, setActiveSlot, notify, addAsset, go, setFly, cfg, setCfg, at, setLayer }
  const originTab = <OriginTab ctx={tctx} licence={licence} kitPalette={kitPalette} swapColor={swapColor} copyFrom={copyFrom} loadUserTpls={loadUserTpls} exportKitlabNow={exportKitlabNow} copyColors={copyColors} setCopyColors={setCopyColors} setKitlabFile={setKitlabFile} />

  const ab = kit.armband ?? { show: true, fill: solid(kit.colors.armband), text: 'C', textColor: '#111111', font: 'Arial Black' }
  // "Aplicar a todos os kits": the armband is the same in every kit of the team (changes go to all of them)
  const setAb = (patch: Partial<typeof ab>): void => {
    const next = { ...ab, ...patch }
    if (next.all) setProject((p) => ({ ...p, kits: p.kits.map((k) => ({ ...k, armband: JSON.parse(JSON.stringify(next)) })) }))
    else up((k) => ({ ...k, armband: next }))
  }
  const armbandBody = <ArmbandTab ctx={tctx} ab={ab} setAb={setAb} />
  const armbandTab = <Section title="Braçadeira de capitão" open onActivate={() => go('sleeve')}>{armbandBody}</Section>
  const baseBody = (<>
        <ThumbButton label={SHIRT_MODELS.find((m) => m[0] === cfg('ShirtModel', 144))?.[1] ?? 'Modelo'} onClick={() => setFly({ kind: 'shirtModel' })}
          load={() => shirtModelPreview(cfg('ShirtModel', 144), fillMain(F.shirt, kit.colors.shirt))} deps={[kit.config.ShirtModel, F.shirt, kit.colors.shirt]} />
        <Row label="Justa ao corpo"><Select value={String(cfg('TightKit', 1))} options={[['1', 'Sim'], ['0', 'Não']]} onChange={(v) => setCfg('TightKit', Number(v))} /></Row>
        <Row label="Mangas compridas"><Select value={String(cfg('LongSleevesType', 62))} options={[['62', 'Normal + segunda pele'], ['187', 'Só segunda pele']]} onChange={(v) => setCfg('LongSleevesType', Number(v))} /></Row>
        {kit.base.kind === 'template' ? <FillRow label="Cor base" value={F.shirt ?? solid(kit.colors.shirt)} onChange={(f) => setFill('shirt', f)} /> : recolorRows('shirt')}
        <Row label="Cor secundária"><ColorInput value={kit.colors.shirt2} onChange={(v) => up((k) => ({ ...k, colors: { ...k.colors, shirt2: v } }))} /></Row>
      </>)
  const collarBody = (<>
        <ThumbButton label={`Gola ${kit.config.Collar ?? 66}`} onClick={() => { setCollarShape(''); setFly({ kind: 'collar' }) }}
          load={() => collarPreview(cfg('Collar', 66), smallTex, collarKey)} deps={[kit.config.Collar, collarKey, !!smallTex]} />
        {kit.base.kind === 'template' ? (() => {
          const cs = kit.collar ?? { style: 'solid' as const, c1: kit.colors.collar, c2: '#ffffff', c3: '#000000' }
          const setC = (patch: Partial<typeof cs>): void => up((k) => ({ ...k, collar: { ...cs, ...k.collar, ...patch } }))
          return (
            <>
              <Row label="Cor"><ColorInput value={cs.c1} onChange={(c1) => { setC({ c1, style: 'solid' }); up((k) => ({ ...k, colors: { ...k.colors, collar: c1 } })) }} /></Row>
              <div className="muted small">Os designs da gola (riscas, V, rebordos…) são camadas: Adicionar camada → Designs → Gola.</div>
            </>
          )
        })() : <div className="muted small">Num kit importado as cores da gola vêm da imagem (usa as cores detetadas em "Modelo").</div>}
      </>)
  const rg = kit.raglan
  const setRg = (patch: Partial<NonNullable<KitDesign['raglan']>>): void => up((k) => ({ ...k, raglan: { ...k.raglan, ...patch } }))
  const sleevesBody = (<>
        {kit.base.kind === 'template' && <FillRow label="Cor" value={F.sleeves ?? solid(kit.colors.sleeves)} onChange={(f) => setFill('sleeves', f)} />}
        {kit.base.kind === 'template' && <Row label="Mangas"><Select value={rg ? 'with' : 'without'} options={[['without', 'Mangas sem ombros'], ['with', 'Mangas com ombros']]} onChange={(v) => up((k) => ({ ...k, raglan: v === 'with' ? { ...RAGLAN_DEFAULT } : undefined }))} /></Row>}
        {rg && (
          <>
            <Row label="Curva"><Slider value={raglanBend(rg)} min={-140} max={140} snaps={[0]} onChange={(bend) => setRg({ bend, curve: undefined })} /></Row>
            <Row label="Ângulo"><Slider value={rg.sharp ?? 0} min={0} max={100} onChange={(sharp) => setRg({ sharp: sharp || undefined })} /></Row>
            <Sub id="raglan-adv" title="Avançado: braço e pescoço">
            <Row label="Braço X"><Slider value={rg.armX ?? 0} min={-100} max={100} snaps={[0]} onChange={(armX) => setRg({ armX: armX || undefined })} /></Row>
            <Row label="Braço Y"><Slider value={rg.arm ?? 0} min={-200} max={200} snaps={[0]} onChange={(arm) => setRg({ arm: arm || undefined })} /></Row>
            <Row label="Pescoço (Frente) X"><Slider value={rg.neck ?? 0} min={-150} max={400} snaps={[0]} onChange={(neck) => setRg({ neck: neck || undefined })} /></Row>
            <Row label="Pescoço (Frente) Y"><Slider value={rg.down ?? 0} min={0} max={800} onChange={(down) => setRg({ down: down || undefined })} /></Row>
            <Row label="Pescoço (Costas) X"><Slider value={rg.neckB ?? rg.neck ?? 0} min={-150} max={400} snaps={[0]} onChange={(neckB) => setRg({ neckB })} /></Row>
            <Row label="Pescoço (Costas) Y"><Slider value={rg.downB ?? rg.down ?? 0} min={0} max={800} onChange={(downB) => setRg({ downB })} /></Row>
            </Sub>
          </>
        )}
        {kit.base.kind === 'template' && <StitchEditor value={kit.sleeveStitch} onChange={(sleeveStitch) => up((k) => ({ ...k, sleeveStitch }))} />}
        {kit.base.kind === 'template' && (rg || kit.sleevePattern.id !== 'none') && (
          <>
            <Row label="Máscara">
              <Select value={kit.sleevePattern.maskLayer ?? ''} options={[['', '—'], ...kit.layers.filter((x) => maskable(x) && (x.part === 'torso' || x.part === 'shirt')).map((x) => [x.id, layerLabel(x)] as [string, string])]} onChange={(maskLayer) => up((k) => ({ ...k, sleevePattern: { ...k.sleevePattern, maskLayer: maskLayer || undefined } }))} />
              {kit.sleevePattern.maskLayer && <label className="check"><input type="checkbox" checked={!!kit.sleevePattern.maskInvert} onChange={(e) => up((k) => ({ ...k, sleevePattern: { ...k.sleevePattern, maskInvert: e.target.checked || undefined } }))} /> Inverter</label>}
            </Row>
            <div className="muted small">{kit.sleeveAfter === undefined ? 'Arrasta a linha "Mangas" para a pôr entre as camadas.' : kit.sleeveAfter === '' ? 'Por baixo de todas as camadas.' : 'Por cima de: ' + layerLabel(kit.layers.find((x) => x.id === kit.sleeveAfter) ?? kit.layers[0])}
              {kit.sleeveAfter !== undefined && <button className="btn tiny ghost" onClick={() => up((k) => ({ ...k, sleeveAfter: undefined }))}>Repor</button>}</div>
          </>
        )}
        {kit.base.kind === 'template' && kit.sleevePattern.id !== 'none' && (
          <div className="muted small">Este kit tem um design antigo nas mangas ({PATTERN_LISTS.sleeves.find((x) => x[0] === kit.sleevePattern.id)?.[1]}). Para riscas nas mangas usa uma camada de Designs com "Mostrar em: Mangas".
            <button className="btn tiny ghost" onClick={() => up((k) => ({ ...k, sleevePattern: { ...k.sleevePattern, id: 'none' } }))}>Remover</button></div>
        )}
      </>)
  const cuffsBody = (<>
        {kit.base.kind === 'template' && (
          <>
                        <ThumbButton label={'Punho · ' + (CUFF_STYLES.find((c) => c[0] === kit.cuffs?.style)?.[1] ?? '')} onClick={() => setTexPick({ kind: 'graphics', part: 'torso', category: 'Punhos' })}
              load={() => kitPreview3d({ ...stripLogos(kit), layers: [] }, assets, 'torso', 'cuff:' + JSON.stringify([kit.cuffs, kit.colors, kit.fills]))} deps={[JSON.stringify(kit.cuffs), kit.colors.shirt]} />
            <button className="btn small ghost" onClick={() => up((k) => ({ ...k, cuffs: { ...k.cuffs!, style: 'none' } }))}>Tirar os punhos</button>
            {kit.cuffs?.style !== 'none' && (
              <>
                <Row label="Cor"><ColorInput value={kit.cuffs?.c1 ?? kit.colors.cuffs} onChange={(c1) => up((k) => ({ ...k, cuffs: { ...k.cuffs!, c1 }, colors: { ...k.colors, cuffs: c1 } }))} /></Row>
                {kit.cuffs?.style !== 'solid' && <Row label="Cor 2"><ColorInput value={kit.cuffs?.c2 ?? '#ffffff'} onChange={(c2) => up((k) => ({ ...k, cuffs: { ...k.cuffs!, c2 } }))} /></Row>}
                <Row label="Largura do punho"><Slider value={kit.cuffs?.width ?? 60} min={10} max={160} onChange={(width) => up((k) => ({ ...k, cuffs: { ...k.cuffs!, width } }))} /></Row>
                {kit.cuffs && kit.cuffs.style !== 'solid' && (() => {
                  const cf = kit.cuffs, w = cf.width, n = cf.style === 'stripes3' ? 3 : 2
                  const sw = cf.stripeW ?? (cf.style === 'tipped' ? 10 : n === 3 ? 7 : 8)
                  const setC = (patch: Partial<typeof cf>): void => up((k) => ({ ...k, cuffs: { ...k.cuffs!, ...patch } }))
                  return (
                    <>
                      <Row label={cf.style === 'tipped' ? 'Largura do rebordo' : 'Largura de cada risca'}><Slider value={sw} min={1} max={80} onChange={(stripeW) => setC({ stripeW })} /></Row>
                      {cf.style !== 'tipped' && <Row label="Espaçamento"><Slider value={Math.round(cf.gap ?? (n === 3 ? w * 0.25 - sw : w * 0.35 - sw))} min={0} max={120} onChange={(gap) => setC({ gap })} /></Row>}
                      <Row label={cf.style === 'tipped' ? 'Distância da ponta' : 'Distância da ponta (1.ª risca)'}><Slider value={Math.round(cf.offset ?? (cf.style === 'tipped' ? 0 : n === 3 ? w * 0.2 : w * 0.25))} min={0} max={160} onChange={(offset) => setC({ offset })} /></Row>
                      <button className="btn tiny ghost" onClick={() => setC({ stripeW: undefined, gap: undefined, offset: undefined })}>Repor riscas</button>
                    </>
                  )
                })()}
                <StitchEditor value={kit.cuffs?.stitch} onChange={(stitch) => up((k) => ({ ...k, cuffs: { ...k.cuffs!, stitch } }))} />
                <TextureRow label="Tecido" defaults={FABRIC_CUFF} list={LAYER_FABRICS} value={kit.cuffs?.fabric} onChange={(fabric) => up((k) => ({ ...k, cuffs: { ...k.cuffs!, fabric } }))}
                  slots={kit.cuffs?.style !== 'solid' ? { names: ['Cor 1', 'Cor 2'], value: kit.cuffs?.fabricSlots, onChange: (fabricSlots) => up((k) => ({ ...k, cuffs: { ...k.cuffs!, fabricSlots } })) } : undefined} />
              </>
            )}
          </>
        )}
      </>)
  const fabricBody = (<>
        <Row label="Brilho do tecido"><Slider value={kit.shine ?? 0} min={0} max={100} onChange={(shine) => up((k) => ({ ...k, shine: shine || undefined }))} /></Row>
        <div className="muted small">Brilho só na pré-visualização 3D (0 = mate, 100 = brilhante). Cada camada pode ter o seu em "Brilho próprio".</div>
        <TextureRow label="Tecido" list={LAYER_FABRICS} value={kit.fabric ?? undefined} defaults={{ scale: 48, opacity: 0.31 }} onChange={(fabric) => up((k) => ({ ...k, fabric: fabric ?? null }))} />
        {kit.fabric && <Toggle on={kit.fabricShorts !== false} label="Também nos calções" onChange={(v) => up((k) => ({ ...k, fabricShorts: v ? undefined : false }))} />}
        <div className="muted small">O tecido do kit cobre tudo (em luz suave), menos as meias (têm o seu), e as camadas e logótipos com brilho próprio.</div>
        <StitchEditor label="Costura da bainha" def={HEM_STITCH} value={kit.hemStitch ?? undefined} onChange={(hemStitch) => up((k) => ({ ...k, hemStitch: hemStitch ?? null }))} />
        {(kit.fabrics ?? []).some((f) => f.visible) && <div className="muted small">Tecidos e costuras de versões anteriores deste kit:</div>}
        {(kit.fabrics ?? []).filter((f) => f.visible).map((f) => {
          const ch = (patch: Partial<FabricLayer>): void => up((k) => ({ ...k, fabrics: (k.fabrics ?? []).map((x) => (x.id === f.id ? { ...x, ...patch } : x)) }))
          const isAsset = f.source.startsWith('asset:')
          return (
            <div key={f.id} className="layer">
              <div className="layer-head">
                <input type="checkbox" checked={f.visible} onChange={(e) => ch({ visible: e.target.checked })} />
                <b>{isAsset ? assets[f.source.slice(6)]?.name ?? 'PNG' : FABRICS.find((x) => x[0] === f.source)?.[1]}</b>
                <span className="grow" />
                {!isAsset && <button className="btn tiny" onClick={() => setFly({ kind: 'fabric', id: f.id })}>Trocar ▸</button>}
                <button className="btn tiny ghost" onClick={() => up((k) => ({ ...k, fabrics: (k.fabrics ?? []).filter((x) => x.id !== f.id) }))}>✕</button>
              </div>
              {f.visible && (
                <div className="layer-body">
                  <ZonePicker value={f.source === 'seams' && !f.v2 ? [...f.zones, 'shorts', 'socks'] : f.zones} onChange={(zones) => ch({ zones, v2: true })} />
                  <Row label="Intensidade"><Slider value={Math.round(f.opacity * 100)} min={0} max={100} onChange={(v) => ch({ opacity: v / 100 })} /></Row>
                  {f.source !== 'seams' && <Row label="Escala"><Slider value={f.scale} min={25} max={400} onChange={(scale) => ch({ scale })} /></Row>}
                  <Row label="Mistura"><Select value={f.blend as string} options={[['soft-light', 'Luz suave'], ['multiply', 'Multiplicar'], ['overlay', 'Sobrepor'], ['screen', 'Clarear']]} onChange={(b) => ch({ blend: b as GlobalCompositeOperation })} /></Row>
                </div>
              )}
            </div>
          )
        })}
      </>)

  const shirtTab = (
    <>
      <div className="layers-panel">{layerList('torso', [
          { id: 'sleeves', label: 'Mangas', icon: 'sleeves', color: fillMain(F.sleeves, kit.colors.sleeves), setColor: (c) => setFill('sleeves', solid(c)), body: sleevesBody, cam: 'front', movable: kit.base.kind === 'template', mask: kit.sleevePattern.maskLayer ? layerLabel(kit.layers.find((x) => x.id === kit.sleevePattern.maskLayer) ?? kit.layers[0]) : undefined },
          ...(kit.base.kind === 'template' && kit.cuffs && kit.cuffs.style !== 'none' ? [{ id: 'cuffs', label: 'Punhos', icon: 'sleeves' as IconName, color: kit.cuffs.c1, setColor: (c1: string) => up((k) => ({ ...k, cuffs: { ...k.cuffs!, c1 }, colors: { ...k.colors, cuffs: c1 } })), body: cuffsBody, cam: 'sleeve' as CamView }] : []),
          { id: 'collar', label: `Gola ${kit.config.Collar ?? 66}`, icon: 'collar', color: kit.collar?.c1 ?? kit.colors.collar, setColor: (c1) => up((k) => ({ ...k, collar: { ...k.collar!, c1 }, colors: { ...k.colors, collar: c1 } })), body: collarBody, cam: 'collar' },
          { id: 'base', label: 'Base', icon: 'base', color: fillMain(F.shirt, kit.colors.shirt), setColor: (c) => setFill('shirt', solid(c)), body: baseBody },
          { id: 'fabric', label: 'Tecido e costuras', icon: 'fabric', body: fabricBody }
        ])}</div>

    </>
  )

  const shortsTab = (
    <>
      <div className="layers-panel">{layerList('shorts', [
        { id: 'shortsBase', label: 'Base', icon: 'base', movable: kit.base.kind === 'template', color: fillMain(F.shorts, kit.colors.shorts), setColor: (c) => setFill('shorts', solid(c)), body: (<>
        {kit.base.kind === 'template' ? (
          <>
            <FillRow label="Cor base" value={F.shorts ?? solid(kit.colors.shorts)} onChange={(f) => setFill('shorts', f)} />
          </>
        ) : recolorRows('shorts')}
        {kit.fabric && <Toggle on={kit.fabricShorts !== false} label="Tecido do kit nos calções" onChange={(v) => up((k) => ({ ...k, fabricShorts: v ? undefined : false }))} />}
        <StitchEditor label="Costura da bainha" def={SHORTS_HEM_STITCH} value={kit.shortsHem ?? undefined} onChange={(shortsHem) => up((k) => ({ ...k, shortsHem: shortsHem ?? null }))} />
        <StitchEditor label="Costura da braguilha e de trás" def={MID_STITCH} value={kit.shortsMid ?? undefined} onChange={(shortsMid) => up((k) => ({ ...k, shortsMid: shortsMid ?? null }))} />
        {kit.base.kind !== 'template' && <div className="muted small">O tecido do kit (separador da camisola, "Tecido e costuras") também cobre os calções.</div>}
      </>) }
      ])}</div>
    </>
  )

  const lsh = kit.logoShine
  const logosTab = <LogosTab ctx={tctx} lsh={lsh} clean={clean} logos={logos} listOf={listOf} setList={setList} toOthersBtn={toOthersBtn} logoMenu={logoMenu} />
  const numbersTab = <NumbersTab ctx={tctx} importAtlas={importAtlas} sampleName={sampleName} sampleNum={sampleNum} />

  const socksTab = (
    <div className="layers-panel">{layerList('socks', [
      { id: 'socksBase', label: 'Base', icon: 'base', movable: kit.base.kind === 'template', color: fillMain(F.socks, kit.colors.socks), setColor: (c) => setFill('socks', solid(c)), body: (kit.base.kind === 'template' ? <><FillRow label="Cor" value={F.socks ?? solid(kit.colors.socks)} onChange={(f) => setFill('socks', f)} /><Toggle on={!!kit.socksColor2} label="Uma cor por meia" onChange={(v) => up((k) => ({ ...k, socksColor2: v ? k.socksColor2 ?? k.colors.shirt2 : undefined }))} />{kit.socksColor2 && <Row label="Cor da outra meia"><ColorInput value={kit.socksColor2} onChange={(socksColor2) => up((k) => ({ ...k, socksColor2 }))} /></Row>}<TextureRow label="Tecido" list={LAYER_FABRICS} value={kit.socksFabric ?? undefined} defaults={{ scale: 110, opacity: 0.1, mix: 50 }} mix onChange={(socksFabric) => up((k) => ({ ...k, socksFabric: socksFabric ?? null }))} /></> : <>{recolorRows('socks')}<TextureRow label="Tecido" list={LAYER_FABRICS} value={kit.socksFabric ?? undefined} defaults={{ scale: 110, opacity: 0.1, mix: 50 }} mix onChange={(socksFabric) => up((k) => ({ ...k, socksFabric: socksFabric ?? null }))} /></>) }
    ])}</div>
  )




  // ---------------------------------------------------------------- side panels: graphics / patterns / base designs (3D previews)
  const PV = settings?.previewColors ?? ['#ff1493', '#39ff14', '#00e5ff']
  const PVB = settings?.previewBase ?? '#eeeeee'
  const pvKit: KitDesign = {
    ...kit, layers: [], fills: {}, fabrics: [], raglan: undefined, sleeveStitch: undefined,
    colors: { ...kit.colors, shirt: PVB, sleeves: PVB, shorts: PVB, socks: PVB, cuffs: PVB, collar: '#cfcfcf' },
    sleevePattern: { ...kit.sleevePattern, id: 'none' }, shortsPattern: { ...kit.shortsPattern, id: 'none' }, socksPattern: { ...kit.socksPattern, id: 'none' },
    cuffs: { ...(kit.cuffs ?? { c1: PVB, c2: PVB, width: 60 }), style: 'none' }, collar: { style: 'solid', c1: '#cfcfcf', c2: PV[1], c3: PV[2] }
  }
  const stripLogos = (k: KitDesign): KitDesign => ({ ...k, logos: { ...k.logos, sponsors: [], backSponsors: [], sleeveBadges: [], crest: { ...k.logos.crest, enabled: false }, brand: { ...k.logos.brand, enabled: false } } })
  const pv3 = (L: OverlayLayer, P: 'torso' | 'shorts' | 'socks' | 'cuff' | 'side' | 'shoulder', key: string, base: KitDesign = kit): Promise<string> =>
    kitPreview3d({ ...stripLogos(base), layers: [L] }, assets, P, key + JSON.stringify([base.colors, base.config.Collar, base.config.ShortsModel, base === pvKit ? PV : 0]))
  // the grids show every design in the preview colours (Definições → Pré-visualizações) on a plain kit
  let sidePanel: JSX.Element | null = null
  if (userTpl) {
    sidePanel = (
      <Flyout key="usertpl" title="Templates guardados" onClose={() => setUserTpl(null)}>
        <CatGrid items={[
          ...userTpl.map((t) => ({
            id: t.id, label: t.name, category: 'Guardados na app',
            load: () => kitPreview3d(stripLogos({ ...t.kit, slot: kit.slot }), { ...assets, ...t.assets }, 'torso', 'utpl:' + t.id),
            onDelete: async () => { if (await askConfirm(`Apagar o template "${t.name}"?`, { ok: 'Apagar', danger: true })) window.kc.deleteUserTemplate(t.id).then(loadUserTpls) }
          })),
          // PNG textures in KitCreatorData/templates: they become the kit's base image
          ...tplImgs.map((f) => ({
            id: 'img:' + f.path, label: f.name, category: f.category ? 'Texturas PNG · ' + f.category : 'Texturas PNG',
            load: async () => { const a = await previewAssetFromFile(f.path, 1024); return kitPreview3d(stripLogos({ ...kit, layers: [], base: { kind: 'image', imageAssetId: a.id, recolor: [] } }), { ...assets, [a.id]: a }, 'torso', 'timg:' + f.path) }
          }))
        ]} initialCategory="Guardados na app"
          tools={<button className="btn small" title="Põe aqui texturas PNG de 2048×2048 no layout do kit" onClick={async () => window.kc.openPath(await window.kc.templateDirPath())}>Abrir pasta</button>}
          empty={(c) => <>{c.startsWith('Texturas') ? 'Põe texturas PNG (2048×2048, layout do kit) na pasta KitCreatorData\\templates.' : 'Ainda não guardaste nenhum template (Origem → Guardar como template…).'}</>}
          onPick={async (id) => {
          if (id.startsWith('img:')) {
            // a full kit texture: the kit's base becomes this image (logos, numbers and layers stay on top)
            const path = id.slice(4)
            const a = await rawAssetFromFile(path)
            addAsset(a)
            up((k) => ({ ...k, base: { kind: 'image', imageAssetId: a.id, recolor: [] } }))
            notify('ok', 'Template carregado: ' + (tplImgs.find((x) => x.path === path)?.name ?? ''))
            setUserTpl(null)
            return
          }
          const t = userTpl.find((x) => x.id === id)
          if (!t) return
          // the template's design and brand; this kit keeps its crest, sponsors, numbers and slot
          setProject((p) => ({ ...p, assets: { ...p.assets, ...t.assets } }), false)
          up((k) => {
            const d = migrateKit(JSON.parse(JSON.stringify(t.kit)) as KitDesign)
            return { ...d, slot: k.slot, numbers: k.numbers, logos: { ...k.logos, brand: d.logos.brand, shortsBrand: d.logos.shortsBrand, socksBrand: d.logos.socksBrand, sleeveBadges: [...(k.logos.sleeveBadges ?? []).filter((b) => !b.brand), ...(d.logos.sleeveBadges ?? []).filter((b) => b.brand)] }, layers: d.layers.map((l) => ({ ...l })) }
          })
          notify('ok', 'Template carregado: ' + t.name)
          setUserTpl(null)
        }} />
      </Flyout>
    )
  }
  if (texPick) {
    const P = texPick.part
    const close = (): void => setTexPick(null)
    const mk = (more: Partial<OverlayLayer>): OverlayLayer => ({ id: uid(), part: P, visible: true, opacity: 1, color: kit.colors.shirt2, dx: 0, dy: 0, rotation: 0, zones: P === 'torso' ? ['front', 'back'] : undefined, kind: 'shape', ...more })
    // replace mode (the card of a layer): the new design takes the old layer's place, colours, zones, mask, group…
    const target = texPick.replace ? kit.layers.find((l) => l.id === texPick.replace) : undefined
    const add = (L: OverlayLayer): void => {
      if (target) {
        const keep = { id: target.id, visible: target.visible, opacity: target.opacity, color: target.color, colors: target.colors ?? L.colors, fill: target.fill, group: target.group, zones: target.zones, maskLayer: target.maskLayer, maskInvert: target.maskInvert, stitch: target.stitch, fabric: target.fabric, fabricSlots: target.fabricSlots, embroidery: target.embroidery, outlineRelief: target.outlineRelief, shine: target.shine, blend: target.blend, locked: target.locked }
        setLayer(target.id, () => ({ ...L, ...keep }))
        setOpenLayer(target.id); close(); return
      }
      const withFab = L.part === 'socks' && !L.fabric && ['design', 'panel', 'shape', 'pattern', 'texture'].includes(L.kind) ? { ...L, fabric: SOCK_LAYER_FABRIC } : L.kind === 'panel' && L.panel === 'cuffs' && !L.fabric ? { ...L, fabric: CUFF_FABRIC } : L
      up((k) => ({ ...k, layers: [...k.layers, withFab] })); setOpenLayer(L.id); close()
    }
    const fileItems: CatItem[] = texLib.items.map((f) => ({
      id: 'file:' + f.path, label: f.name, category: f.category,
      load: async () => {
        // previews from a small copy of the file (the library has hundreds of big images: out of memory)
        const a = await previewAssetFromFile(f.path)
        if (texPick.kind === 'patterns') {
          const m = await patternMask(a)
          m.asset.id = 'pvm:' + f.path
          return kitPreview3d({ ...stripLogos(pvKit), layers: [mk({ id: 'pv', kind: 'image', fit: 'tile', assetId: m.asset.id, tileTint: m.mono ? 'color' : 'original', color: PV[0], size: 200, gap: 0 })] }, { ...assets, [m.asset.id]: m.asset }, P, 'file2:' + f.path + PV[0] + PVB)
        }
        const img = await loadAsset(a)
        const fit = Math.abs(img.width - img.height) < 4 ? 'uv' : 'part'
        return kitPreview3d({ ...stripLogos(pvKit), layers: [mk({ id: 'pv', kind: 'image', fit, assetId: a.id, color: PV[0] })] }, { ...assets, [a.id]: a }, P, 'gfile:' + f.path + PVB)
      }
    }))
    const empty = texLib.categories.map((c) => ({ c }))
    void empty
    const pickFile = async (path: string, name: string): Promise<void> => {
      if (texPick.kind === 'patterns') {
        const a = await assetFromFile(path)
        const m = await patternMask(a)
        addAsset(m.asset)
        add(mk({ kind: 'image', fit: 'tile', assetId: m.asset.id, tileTint: m.mono ? 'color' : 'original', size: 160, gap: 0, name }))
      } else {
        const a = await rawAssetFromFile(path)
        addAsset(a)
        const img = await loadAsset(a)
        add(mk({ kind: 'image', fit: Math.abs(img.width - img.height) < 4 ? 'uv' : 'part', assetId: a.id, name }))
      }
    }
    let builtin: CatItem[]
    if (texPick.kind === 'patterns') {
      builtin = TEXTURES.map(([id, label]) => ({ id, label, category: 'Incluídos', load: () => pv3(mk({ id: 'pv', kind: 'texture', pattern: id, color: PV[0], opacity: 1, scale: 200 }), P, 'tx2:' + id, pvKit) }))
    } else {
      // everything in one list: base designs, bands and shapes, panels (sides, shoulders, cuffs, hems, sock trims), collar
      const dcol = [kit.colors.shirt2, kit.colors.shirt3, '#ffffff', '#111111', kit.colors.collar]
      builtin = [
        ...DESIGNS.map((d) => ({ id: 'design:' + d.id, label: d.label, category: DESIGN_CAT[d.id] ?? graphicCat(d.group === 'Degradês' ? 'Gradientes' : d.group), load: () => pv3(mk({ id: 'pv', kind: 'design', design: d.id, color: PV[0], colors: PV, stops: d.stops ? [{ c: PV[0], at: 0 }, { c: PV[1], at: 50 }, { c: PV[2], at: 100 }] : undefined }), P, 'ds:' + d.id, pvKit) })),
        ...(P === 'torso' ? SHAPES.filter(([id]) => id !== 'band').map(([id, label]) => ({ id, label, category: SHAPE_CAT[id] ?? 'Faixas & Xadrez', load: () => pv3(mk({ id: 'pv', kind: 'shape', shape: id, size: 60, color: PV[0] }), id === 'panelSides' ? 'side' : id === 'shoulders' ? 'shoulder' : P, 'sh:' + id, pvKit) })) : []),
        ...PANELS.filter((pp) => pp[2] === P && pp[0] !== 'neck').flatMap(([kind, , , size]) => [...PANEL_STYLES.map(([st, stLabel]) => [st, stLabel, undefined] as [string, string, number | undefined]), ...(kind === 'cuffs' ? [['stripes', 'Duas riscas', 2], ['stripes', 'Três riscas', 3]] as [string, string, number][] : [])].map(([st, stLabel, n]) => ({
          id: `panel:${kind}:${st}${n ? ':' + n : ''}`, label: (PANEL_LABEL[kind] ?? '') + ' · ' + stLabel, category: kind === 'cuffs' ? 'Punhos' : kind === 'sides' ? 'Painéis Laterais' : kind === 'shoulders' ? 'Painéis de Ombro' : 'Painéis',
          load: () => pv3({ id: 'pv', kind: 'panel', panel: kind, pstyle: st as PanelStyle, pcount: n, part: P, visible: true, opacity: 1, color: PV[0], colors: [PV[0], PV[1]], size: size * 1.3, panelSleeve: kind === 'shoulders' || undefined }, kind === 'cuffs' ? 'cuff' : kind === 'sides' ? 'side' : kind === 'shoulders' ? 'shoulder' : P, `pn:${kind}:${st}:${n}`, pvKit)
        }))),
        // the cuffs of the kit itself (one colour band at the end of every sleeve)
        ...(P === 'torso' ? CUFF_STYLES.filter(([id]) => id !== 'none').map(([id, label]) => ({ id: 'cuffs:' + id, label: 'Punho do kit · ' + label, category: 'Punhos', load: () => kitPreview3d({ ...stripLogos(pvKit), cuffs: { c1: PV[0], c2: PV[1], width: kit.cuffs?.width ?? 60, style: id as 'solid' } }, assets, 'cuff', 'cs:' + id + JSON.stringify([kit.cuffs?.width, PV, PVB])) })) : []),
        ...(P === 'torso' ? COLLAR_DESIGNS.filter((c) => !c[3]).map(([id, label]) => ({ id: 'collar:' + id, label, category: 'Gola', load: async () => {
          const cs = { style: id, c1: PV[0], c2: PV[1], c3: PV[2] }
          const t = await composeKit({ ...stripLogos(pvKit), collar: cs }, assets, { scale: 0.25 })
          return collarPreview(cfg('Collar', 66), t, 'cd:' + id + JSON.stringify([cs, PVB]))
        } })) : [])
      ]
    }
    const onPick = (id: string): void => {
      if (id.startsWith('file:')) { const f = texLib.items.find((x) => 'file:' + x.path === id); if (f) void pickFile(f.path, f.name); return }
      if (texPick.kind === 'patterns') { add(mk({ kind: 'texture', pattern: id, color: contrastOn(kit.colors.shirt), opacity: 0.35 })); return }
      if (id.startsWith('design:')) {
        const d = designDef(id.slice(7))
        add({ id: uid(), kind: 'design', design: d.id, part: P, visible: true, opacity: 1, color: kit.colors.shirt2, colors: [kit.colors.shirt2, kit.colors.shirt3, '#ffffff'], zones: P === 'torso' ? ['front', 'back'] : undefined, stops: d.stops ? [{ c: kit.colors.shirt2, at: 0 }, { c: kit.colors.shirt, at: 100 }] : undefined })
        return
      }
      if (id.startsWith('panel:')) {
        const [, kind, st, n] = id.split(':')
        const size = PANELS.find((pp) => pp[0] === kind)?.[3] ?? 60
        add({ id: uid(), kind: 'panel', panel: kind as PanelKind, pstyle: st as PanelStyle, pcount: n ? Number(n) : undefined, part: P, visible: true, opacity: 1, color: kit.colors.shirt2, colors: [kit.colors.shirt2, contrastOn(kit.colors.shirt2)], size, panelSleeve: kind === 'shoulders' ? true : undefined })
        return
      }
      if (id.startsWith('cuffs:')) {
        const style = id.slice(6) as NonNullable<KitDesign['cuffs']>['style']
        up((k) => ({ ...k, cuffs: { ...(k.cuffs ?? { c1: k.colors.cuffs, c2: '#ffffff', width: 60 }), style, c2: k.cuffs?.c2 ?? contrastOn(k.colors.cuffs), fabric: k.cuffs?.fabric ?? CUFF_FABRIC, stitch: k.cuffs?.stitch ?? STITCH_DEFAULT } }))
        setOpenLayer('fixed:cuffs'); close(); return
      }
      if (id.startsWith('collar:')) {
        // a collar design is its own layer (the collar row keeps the model and the base colour)
        const style = id.slice(7) as NonNullable<OverlayLayer['collarStyle']>
        const c1 = kit.collar?.c1 ?? kit.colors.collar
        add({ id: uid(), kind: 'collar', collarStyle: style, part: 'torso', visible: true, opacity: 1, color: c1, colors: [c1, contrastOn(c1), kit.colors.shirt2], fabric: COLLAR_FABRIC, stitch: STITCH_DEFAULT })
        return
      }
      add(mk({ kind: 'shape', shape: id as OverlayLayer['shape'], size: 60 }))
    }
    // every library folder shows as a category, even while empty
    const cats = texLib.categories.map((c) => ({ id: 'cat:' + c, label: '', category: c, load: async () => '' }))
    void cats
    const all = [...builtin, ...fileItems.map((f) => ({ ...f, category: texPick.kind === 'graphics' ? graphicCat(f.category) : f.category }))]
      .map((x, i) => [x, i] as const).sort((a, b) => catRank(a[0].category) - catRank(b[0].category) || a[1] - b[1]).map(([x]) => x)
    const withEmpty = [...all, ...texLib.categories.filter((c) => !all.some((x) => x.category === c)).map((c) => ({ id: 'none:' + c, label: '', category: c, load: async () => '' }))]
    // swapping a layer's design: open on that design's category (collar → Gola, stripes → Riscas, cuffs → Punhos…)
    const curId = !target ? undefined
      : target.kind === 'design' ? 'design:' + target.design
      : target.kind === 'collar' ? 'collar:' + target.collarStyle
      : target.kind === 'panel' ? all.find((x) => x.id.startsWith(`panel:${target.panel}:${target.pstyle ?? 'solid'}`))?.id
      : target.kind === 'shape' ? target.shape
      : target.kind === 'texture' ? target.pattern : undefined
    const curCat = curId ? all.find((x) => x.id === curId)?.category : undefined
    sidePanel = (
      <Flyout key={'tp:' + texPick.kind + texPick.part + (texPick.category ?? '') + (texPick.replace ?? '')} title={texPick.kind === 'patterns' ? (target ? 'Padrões — trocar' : 'Padrões') : target ? 'Designs — trocar' : 'Designs'} onClose={close}>
        <CatGrid items={withEmpty.filter((x) => !x.id.startsWith('none:'))} initialCategory={texPick.category ?? curCat} onPick={onPick}
          value={!target ? undefined : target.kind === 'design' ? 'design:' + target.design : target.kind === 'panel' ? `panel:${target.panel}:${target.pstyle ?? 'solid'}${target.pcount && target.pstyle === 'stripes' && target.panel === 'cuffs' && (target.pcount === 2 || target.pcount === 3) ? ':' + target.pcount : ''}` : target.kind === 'shape' ? target.shape : target.kind === 'collar' ? 'collar:' + target.collarStyle : undefined}
          tools={<>
            <button className="btn small" title="Abrir a pasta para pores aqui as tuas imagens" onClick={() => texLib.root && window.kc.openPath(texLib.root)}>Abrir pasta</button>
            <button className="btn small" title="Voltar a ler as pastas" onClick={() => window.dispatchEvent(new Event('kc:library'))}>Atualizar</button>
          </>}
          empty={(c) => <>A categoria "{c || 'Todos'}" ainda não tem imagens. Põe-nas em <code>{texLib.root}\{c}</code>.</>} />
      </Flyout>
    )
  } else if (designPick) {
    const DL = kit.layers.find((x) => x.id === designPick)
    if (DL) {
      const P = (DL.part === 'shorts' || DL.part === 'socks' ? DL.part : 'torso') as 'torso' | 'shorts' | 'socks'
      sidePanel = (
        <Flyout key={'dp:' + DL.id} title="Design base" onClose={() => setDesignPick(null)}>
          <CatGrid value={DL.design} items={DESIGNS.map((d) => ({
            id: d.id, label: d.label, category: d.group,
            load: () => pv3({ ...DL, id: 'pv', design: d.id, p: {}, opacity: 1, visible: true, group: undefined, maskLayer: undefined, stops: d.stops ? DL.stops ?? [{ c: kit.colors.shirt2, at: 0 }, { c: kit.colors.shirt, at: 100 }] : DL.stops }, P, 'ds:' + d.id + JSON.stringify([DL.colors, DL.zones]))
          }))} onPick={(id) => { const nd = designDef(id); setLayer(DL.id, (x) => ({ ...x, design: nd.id, p: {}, stops: nd.stops && !x.stops ? [{ c: kit.colors.shirt2, at: 0 }, { c: kit.colors.shirt, at: 100 }] : x.stops })) }} />
        </Flyout>
      )
    }
  }
  // colour picker: "apply to all" swaps one colour everywhere in this kit; presets = kit + team colours
  const colorCtx = {
    applyAll: (from: string, to: string): void => {
      swapColor(from, to)
      notify('ok', `${from} → ${to} em todo o equipamento`)
    },
    presets: [
      ...([['Camisola', kit.colors.shirt], ['Secundária', kit.colors.shirt2], ['Terciária', kit.colors.shirt3], ['Mangas', kit.colors.sleeves], ['Gola', kit.colors.collar], ['Calções', kit.colors.shorts], ['Meias', kit.colors.socks]] as [string, string][]).map(([name, color]) => ({ name: 'Kit · ' + name, color })),
      ...teamColors.map((color) => ({ name: 'Equipa · ' + color, color }))
    ] as NamedColor[]
  }
  return (
    <ColorCtx.Provider value={colorCtx}>
    {ctx && (() => {
      const L = ctx.layer ? kit.layers.find((x) => x.id === ctx.layer) : undefined
      const copy = (): void => {
        if (!L) return
        const block = L.kind === 'group' ? normalizeGroups(kit.layers).filter((x) => x.id === L.id || x.group === L.id) : [{ ...L, group: undefined }]
        layerClipboard = { layers: JSON.parse(JSON.stringify(block)), assets: Object.fromEntries(block.filter((x) => x.assetId && assets[x.assetId]).map((x) => [x.assetId!, assets[x.assetId!]])) }
        notify('ok', block.length > 1 ? `${block.length} camadas copiadas` : 'Camada copiada')
      }
      const paste = (): void => {
        const cb = layerClipboard
        if (!cb) return
        // new ids (a group keeps its members), the layers go to this part, just above the clicked row
        const ids = new Map(cb.layers.map((x) => [x.id, uid()]))
        const P = ctx.part
        const fresh = cb.layers.map((x) => ({ ...x, id: ids.get(x.id)!, group: x.group ? ids.get(x.group) : undefined, maskLayer: x.maskLayer && ids.has(x.maskLayer) ? ids.get(x.maskLayer) : undefined, part: P === 'torso' ? (x.part === 'shorts' || x.part === 'socks' ? 'torso' : x.part) : P, zones: P === 'torso' ? x.zones ?? ['front', 'back'] : undefined } as OverlayLayer))
        setProject((p) => ({ ...p, assets: { ...p.assets, ...cb.assets } }), false)
        up((k) => {
          const ls = normalizeGroups(k.layers)
          const at = L ? (() => { const i = ls.findIndex((x) => x.id === L.id); const end = L.kind === 'group' ? i + ls.filter((x) => x.group === L.id).length : i; return end + 1 })() : ls.length
          return { ...k, layers: normalizeGroups([...ls.slice(0, at), ...fresh, ...ls.slice(at)]) }
        })
        notify('ok', fresh.length > 1 ? `${fresh.length} camadas coladas` : 'Camada colada')
      }
      return (
        <div className="ctx-menu" style={{ left: ctx.x, top: ctx.y }} onPointerDown={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}>
          <button disabled={!L} onClick={() => { copy(); setCtx(null) }}>{L?.kind === 'group' ? 'Copiar grupo' : 'Copiar camada'}</button>
          <button disabled={!layerClipboard} onClick={() => { paste(); setCtx(null) }}>Colar{layerClipboard && layerClipboard.layers.length > 1 ? ` (${layerClipboard.layers.length} camadas)` : ' camada'}</button>
          <button disabled={!L} onClick={() => { if (L) up((k) => ({ ...k, layers: duplicateLayer(k.layers, L) })); setCtx(null) }}>{L?.kind === 'group' ? 'Duplicar grupo' : 'Duplicar camada'}</button>
          <div className="ctx-sep" />
          <button className="danger" disabled={!L} onClick={async () => {
            setCtx(null)
            if (!L) return
            if (L.kind === 'group' && kit.layers.some((x) => x.group === L.id) && !(await askConfirm('Apagar o grupo e todas as camadas dele? (Para manter as camadas usa "Desagrupar".)', { ok: 'Apagar', danger: true }))) return
            up((k) => ({ ...k, layers: k.layers.filter((x) => x.id !== L.id && x.group !== L.id) }))
            setSel(null); setOpenLayer(null)
          }}>{L?.kind === 'group' ? 'Apagar grupo' : 'Apagar camada'}</button>
        </div>
      )
    })()}
    {setsOpen && <LayerSetPicker onClose={() => setSetsOpen(false)} onInsert={(s, withColors) => {
      const { layers, assets: na } = instantiateSet(s)
      const c = withColors ? s.colors ?? {} : {}
      setProject((p) => ({ ...p, assets: { ...p.assets, ...na }, kits: p.kits.map((k) => {
        if (k.slot !== kit.slot) return k
        const colors = { ...k.colors }
        if (c.torso) { colors.shirt = c.torso; colors.collar = c.torso }
        if (c.sleeves) { colors.sleeves = c.sleeves; colors.cuffs = c.sleeves }
        if (c.shorts) colors.shorts = c.shorts
        if (c.socks) colors.socks = c.socks
        return { ...k, colors, layers: [...k.layers, ...layers] }
      }) }))
      setSetsOpen(false)
      notify('ok', `${layers.length} camada(s) inseridas: ${s.name}`)
    }} />}
    {kitlabFile && <KitlabImportModal file={kitlabFile} onClose={() => setKitlabFile(null)} />}
    {logoCtx && (() => {
      const { lp, set, key, i } = logoCtx
      const close = (): void => setLogoCtx(null)
      const cb = logoClipboard
      return (
        <div className="ctx-menu" style={{ left: logoCtx.x, top: logoCtx.y }} onPointerDown={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}>
          <button onClick={() => { logoClipboard = { lp: JSON.parse(JSON.stringify(lp)), asset: lp.assetId ? assets[lp.assetId] : undefined }; notify('ok', 'Logo copiado'); close() }}>Copiar logo</button>
          <button disabled={!cb} onClick={() => {
            if (!cb) return
            if (cb.asset) addAsset(cb.asset)
            // the copied look over this one (this row keeps its own place: side / spot / position in the back)
            set({ ...lp, ...cb.lp, side: lp.side ?? cb.lp.side, spot: lp.spot ?? cb.lp.spot, place: lp.place ?? cb.lp.place, brand: lp.brand, alsoShorts: lp.alsoShorts, alsoSocks: lp.alsoSocks, alsoSleeves: lp.alsoSleeves })
            notify('ok', 'Logo colado'); close()
          }}>Colar aqui</button>
          {key && <button disabled={!cb} onClick={() => { if (!cb) return; if (cb.asset) addAsset(cb.asset); setLogos((l) => ({ ...l, [key]: [...(l[key] ?? []), { ...cb.lp, brand: undefined }] })); notify('ok', 'Logo colado como novo'); close() }}>Colar como novo</button>}
          {key && i !== undefined && <button onClick={() => { setLogos((l) => { const list = l[key] ?? []; return { ...l, [key]: [...list.slice(0, i + 1), { ...list[i], brand: undefined, dy: list[i].dy + 60 }, ...list.slice(i + 1)] } }); close() }}>Duplicar</button>}
          {key && <button onClick={() => { toOtherKits(key, lp); close() }}>Adicionar aos outros kits</button>}
        </div>
      )
    })()}
    {vecEdit && (() => {
      const V = kit.layers.find((x) => x.id === vecEdit)
      if (!V) return null
      // shapes in texture space are shown in the pen editor scaled to fill it, and put back when applied
      const uv = V.vspace === 'uv' ? uvToUnit(V.vpaths ?? []) : null
      return <VectorEditor value={uv ? uv.paths : V.vpaths ?? []} color={fillMain(V.fill, V.color)} onClose={() => setVecEdit(null)} onApply={(vpaths) => { setLayer(V.id, (x) => ({ ...x, vpaths: uv ? uv.back(vpaths) : vpaths })); setVecEdit(null) }} />
    })()}
    <div className="editor">
      <aside className="panel" style={{ width }}>
        <div className="panel-head">
          <div className="team-title"><b>{project.teamName}</b>{!presetMode && !tplMode && !lsMode && <span className="muted">#{project.teamId}</span>}{dirty && <span className="dirty">● por guardar</span>}</div>
          {lsMode && <div className="preset-banner">A editar um conjunto de camadas da biblioteca. Podes mudar, vetorizar (Converter em vetor), acrescentar e apagar camadas; "Guardar" grava as alterações no conjunto.</div>}
          {tplMode && <div className="preset-banner">A editar um template guardado (sem emblema nem patrocinadores). "Guardar" grava as alterações no template.</div>}
          {presetMode && <div className="preset-banner">Templates do kit novo: cada equipamento aqui (Principal, Alternativo, 3.º, 4.º, GR) é o template desse tipo. "Guardar" passa a usá-los nos kits novos, com as cores de cada equipa.</div>}
          <div className="slot-tabs">
            {project.kits.map((k) => (
              <button key={k.slot} className={'slot-tab' + (k.slot === kit.slot ? ' active' : '')} onClick={() => setActiveSlot(k.slot)}>
                <span className="swatch" style={{ background: fillMain(k.fills?.shirt, k.colors.shirt) }} />{SLOT_LABEL[k.slot] ?? k.slot}
              </button>
            ))}
            <select className="slot-add" value="" onChange={(e) => e.target.value && addSlot(e.target.value)}>
              <option value="">+ kit</option>
              {ALL_SLOTS.filter((s) => !project.kits.some((k) => k.slot === s)).map((s) => <option key={s} value={s}>{SLOT_LABEL[s]}</option>)}
            </select>
          </div>
          <div className="cat-tabs">
            {TABS.map(([t, label, view]) => <button key={t} className={'icon-tab' + (tab === t ? ' active' : '')} title={label} aria-label={label} onClick={() => { setTab(t); go(view); setFly(null) }}><Icon name={TAB_ICONS[t]} size={18} /><span className="tab-l">{TAB_SHORT[t]}</span></button>)}
          </div>
        </div>
        <div className="panel-scroll">
          {tab === 'origin' ? originTab : tab === 'shirt' ? shirtTab : tab === 'shorts' ? shortsTab : tab === 'socks' ? socksTab : tab === 'logos' ? logosTab : tab === 'numbers' ? numbersTab : armbandTab}
        </div>
        <div className="resize-handle" onMouseDown={startDrag} title="Arrastar para redimensionar" />
      </aside>

      {sidePanel}
      {fly && (
        <Flyout title={flyTitle} onClose={() => setFly(null)} extra={flyExtra}>
          <PreviewGrid items={items} value={value} onPick={pick} />
          {fly.kind === 'numberSet' && !numberSets.length && <div className="muted pad">Não encontrei conjuntos de números nas pastas do kit-server.</div>}
        </Flyout>
      )}

      <section className="stage">
        <div className="stage-bar">
          <div className="seg">
            <button className={mode === '3d' ? 'active' : ''} onClick={() => setMode('3d')}>3D</button>
            <button className={mode === '2d' ? 'active' : ''} onClick={() => setMode('2d')}>Textura</button>
          </div>

          <Pop label="Vista" icon="eye" title="Mostrar ou esconder partes, luz e fundo da pré-visualização">
            {() => mode === '2d' ? (
              <MenuList items={[
                { label: 'Malha 3D', checked: showMesh, keep: true, title: 'Mostrar ou esconder a malha (contornos) do modelo 3D sobre a textura', onClick: () => { const v = !showMesh; setShowMesh(v); try { localStorage.setItem('kc.mesh3d', v ? '1' : '0') } catch { /* ignore */ } } },
                { label: 'Mostrar tecidos', checked: showFabric, keep: true, title: 'Mostrar ou esconder a textura dos tecidos (no 3D e na textura)', onClick: () => { const v = !showFabric; setShowFabric(v); try { localStorage.setItem('kc.showFabric', v ? '1' : '0') } catch { /* ignore */ } } },
                { label: 'Mostrar costuras', checked: showStitch, keep: true, title: 'Mostrar ou esconder as costuras (no 3D e na textura)', onClick: () => { const v = !showStitch; setShowStitch(v); try { localStorage.setItem('kc.showStitch', v ? '1' : '0') } catch { /* ignore */ } } }
              ]} />
            ) : (
              <>
                <MenuList items={[
                  { label: 'Manga comprida', checked: longSleeves, keep: true, onClick: () => setLongSleeves(!longSleeves) },
                  { label: 'Camisola por dentro dos calções', checked: tucked, keep: true, title: 'Só na pré-visualização', onClick: () => { const v = !tucked; setTucked(v); try { localStorage.setItem('kc.tucked', v ? '1' : '0') } catch { /* ignore */ } } },
                  { label: 'Braçadeira', checked: !!ab.show, keep: true, title: 'Mostrar ou esconder a braçadeira de capitão no 3D', onClick: () => setAb({ show: !ab.show }) },
                  { label: 'Esconder calções', checked: view3d.hideShorts, keep: true, onClick: () => setView3d({ hideShorts: !view3d.hideShorts }) },
                  { label: 'Esconder meias', checked: view3d.hideSocks, keep: true, onClick: () => setView3d({ hideSocks: !view3d.hideSocks }) }
                ]} />
                <div className="pop-sep" />
                <div className="pop-body">
                  <label className="check"><input type="checkbox" checked={showNames} onChange={(e) => setShowNames(e.target.checked)} /> Nome e número</label>
                  {showNames && (
                    <>
                      <Row label="Nome"><input className="np-name" value={sampleName} maxLength={16} onChange={(e) => setSampleName(e.target.value.toUpperCase().replace(/[^A-Z. ]/g, ''))} title="Nome de exemplo" /></Row>
                      <Row label="Número"><input className="np-num" value={sampleNum} maxLength={2} onChange={(e) => setSampleNum(e.target.value.replace(/\D/g, ''))} title="Número de exemplo" /></Row>
                    </>
                  )}
                </div>
              </>
            )}
          </Pop>
          <div className="grow" />
          <button className="btn ghost" disabled={!past.length} onClick={undo} title="Desfazer (Ctrl+Z)" aria-label="Desfazer"><Icon name="undo" size={16} /></button>
          <button className="btn ghost" disabled={!future.length} onClick={redo} title="Refazer (Ctrl+Y)" aria-label="Refazer"><Icon name="redo" size={16} /></button>
          <span className="hist-wrap">
            <button className={'btn ghost' + (histOpen ? ' active' : '')} disabled={!past.length && !future.length} onClick={() => setHistOpen(!histOpen)} title="Histórico: volta atrás ou para a frente nas alterações" aria-label="Histórico"><Icon name="history" size={16} /></button>
            {histOpen && (() => {
              const all = [...past, project, ...future]
              const cur = past.length
              const from = Math.max(0, all.length - 120)
              return (
                <div className="hist-pop" onPointerDown={(e) => e.stopPropagation()}>
                  <div className="hist-head"><b>Histórico</b><span className="muted small">{all.length - 1} passos</span></div>
                  <div className="hist-list">
                    {all.slice(from).map((p, j) => {
                      const i = from + j
                      const t = stepTime.get(p)
                      return (
                        <button key={i} className={'hist-item' + (i === cur ? ' cur' : i > cur ? ' fut' : '')} onClick={() => jumpHistory(i)}>
                          <span>{describeStep(i ? all[i - 1] : undefined, p)}</span>
                          <span className="muted small">{t ? new Date(t).toLocaleTimeString().slice(0, 8) : ''}</span>
                        </button>
                      )
                    }).reverse()}
                  </div>
                </div>
              )
            })()}
          </span>
          <Pop label="Exportar" icon="download" align="right" title="Guardar imagens e ficheiros deste kit">
            {(close) => (
              <MenuList close={close} items={[
                { label: 'PNG da textura', icon: 'image', onClick: async () => {
                  if (!kit) return
                  const b = await (await composeKit(kit, project.assets)).convertToBlob({ type: 'image/png' })
                  const p = await window.kc.saveFile(`${project.teamName}_${kit.slot}.png`, new Uint8Array(await b.arrayBuffer()))
                  if (p) notify('ok', 'PNG guardado: ' + p)
                } },
                { label: 'PNG da vista 3D', icon: 'camera', disabled: mode !== '3d', hint: mode !== '3d' ? 'só em 3D' : undefined, title: 'Guarda a vista 3D atual como PNG (fundo transparente)', onClick: async () => {
                  const b = await shot3d.current?.()
                  if (!b) return
                  const p = await window.kc.saveFile(`${project.teamName}_${kit.slot}_3d.png`, new Uint8Array(await b.arrayBuffer()))
                  if (p) notify('ok', 'Imagem guardada: ' + p)
                } },
                'sep',
                { label: 'Ficheiro .kitlab…', icon: 'upload', title: 'Grava este equipamento com tudo o que usa num único ficheiro', onClick: exportKitlabNow }
              ]} />
            )}
          </Pop>
          <Pop iconOnly icon="more" title="Mais ações" align="right">
            {(close) => (
              <MenuList close={close} items={[
                { label: 'Descartar alterações', icon: 'refresh', disabled: !dirty || !savedProject, title: 'Volta ao último estado guardado', onClick: async () => { if (await askConfirm('Descartar todas as alterações por guardar desta equipa?', { ok: 'Descartar', danger: true })) discardAll() } },
                'sep',
                { label: 'Eliminar este kit…', icon: 'trash', danger: true, disabled: project.kits.length < 2, title: 'Apaga este equipamento da equipa', onClick: async () => {
                  if (!(await askConfirm(`Eliminar o equipamento ${SLOT_LABEL[kit.slot] ?? kit.slot}? (Só fica definitivo quando guardares.)`, { ok: 'Eliminar', danger: true }))) return
                  setProject((p) => ({ ...p, kits: p.kits.filter((k) => k.slot !== kit.slot) }))
                  setActiveSlot(project.kits.find((k) => k.slot !== kit.slot)!.slot)
                } }
              ]} />
            )}
          </Pop>
          <button className="btn primary save-btn" disabled={busy || !dirty} onClick={async () => { await doSave(); if (useApp.getState().toast?.kind !== 'err') { setSavedFlash(true); setTimeout(() => setSavedFlash(false), 1600) } }}>
            {busy ? 'A guardar…' : savedFlash ? <><Icon name="check" size={14} /> Guardado</> : 'Guardar'}
          </button>
          <button className="btn ghost" aria-label="Fechar o editor" onClick={() => setView(presetMode ? 'settings' : tplMode || lsMode ? 'library' : 'teams')} title={presetMode ? 'Voltar às Definições' : tplMode || lsMode ? 'Voltar à Biblioteca' : 'Voltar às equipas'}><Icon name="close" size={15} /></button>
        </div>
        <div className="viewport">
          {mode === '3d'
            ? <KitViewer texture={tex} version={texV} sharedTexture={() => sharedTexRef.current} collar={cfg('Collar', 66)} longSleeves={longSleeves} shortsModel={cfg('ShortsModel', 1)} camera={cam} armband={!!ab.show} tucked={tucked} tight={cfg('TightKit', 1) === 1} kappa={cfg('ShortSleevesModel', 1) === 2} shine={kit.shine ?? 0} shineMap={shineMap} relief={reliefMap} autoRotate={spin} snapshot={setShot3d} light={light} lightPreset={view3d.preset} env={view3d.env} background={view3d.bg || null} hideShorts={view3d.hideShorts} hideSocks={view3d.hideSocks} sockKnit={!!kit.socksFabric && showFabric} sockScale={kit.socksFabric?.scale ?? 100} sockStrength={Math.round(((kit.socksFabric?.opacity ?? 0.1) / 0.1) * 100)} sockMix={kit.socksFabric?.mix ?? 50} sockCover={sockCover} />
            : <TexView reference={reference} tex={tex} version={texV} bg={texBg} showBg={showTexBg} islands={islands} outline={showMesh ? meshImg : showOutline ? tplOutline : null} tool={tool} setTool={setTool} onPick={onPickColor} onDebug={() => setDbgTick((t) => t + 1)}
              onBrush={(e) => {
                if (e.type === 'down') {
                  // paint into the open drawing layer, or start a new one
                  let L = kit.layers.find((l) => l.id === openLayer && l.kind === 'freeform')
                  if (!L) {
                    L = { id: uid(), kind: 'freeform', part: 'torso', visible: true, opacity: 1, color: kit.colors.shirt2, size: 24, strokes: [] }
                    const nl = L
                    up((k) => ({ ...k, layers: [...k.layers, nl] }))
                    setOpenLayer(L.id)
                  }
                  strokeRef.current = { id: L.id, pts: [Math.round(e.x), Math.round(e.y)], w: L.size ?? 24, color: fillMain(L.fill, L.color) }
                  setStrokeTick((t) => t + 1)
                } else if (e.type === 'move' && strokeRef.current) {
                  const p = strokeRef.current.pts, lx = p[p.length - 2], ly = p[p.length - 1]
                  if (Math.hypot(e.x - lx, e.y - ly) < 2) return
                  p.push(Math.round(e.x), Math.round(e.y))
                  setStrokeTick((t) => t + 1)
                } else if (e.type === 'up' && strokeRef.current) {
                  const st = strokeRef.current
                  strokeRef.current = null
                  setLayer(st.id, (x) => ({ ...x, strokes: [...(x.strokes ?? []), { pts: st.pts, w: st.w, ...(brushErase ? { erase: true } : {}) }] }))
                  setStrokeTick((t) => t + 1)
                }
              }}
              onSelect={(e) => {
                const dimOf = (id: string): { w: number; h: number } | undefined => dims[id]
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
                const st = strokeRef.current
                if (st && st.pts.length >= 2) {
                  // live preview of the stroke being drawn
                  g.save()
                  g.lineCap = g.lineJoin = 'round'
                  g.lineWidth = st.w
                  g.strokeStyle = g.fillStyle = brushErase ? 'rgba(128,128,128,0.6)' : st.color
                  g.beginPath(); g.moveTo(st.pts[0], st.pts[1])
                  for (let i = 2; i < st.pts.length; i += 2) g.lineTo(st.pts[i], st.pts[i + 1])
                  if (st.pts.length === 2) { g.arc(st.pts[0], st.pts[1], st.w / 2, 0, Math.PI * 2); g.fill() } else g.stroke()
                  g.restore()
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
          <TeamColors colors={teamColors} />
          <ReferenceWindow picking={mode === '2d' && tool === 'picker'} onPick={onPickColor} />
          <div className="view-tools">
            <Pop iconOnly icon="image" title="Imagem de referência: carregar de um ficheiro ou de um endereço da net, mostrar / esconder">{() => <RefMenu />}</Pop>
            {mode === '3d' && (
              <Pop iconOnly icon="sun" title="Luz, ambiente e fundo da pré-visualização">
                {() => (
                  <div className="pop-body">
                  <Row label="Luz"><Select value={view3d.preset} options={LIGHT_PRESETS} onChange={(preset) => setView3d({ preset })} /></Row>
                  <Row label="Intensidade"><Slider value={light} min={0} max={100} onChange={(v) => { setLight(v); try { localStorage.setItem('kc.light2', String(v)) } catch { /* ignore */ } }} /></Row>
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
      </section>
    </div>
    </ColorCtx.Provider>
  )
}
