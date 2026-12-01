/**
 * Scene preview of the Scoreboards tab: draws one screen element of a pack (marcador, formação, menu de pausa…) from the pack's own
 * files, in the state chosen for each animated group (the game switches them by frame label: show, on, hide…).
 * Texts, crests and the animations themselves are drawn by the game, so they are not in the picture; the thin boxes are the guides
 * of the texts and images the game fills in.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { SbScene, SbSceneView } from '@shared/ipc'
import { useApp } from '../state'
import { Section } from './common'
import { sceneName, stateName } from './sbNames'

/** The game composes the pause menu from three scenes: the info panel, one page and the row of buttons. */
const PAUSE_PAGES = ['pauseMenu_teamRecord', 'pauseMenu_attackingArea', 'pauseMenu_ballWinning', 'pauseMenu_playerStats', 'pauseMenu_timeline', 'pauseMenu_rollControll']
function withComposed(scenes: SbScene[]): SbScene[] {
  const has = (n: string): SbScene | undefined => scenes.find((s) => s.name === n)
  const info = has('pauseMenuInfo'), row = has('pauseMenuSelect4')
  if (!info || !row) return scenes
  const comp = PAUSE_PAGES.filter(has).map((p) => ({ name: `pauseMenuInfo+${p}+pauseMenuSelect4`, width: info.width, height: info.height }))
  return [...comp, ...scenes]
}

export function SceneView({ folder, rel, scenes: raw }: { folder: string; rel: string; scenes: SbScene[] }): JSX.Element {
  const { notify } = useApp()
  const scenes = useMemo(() => withComposed(raw), [raw])
  const [scene, setScene] = useState<string>(scenes[0]?.name ?? '')
  const [states, setStates] = useState<Record<string, string>>({})
  const [view, setView] = useState<SbSceneView | null>(null)
  const [loading, setLoading] = useState(false)
  const seq = useRef(0)

  useEffect(() => { setScene(scenes[0]?.name ?? ''); setStates({}); setView(null) }, [folder, rel, scenes])
  const pick = (n: string): void => { setScene(n); setStates({}); setView(null) }

  const key = JSON.stringify(states)
  useEffect(() => {
    if (!scene || !scenes.some((s) => s.name === scene)) return
    const my = ++seq.current
    setLoading(true)
    window.kc.sbScene(folder, rel, scene, states)
      .then((v) => { if (seq.current === my) { setView(v); setLoading(false) } })
      .catch((e) => { if (seq.current === my) { setLoading(false); notify('err', String((e as Error)?.message ?? e)) } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder, rel, scene, key])

  const slots = view ? [...new Set(view.slots.map((s) => s.name))] : []
  return (
    <>
      <div className="sb-files">
        {scenes.map((s) => (
          <button key={s.name} className={'btn small' + (scene === s.name ? ' primary' : ' ghost')} title={`${s.name} · ${s.width}×${s.height}`} onClick={() => pick(s.name)}>{sceneName(s.name)}</button>
        ))}
      </div>
      <div className="sb-stage">
        <div className="sb-view checker-bg">
          {view ? <img className="sb-scene" src={view.image} alt="" draggable={false} style={{ width: view.width, opacity: loading ? 0.6 : 1 }} /> : <div className="muted sb-wait">A carregar…</div>}
        </div>
        <div className="sb-side">
          <div className="muted small">Pré-visualização aproximada: os textos, emblemas e animações são desenhados pelo jogo. As caixas finas são as guias do que o jogo preenche.</div>
          {view && view.groups.length > 0 && (
            <Section title="Estado de cada parte">
              <div className="sb-states">
                {view.groups.map((g) => (
                  <label key={g.target} className="sb-state">
                    <span className="muted small grow" title={g.target}>{g.target}</span>
                    <select value={states[g.target] ?? g.current} onChange={(e) => setStates({ ...states, [g.target]: e.target.value })}>
                      {g.labels.map((l) => <option key={l} value={l}>{stateName(l)}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            </Section>
          )}
          {slots.length > 0 && (
            <Section title={`Elementos com nome (${slots.length})`}>
              <div className="muted small sb-slotlist">{slots.join(' · ')}</div>
            </Section>
          )}
          {view && view.missing.length > 0 && (
            <Section title="Imagens que não estão neste pack">
              <div className="muted small sb-slotlist">{view.missing.join(' · ')}</div>
            </Section>
          )}
        </div>
      </div>
    </>
  )
}
