/**
 * Scoreboard editor, same layout as the kit editor: left panel (pack header, screen tabs, view tabs, layer list with sub-layers),
 * right stage (1920×1080 screen with the game screenshot or a solid colour behind the layers). Screens = SCENARIOS (sbScenarios.ts);
 * layers = their ScLayer; sub-layers = the state groups of each drawn scene (cards, extra time, aggregate...).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { SbImage, SbSceneView } from '@shared/ipc'
import { useApp } from '../../state'
import { Icon } from '../icons'
import { Section } from '../common'
import { Swatch } from '../ColorPicker'
import { askPrompt } from '../dialogs'
import { TextLayer, sceneTexts } from '../ScoreboardScene'
import { SCENARIOS, type ScLayer } from '../sbScenarios'
import { groupName, stateName } from '../sbNames'

const W = 1920, H = 1080
const OFF = /(^|_)(off|hide)$/
const ON = /(^|_)(on|show)$/
const MAIN = ['window', 'mainGroup', 'main', 'vi']
const HIDE = /(^|_)hide$/
const SHOW = /(^|_)show$/
const BGS = ['#101820', '#0b3d2e', '#1a1a1a', '#ffffff', '#00b140', '#ff00ff']

/** Every (file, scene) the screens use: what the "unused images" list is measured against. */
const USED: [string, string][] = SCENARIOS.flatMap((s) => s.views.flatMap((v) => v.layers.map((l): [string, string] => [l.file, l.scene])))

