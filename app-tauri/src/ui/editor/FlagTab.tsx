/** A corner flag's side panel: "Opções gerais" (where it shows) and "Camadas" (base, pole and the layers). */
import { memo, useEffect, useState } from 'react'
import { useApp } from '../../state'
import { solid, fillMain, type FlagLook, type FlagShape } from '../../model/design'
import { LAYER_FABRICS } from '../../compositor/fabric'
import { emblemAsset, poleColors, sourceAtlas } from '../../flag'
import { FLAG_SHAPES } from '../../flagShape'
import { Row, ColorInput, Select, Slider } from '../common'
import { FillRow } from '../FillInput'
import { RecolorRows } from './RecolorRows'
import { LayerList, type ListProps } from './LayerList'
import { TextureRow, Toggle } from './parts'
import { compsOf, designOf, loadCatalog, type Catalog } from '../cf/flags'
import { choices } from '../cf/CfTab'
import { flagItems, flagKey } from '../cf/flagItems'
import { PickModal } from '../comp/shared'
import type { CfFlag } from '@shared/ipc'
import type { TabCtx } from './ctx'

export const FlagTab = memo(function FlagTab({ tab, ctx, partPal, listProps }: { tab: 'general' | 'layers'; ctx: TabCtx; partPal: Record<string, string[]>; listProps: ListProps }): JSX.Element | null {
  const { kit, setFill, up, addAsset, notify } = ctx
  const meta = useApp((s) => s.editingFlag)
  const setFlag = useApp((s) => s.setFlag)
  const [cat, setCat] = useState<Catalog>({ comps: [], teams: [], colors: {} })
  useEffect(() => { void loadCatalog().then(setCat).catch(() => undefined) }, [])
  // the flags to pick one to copy from
  const [copy, setCopy] = useState<CfFlag[] | null>(null)
  const [original, setOriginal] = useState<[string, string]>(['#c4c4c4', '#cc3720'])
  useEffect(() => { if (meta) void sourceAtlas(meta.from, meta.targets[0] ?? 'common').then((a) => setOriginal(poleColors(a))).catch(() => undefined) }, [meta?.from.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const look = kit.flag
  if (!meta || !look) return null
  const F = kit.fills ?? {}
  const rules = meta.rules
  const setRules = (patch: Partial<typeof rules>): void => setFlag({ rules: { ...rules, ...patch } })
  const set = (patch: Partial<FlagLook>): void => up((k) => ({ ...k, flag: { ...k.flag!, ...patch } }))
  const setCrest = (patch: Partial<FlagLook['crest']>): void => up((k) => ({ ...k, flag: { ...k.flag!, crest: { ...k.flag!.crest, ...patch } } }))
  const club = cat.teams.find((t) => t.id === rules.teams[0])
  const comps = compsOf(rules.comps, cat.comps)
  const toggleCrest = async (on: boolean): Promise<void> => {
    if (!on || look.crest.assetId) { setCrest({ on }); return }
    try {
      const a = await emblemAsset(club ? { team: club.id } : { comp: comps[0]?.id }, meta.title)
      if (!a) { notify('err', 'O jogo não tem emblema para este clube ou competição.'); return }
      addAsset(a)
      setCrest({ on: true, assetId: a.id })
    } catch (e) { notify('err', String((e as Error)?.message ?? e)) }
  }
  const fail = (e: unknown): void => notify('err', String((e as Error)?.message ?? e))
  const askCopy = (): void => { void window.kc.cfList().then((l) => setCopy(l.flags)).catch(fail) }
  /** The look of another flag over this one, which keeps its club or competition. */
  const copyFrom = async (key: string): Promise<void> => {
    const f = copy?.find((x) => flagKey(x) === key)
    setCopy(null)
    if (!f) return
    try {
      const d = await designOf(f)
      Object.values(d.assets).forEach(addAsset)
      up(() => ({ ...d.kit, slot: kit.slot }))
      setFlag({ mirror: d.mirror, pole: d.pole, cap: d.cap, from: d.from })
      notify('ok', 'Bandeira copiada')
    } catch (e) { fail(e) }
  }
  const byGroup = new Map<string, Catalog['comps']>()
  for (const c of cat.comps) if (c.siderIds.length) byGroup.set(c.group, [...(byGroup.get(c.group) ?? []), c])

  const general = (
    <div className="layer-body pm">
      <button className="btn small" onClick={askCopy}>Copiar uma bandeira…</button>
      <div className="pm-sep" />
      {copy && <PickModal wide title="Que bandeira copiar?" items={flagItems(copy, cat)} onClose={() => setCopy(null)} onPick={(k) => void copyFrom(k)} />}
      {club ? <>
        <Row label="Clube">
          <select data-notr value={club.id} onChange={(e) => setRules({ teams: [Number(e.target.value)] })}>
            {choices('team', cat).map(([g, list]) => <optgroup key={g} label={g}>{list.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)}
          </select>
        </Row>
        <div className="muted small">Aparece nos jogos em casa deste clube, em qualquer estádio.</div>
        <Row label="Competição">
          <select value="" onChange={(e) => { const c = cat.comps.find((x) => String(x.id) === e.target.value); if (c) setRules({ comps: [...new Set([...rules.comps, ...c.siderIds])] }) }}>
            <option value="">＋ Juntar competição…</option>
            {[...byGroup].map(([g, list]) => <optgroup key={g} label={g}>{list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}
          </select>
        </Row>
        <div className="chips">{comps.map((c) => <button key={c.id} className="btn tiny" data-notr title="Tirar" onClick={() => setRules({ comps: rules.comps.filter((x) => !c.siderIds.includes(x)) })}>{c.name} ✕</button>)}</div>
        <div className="muted small">{comps.length ? 'Só aparece nas competições escolhidas.' : 'Sem competições escolhidas: aparece em todas.'}</div>
      </> : comps.length ? <>
        <Row label="Competição"><b data-notr>{comps[0].name}</b></Row>
        <div className="muted small">Aparece nos jogos desta competição, em qualquer estádio, quando o clube da casa não tem bandeira própria.</div>
      </> : <div className="muted small">{rules.always ? 'Aparece em todos os jogos sem outra bandeira.' : 'Esta bandeira não tem clube nem competição.'}</div>}
      {look.shape === 'rect' && <label className="check" title="As duas faces do pano mostram a mesma textura, uma ao contrário; liga se no jogo se vir virada do lado que queres"><input type="checkbox" checked={meta.mirror} onChange={(e) => setFlag({ mirror: e.target.checked })} /> Espelhar pano</label>}
    </div>
  )

  const baseBody = (<>
    {kit.base.kind === 'template' ? <FillRow label="Cor base" value={F.shirt ?? solid(kit.colors.shirt)} onChange={(f) => setFill('shirt', f)} /> : <RecolorRows ctx={ctx} group="shirt" partPal={partPal} />}
    <Row label="Feitio"><Select value={look.shape} options={FLAG_SHAPES.map((s) => [s.id, s.label] as [FlagShape, string])} onChange={(shape) => set({ shape, crest: { ...look.crest, dx: 0, dy: 0 } })} /></Row>
    <div className="pm-sep" />
    <Toggle on={look.crest.on} label="Emblema" onChange={(v) => void toggleCrest(v)} />
    {look.crest.on && <>
      <Row label="Tamanho"><Slider value={look.crest.size} min={10} max={200} onChange={(size) => setCrest({ size })} /></Row>
      <Row label="Deslocamento (x)"><Slider value={look.crest.dx} min={-320} max={320} snaps={[0]} onChange={(dx) => setCrest({ dx })} /></Row>
      <Row label="Deslocamento (y)"><Slider value={-look.crest.dy} min={-270} max={270} snaps={[0]} onChange={(y) => setCrest({ dy: -y })} /></Row>
      <Row label="Rotação"><Slider value={look.crest.rotation} min={-180} max={180} snaps={[0]} onChange={(rotation) => setCrest({ rotation })} /></Row>
      <Toggle on={!!look.crest.line} label="Contorno" onChange={(v) => setCrest({ line: v ? 8 : 0 })} />
      {!!look.crest.line && <>
        <Row label="Cor do contorno"><ColorInput value={look.crest.lineColor ?? '#ffffff'} onChange={(lineColor) => setCrest({ lineColor })} /></Row>
        <Row label="Espessura"><Slider value={look.crest.line} min={1} max={30} onChange={(line) => setCrest({ line })} /></Row>
      </>}
    </>}
    <div className="pm-sep" />
    <Row label="Parte do poste"><Select value={look.sleeve ? 'color' : 'same'} options={[['same', 'Igual à bandeira'], ['color', 'Outra cor']]} onChange={(v) => set({ sleeve: v === 'color' ? '#e6e6ee' : '' })} /></Row>
    {look.sleeve && <Row label="Cor"><ColorInput value={look.sleeve} onChange={(sleeve) => set({ sleeve })} /></Row>}
    <div className="pm-sep" />
    <Toggle on={look.stitch.on} label="Costura à volta" onChange={(on) => set({ stitch: { ...look.stitch, on } })} />
    {look.stitch.on && <>
      <Row label="Cor da costura"><ColorInput value={look.stitch.color} onChange={(color) => set({ stitch: { ...look.stitch, color } })} /></Row>
      <Row label="Escala"><Slider value={look.stitch.scale ?? 100} min={40} max={250} snaps={[100]} onChange={(scale) => set({ stitch: { ...look.stitch, scale } })} /></Row>
      <Row label="Intensidade"><Slider value={look.stitch.opacity ?? 100} min={10} max={100} onChange={(opacity) => set({ stitch: { ...look.stitch, opacity } })} /></Row>
    </>}
    <TextureRow label="Tecido" list={LAYER_FABRICS} value={look.fabric ?? undefined} onChange={(fabric) => set({ fabric: fabric ?? null })} />
    <Row label="Textura (dobras)"><Slider value={look.folds} min={0} max={100} onChange={(folds) => set({ folds })} /></Row>
  </>)
  const poleBody = (<>
    <Row label="Cor do poste"><ColorInput value={meta.pole || original[0]} onChange={(pole) => setFlag({ pole })} /></Row>
    <Row label="Cor da tampa"><ColorInput value={meta.cap || original[1]} onChange={(cap) => setFlag({ cap })} /></Row>
    {(meta.pole || meta.cap) && <button className="btn tiny ghost" onClick={() => setFlag({ pole: '', cap: '' })}>Repor cores originais</button>}
  </>)

  return (
    <>
      {tab === 'general' ? general : <div className="layers-panel"><LayerList ctx={ctx} part="torso" {...listProps} fixed={[
        { id: 'base', label: 'Base', icon: 'base', color: fillMain(F.shirt, kit.colors.shirt), setColor: (c) => setFill('shirt', solid(c)), body: baseBody },
        { id: 'pole', label: 'Poste', icon: 'graphic', body: poleBody }
      ]} /></div>}
    </>
  )
})