export function SbEditor({ folder, onClose, onFolder }: { folder: string; onClose: () => void; onFolder: (f: string) => void }): JSX.Element {
  const teams = useApp((s) => s.teams)
  const notify = useApp((s) => s.notify)
  const [ver, setVer] = useState(0) // bumps after an import: every layer is drawn again
  const [busy, setBusy] = useState(false)
  const [unused, setUnused] = useState<SbImage[] | null>(null)
  const [sid, setSid] = useState(SCENARIOS[0].id)
  const scenario = SCENARIOS.find((s) => s.id === sid) ?? SCENARIOS[0]
  const [vid, setVid] = useState(scenario.views[0].id)
  const view = scenario.views.find((v) => v.id === vid) ?? scenario.views[0]
  const [off, setOff] = useState<Record<string, boolean>>({})
  const [states, setStates] = useState<Record<string, Record<string, string>>>({})
  const [openL, setOpenL] = useState<string | null>(null)
  const [bg, setBg] = useState<string>('game') // 'game' = the screenshot, else a solid colour
  const [bgOpacity, setBgOpacity] = useState(100)
  const [dx, setDx] = useState<Record<string, number>>({})
  const [withText, setWithText] = useState(true)
  const [withCrests, setWithCrests] = useState(true)
  const [views, setViews] = useState<Record<string, SbSceneView | 'missing'>>({})
  const [width, setWidth] = useState(() => Number(localStorage.getItem('kc.sbPanel')) || 400)
  const seq = useRef(0)
  const [anim, setAnim] = useState<{ id: string; frames: SbSceneView[]; i: number } | null>(null)
  const [pending, setPending] = useState<string | null>(null) // layer just switched on: plays its entrance when drawn
  const timer = useRef<number | null>(null)

  const sample = useMemo<[number, number] | null>(() => {
    const real = teams.filter((t) => t.id < 990000)
    const home = real.find((t) => /anderlecht/i.test(t.name)) ?? real[0]
    const away = real.find((t) => /aarhus/i.test(t.name)) ?? real[1]
    return home && away ? [home.id, away.id] : null
  }, [teams])
  const emblems = withCrests ? sample : null

  const pickScenario = (id: string): void => { const s = SCENARIOS.find((x) => x.id === id) ?? SCENARIOS[0]; setSid(id); setVid(s.views[0].id); setOff({}); setDx({}); setOpenL(null) }
  const pickView = (id: string): void => { setVid(id); setOff({}); setDx({}); setOpenL(null) }
  const isOn = (l: ScLayer): boolean => {
    if (l.with) { const o = view.layers.find((x) => x.id === l.with); return !!o && isOn(o) }
    return off[l.id] === undefined ? l.on !== false : off[l.id]
  }
  const dxOf = (l: ScLayer): number => { const o = l.dxOf ? view.layers.find((x) => x.id === l.dxOf) : l; return o ? dx[o.id] ?? o.dx0 ?? 0 : 0 }
  const toggle = (l: ScLayer): void => {
    const on = !isOn(l)
    const next = { ...off, [l.id]: on }
    if (on && l.exclusive) for (const o of view.layers) if (o.exclusive === l.exclusive && o.id !== l.id) next[o.id] = false
    setOff(next)
  }
  const key = (l: ScLayer): string => [folder, l.file, l.scene, JSON.stringify(states[l.id] ?? l.states ?? {}), emblems ? emblems.join('-') : '', (l.icons ?? []).join(',')].join('|')
  useEffect(() => {
    const my = ++seq.current
    for (const l of view.layers) {
      if (!isOn(l)) continue
      const k = key(l)
      if (views[k]) continue
      window.kc.sbScene(folder, l.file, l.scene, states[l.id] ?? l.states ?? {}, emblems, l.icons, true)
        .then((v) => { if (seq.current === my) setViews((p) => ({ ...p, [k]: v })) })
        .catch(() => { if (seq.current === my) setViews((p) => ({ ...p, [k]: 'missing' })) })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder, view, off, states, emblems, ver])
  useEffect(() => { setViews({}) }, [folder])
  const done = (l: ScLayer): SbSceneView | null => { const v = views[key(l)]; return v && v !== 'missing' ? v : null }
  const missing = view.layers.filter((l) => isOn(l) && views[key(l)] === 'missing')

  const startDrag = (e: React.PointerEvent): void => {
    const x0 = e.clientX, w0 = width
    const move = (ev: PointerEvent): void => { const w = Math.min(900, Math.max(360, w0 + ev.clientX - x0)); setWidth(w); localStorage.setItem('kc.sbPanel', String(w)) }
    const up = (): void => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
  }

  const setState = (l: ScLayer, target: string, label: string): void => setStates((p) => ({ ...p, [l.id]: { ...(p[l.id] ?? l.states ?? {}), [target]: label } }))

  /** Plays the frames of one label of a state group (the game's own animation) over the layer, then calls `then`. */
  const play = (l: ScLayer, target: string, from: string, then: () => void): void => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) { then(); return }
    window.kc.sbAnim(folder, l.file, l.scene, states[l.id] ?? l.states ?? {}, emblems, l.icons, target, from, 14).then((frames) => {
      if (frames.length < 2) { then(); return }
      const ms = Math.max(33, Math.min(80, 1000 / (frames[0].fps || 30)))
      let i = 0
      setAnim({ id: l.id, frames, i })
      if (timer.current) window.clearInterval(timer.current)
      timer.current = window.setInterval(() => {
        i++
        if (i >= frames.length) { if (timer.current) window.clearInterval(timer.current); setAnim(null); then(); return }
        setAnim({ id: l.id, frames, i })
      }, ms)
    }).catch(then)
  }
  /** The state group that carries the entrance/exit of a whole layer. */
  const mainOf = (l: ScLayer, v: SbSceneView | null, re: RegExp): { target: string; label: string } | null => {
    for (const t of MAIN) { const g = v?.groups.find((x) => x.target === t); const lab = g?.labels.find((x) => re.test(x)); if (g && lab) return { target: t, label: lab } }
    return null
  }
  const toggleAnim = (l: ScLayer): void => {
    const v = done(l)
    if (isOn(l)) { const m = mainOf(l, v, HIDE); if (m) { play(l, m.target, m.label, () => toggle(l)); return } }
    else setPending(l.id)
    toggle(l)
  }
  useEffect(() => {
    if (!pending) return
    const l = view.layers.find((x) => x.id === pending)
    const v = l ? done(l) : null
    if (!l || !v) return
    setPending(null)
    const m = mainOf(l, v, SHOW)
    if (m) play(l, m.target, m.label, () => undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, views])
  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current) }, [])

  const run = async (f: () => Promise<void>): Promise<void> => { setBusy(true); try { await f() } catch (e) { notify('err', String((e as Error)?.message ?? e)) } finally { setBusy(false) } }
  /** The layer's scenes (with the ones that only follow it). */
  const scenesOf = (l: ScLayer): string[] => [l, ...view.layers.filter((x) => x.with === l.id)].map((x) => x.scene)
  const exportPngs = (l: ScLayer): Promise<void> => run(async () => {
    const dir = await window.kc.pickFolder('Pasta para as imagens da camada')
    if (!dir) return
    const to = `${dir}/${folder.split('/')[0].split('\\').pop()}_${view.id}_${l.id}`
    const n = await window.kc.sbExportImages(folder, l.file, scenesOf(l), to)
    notify('ok', `${n} imagens guardadas em ${to}`)
  })
  /** The game's packs are never written: the first import makes a copy of the pack and the editor moves on to it. */
  const importPngs = (): Promise<void> => run(async () => {
    const dir = await window.kc.pickFolder('Pasta com as imagens (a que tem manifest.json)')
    if (!dir) return
    let target = folder
    if (!folder.startsWith('KitCreator_')) {
      const base = folder.split('/')[0]
      const name = await askPrompt('Nome do novo pack (fica em content\\scoreboards\\KitCreator_…):', base.split('\\').pop() + ' editado')
      if (!name) return
      target = await window.kc.sbMakeCopy(base, name)
      onFolder(target)
    }
    const n = await window.kc.sbImportImages(target, dir)
    setViews({}); setVer((v) => v + 1)
    notify('ok', `${n} imagens alteradas`)
  })
  const listUnused = (): Promise<void> => run(async () => setUnused(await window.kc.sbImageUsage(folder, USED)))

  /** A sub-layer is a state group of the drawn scene: the eye switches between its "off" and "on" labels, the select picks any other one. */
  const subRows = (l: ScLayer, v: SbSceneView): JSX.Element[] => v.groups.filter((g) => l.pick === '*' || l.pick?.includes(g.target)).map((g) => {
    const cur = states[l.id]?.[g.target] ?? l.states?.[g.target] ?? g.current
    const offL = g.labels.find((x) => OFF.test(x)), onL = g.labels.find((x) => ON.test(x))
    const hidden = !!offL && cur === offL
    return (
      <div key={g.target} className="lrow-wrap in-group">
        <div className={'lrow' + (hidden ? ' hidden' : '')}>
          {offL && onL
            ? <button className="lr-eye" title={hidden ? 'Mostrar' : 'Esconder'} onClick={() => { const k = hidden ? SHOW : HIDE, lab = g.labels.find((x) => k.test(x)); if (lab) play(l, g.target, lab, () => setState(l, g.target, hidden ? onL : offL)); else setState(l, g.target, hidden ? onL : offL) }}><Icon name={hidden ? 'eyeOff' : 'eye'} /></button>
            : <span className="lr-eye off"><Icon name="eye" /></span>}
          <span className="lr-name" title={g.target}>{groupName(g.target)}</span>
          {g.labels.length > 1 && (
            <select className="sb-sel" value={cur} onChange={(e) => setState(l, g.target, e.target.value)}>
              {g.labels.map((x) => <option key={x} value={x}>{stateName(x)}</option>)}
            </select>
          )}
        </div>
      </div>
    )
  })

  return (
    <div className="editor">
      <aside className="panel" style={{ width }}>
        <div className="panel-head">
          <div className="team-title"><b>{folder.split('/').pop()}</b><span className="muted">{folder.startsWith('KitCreator_') ? 'pack editável' : 'pack do jogo (só leitura)'}</span></div>
          <div className="cat-tabs">
            {SCENARIOS.map((s) => <button key={s.id} className={sid === s.id ? 'active' : ''} title={s.name} onClick={() => pickScenario(s.id)}>{s.name}</button>)}
          </div>
          {scenario.views.length > 1 && (
            <div className="slot-tabs">
              {scenario.views.map((v) => <button key={v.id} className={'slot-tab' + (vid === v.id ? ' active' : '')} onClick={() => pickView(v.id)}>{v.name}</button>)}
            </div>
          )}
        </div>
        <div className="panel-scroll">
          <div className="layers-panel">
            <div className="lrows">
              {view.layers.filter((l) => !l.with).map((l) => {
                const on = isOn(l), v = done(l), open = openL === l.id
                return (
                  <div key={l.id} className="lrow-wrap">
                    <div className={'lrow' + (open ? ' open' : '') + (on ? '' : ' hidden')} onClick={() => setOpenL(open ? null : l.id)}>
                      <button className="lr-eye" title={on ? 'Esconder' : 'Mostrar'} onClick={(e) => { e.stopPropagation(); toggleAnim(l) }}><Icon name={on ? 'eye' : 'eyeOff'} /></button>
                      <span className="lr-name">{l.label}</span>
                    </div>
                    {open && (
                      <div className="lrow-body">
                        {on && !v && <div className="muted small">A carregar…</div>}
                        <div className="sb-bgs">
                          <button className="btn small" disabled={busy} title="Guarda cada imagem do pack usada por esta camada como PNG" onClick={() => void exportPngs(l)}>Descarregar PNGs…</button>
                          <button className="btn small primary" disabled={busy} title="Volta a pôr no pack os PNGs alterados (mesmo tamanho)" onClick={() => void importPngs()}>Importar PNGs…</button>
                        </div>
                      </div>
                    )}
                    {on && v && subRows(l, v)}
                  </div>
                )
              })}
              <div className="lrow-wrap">
                <div className={'lrow fixed' + (openL === 'bg' ? ' open' : '')} onClick={() => setOpenL(openL === 'bg' ? null : 'bg')}>
                  <span className="lr-ico"><Icon name="panel" /></span><span className="lr-name">Fundo</span>
                </div>
                {openL === 'bg' && (
                  <div className="lrow-body" onClick={(e) => e.stopPropagation()}>
                    <div className="sb-bgs">
                      <button className={'btn small' + (bg === 'game' ? ' primary' : '')} onClick={() => setBg('game')}>Imagem do jogo</button>
                      {BGS.map((c) => <button key={c} className={'sb-bgsw' + (bg === c ? ' on' : '')} style={{ background: c }} title={c} onClick={() => setBg(c)} />)}
                      <Swatch value={bg === 'game' ? '#101820' : bg} onChange={setBg} title="Cor sólida" className="swatch-btn" />
                    </div>
                    {bg === 'game' && <label className="small muted sb-opacity">Opacidade <input type="range" min={10} max={100} value={bgOpacity} onChange={(e) => setBgOpacity(Number(e.target.value))} /></label>}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="resize-handle" onPointerDown={startDrag} />
      </aside>
      <section className="stage">
        <div className="stage-bar">
          <label className="small muted"><input type="checkbox" checked={withText} onChange={(e) => setWithText(e.target.checked)} /> Texto de exemplo</label>
          <label className="small muted"><input type="checkbox" checked={withCrests} disabled={!sample} onChange={(e) => setWithCrests(e.target.checked)} /> Emblemas de exemplo</label>
          {missing.length > 0 && <span className="muted small">Não existe neste pack: {missing.map((l) => l.label).join(', ')}</span>}
          <div className="grow" />
          <button className="btn small" disabled={busy} title="Imagens do pack que nenhum destes ecrãs usa" onClick={() => void listUnused()}>Imagens não usadas…</button>
          <button className="btn small" onClick={onClose}>Fechar</button>
        </div>
        <div className="sb-view checker-bg" style={{ margin: 12 }}>
          <div className="sb-sc-stage" style={{ aspectRatio: `${W} / ${H}`, background: bg === 'game' ? undefined : bg }}>
            {bg === 'game' && <img className="sb-sc-shot" src={view.shot} alt="" draggable={false} style={{ opacity: bgOpacity / 100 }} />}
            {view.layers.map((l) => {
              const v = isOn(l) ? (anim?.id === l.id ? anim.frames[anim.i] : done(l)) : null
              if (!v) return null
              const sc = v.scale || 1
              const texts = withText ? sceneTexts(v, l.texts) : []
              return (
                <div key={l.id} className="sb-sc-layer" title={l.label}
                  style={{ left: `${((l.x + dxOf(l) - v.originX / sc) / W) * 100}%`, top: `${((l.y - v.originY / sc) / H) * 100}%`, width: `${(v.width / sc / W) * 100}%`,
                    clipPath: l.clip ? `inset(0 ${Math.max(0, 100 - ((v.originX + l.clip[1] * sc) / v.width) * 100)}% 0 ${Math.max(0, ((v.originX + l.clip[0] * sc) / v.width) * 100)}%)` : undefined }}>
                  <img className="sb-scene" src={v.image} alt="" draggable={false} />
                  {withText && <TextLayer view={v} texts={texts} />}
                </div>
              )
            })}
            {view.layers.filter((l) => l.scroll && isOn(l)).map((l) => (
              <input key={'sc' + l.id} type="range" className="sb-sc-hscroll" min={-1100} max={0} step={5} value={dx[l.id] ?? l.dx0 ?? 0} title="Deslocar os botões"
                onChange={(e) => setDx((p) => ({ ...p, [l.id]: Number(e.target.value) }))} />
            ))}
          </div>
        </div>
        {unused && (
          <div className="modal-bg" onClick={() => setUnused(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-head"><b>{`Imagens não usadas (${unused.length})`}</b><div className="grow" />
                <button className="btn small" onClick={() => void navigator.clipboard.writeText(unused.map((u) => `${u.rel}\t${u.name}\t${u.w}x${u.h}`).join('\n'))}>Copiar lista</button>
                <button className="btn small" onClick={() => setUnused(null)}>Fechar</button>
              </div>
              <div className="sb-unused">
                {unused.map((u, i) => <div key={i} className="small"><span className="muted">{u.rel}</span> {u.name} <span className="muted">{u.w}×{u.h}</span></div>)}
              </div>
            </div>
          </div>
        )}
        <Section title="Nota"><div className="muted small">{view.note ?? 'Liga e desliga camadas e subcamadas com o olho; o fundo pode ser a imagem do jogo ou uma cor sólida.'}</div></Section>
      </section>
    </div>
  )
}
