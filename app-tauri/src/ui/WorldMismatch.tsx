/**
 * "Mundo diferente": after a world update (new team ids) the kits stored in KitCreatorData\teams still carry the old
 * ids, so the game gives them to the wrong teams. At start-up each stored team is compared with the game's team of the
 * same id; those whose name differs are shown side by side (2D kits) so the user can pick the right team and move them.
 */
import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import type { RgbaImage, TeamInfo } from '@shared/types'
import type { StoredTeam } from '@shared/ipc'
import { useApp } from '../state'

const norm = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const tokens = (s: string): string[] => norm(s).split(' ').filter((t) => t.length > 1)

/** Game teams ranked by how much their name looks like `name` (exact match first). */
function rank(name: string, teams: TeamInfo[]): TeamInfo[] {
  const n = norm(name)
  const tk = tokens(name)
  const score = (t: TeamInfo): number => {
    const m = norm(t.name)
    if (m === n) return 100
    if (n && (m.includes(n) || n.includes(m))) return 50
    const mt = tokens(t.name)
    return tk.filter((x) => mt.includes(x)).length * 10 - Math.abs(mt.length - tk.length)
  }
  return teams.map((t) => [t, score(t)] as const).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([t]) => t)
}

interface Row { st: StoredTeam; to: number | null; on: boolean; q: string }

export const useMismatch = create<{ rows: Row[] | null; stored: StoredTeam[]; set: (rows: Row[] | null, stored?: StoredTeam[]) => void }>((set) => ({
  rows: null, stored: [], set: (rows, stored) => set(stored ? { rows, stored } : { rows })
}))

/** Looks for stored teams whose id now belongs to another team (or to none) and opens the pop-up. */
export async function checkWorldMismatch(manual = false): Promise<number> {
  const { teams, settings, notify } = useApp.getState()
  const stored = await window.kc.listStoredTeams().catch(() => [] as StoredTeam[])
  const ignored = new Set(manual ? [] : settings?.worldIgnored ?? [])
  const byId = new Map(teams.map((t) => [t.id, t]))
  const rows: Row[] = stored
    .filter((s) => { const g = byId.get(s.id); return (!g || norm(g.name) !== norm(s.name)) && !ignored.has(`${s.id}:${norm(s.name)}`) })
    .map((st) => {
      const exact = teams.filter((t) => norm(t.name) === norm(st.name))
      const best = rank(st.name, teams)[0] // no exact match: pre-pick the closest name (unchecked) so its kits show
      return { st, to: exact.length === 1 ? exact[0].id : best?.id ?? null, on: exact.length === 1, q: '' }
    })
  if (rows.length) useMismatch.getState().set(rows, stored)
  else if (manual) notify('ok', 'Os kits guardados estão todos nas equipas certas')
  return rows.length
}

/** One kit texture drawn in a small canvas. */
function KitThumb({ load, label }: { load: () => Promise<RgbaImage | null>; label: string }): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let dead = false
    load().then((img) => {
      const c = ref.current
      if (dead || !c || !img) return
      c.width = img.width; c.height = img.height
      c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0)
    }).catch(() => undefined)
    return () => { dead = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <figure className="wm-kit"><canvas ref={ref} width={1} height={1} /><figcaption>{label}</figcaption></figure>
}

const MAX_KITS = 4

export function WorldMismatchModal(): JSX.Element | null {
  const { rows, stored, set } = useMismatch()
  const teams = useApp((s) => s.teams)
  const settings = useApp((s) => s.settings)
  const [busy, setBusy] = useState(false)
  if (!rows) return null
  const byId = new Map(teams.map((t) => [t.id, t]))
  const upd = (i: number, p: Partial<Row>): void => set(rows.map((r, j) => (j === i ? { ...r, ...p } : r)))
  const moving = new Set(rows.filter((r) => r.on && r.to != null).map((r) => r.st.id))
  const storedIds = new Set(stored.map((s) => s.id))
  /** why row `i` cannot be moved (null = fine) */
  const problem = (r: Row, i: number): string | null => {
    if (r.to == null) return null
    if (r.to === r.st.id) return 'É a mesma equipa'
    if (rows.some((o, j) => j !== i && o.on && o.to === r.to)) return 'Outra equipa já vai para este destino'
    if (storedIds.has(r.to) && !moving.has(r.to)) return 'O destino já tem kits da app'
    return null
  }
  const ready = rows.filter((r, i) => r.on && r.to != null && !problem(r, i))
  const close = (): void => { if (!busy) set(null) }
  const ignore = async (): Promise<void> => {
    const add = rows.map((r) => `${r.st.id}:${norm(r.st.name)}`)
    const worldIgnored = [...new Set([...(settings?.worldIgnored ?? []), ...add])]
    useApp.setState({ settings: await window.kc.saveSettings({ worldIgnored }) })
    set(null)
  }
  const apply = async (): Promise<void> => {
    setBusy(true)
    try {
      const maps = ready.map((r) => { const g = byId.get(r.to!)!; return { from: r.st.id, to: g.id, name: g.name, league: g.league } })
      const errs = await window.kc.remapTeams(maps)
      const s = useApp.getState()
      await s.refreshTeams(); await s.refreshDrafts()
      s.notify(errs.length ? 'err' : 'ok', errs.length ? errs.join(' · ') : `${maps.length} equipa(s) movida(s) para o ID certo`)
      set(null)
    } catch (e) { useApp.getState().notify('err', String((e as Error).message ?? e)) } finally { setBusy(false) }
  }
  const gameKits = (t: TeamInfo): string[] => t.slots.map((s) => s.slot).slice(0, MAX_KITS)
  return (
    <div className="modal-bg" onPointerDown={close}>
      <div className="modal wide wm" onPointerDown={(e) => e.stopPropagation()}>
        <div className="modal-head"><b>Mundo diferente: kits com IDs desatualizados</b></div>
        <div className="wm-intro">
          O jogo mudou (novo mundo) e as equipas guardadas em KitCreatorData\teams abaixo já não correspondem à equipa com o mesmo ID, por isso os kits podem estar a ir para a equipa errada.
          Escolhe a equipa certa de cada uma e move-as.
        </div>
        <div className="wm-list">
          {rows.map((r, i) => {
            const g = r.to != null ? byId.get(r.to) : undefined
            const cur = byId.get(r.st.id)
            const cand = rank(r.q || r.st.name, teams).slice(0, 40)
            if (g && !cand.some((t) => t.id === g.id)) cand.unshift(g)
            const bad = problem(r, i)
            return (
              <div key={r.st.id} className={'wm-row' + (r.on && r.to != null && !bad ? ' on' : '')}>
                <label className="wm-check"><input type="checkbox" checked={r.on && r.to != null} disabled={r.to == null} onChange={(e) => upd(i, { on: e.target.checked })} /></label>
                <div className="wm-side">
                  <div className="wm-title"><b>{r.st.name}</b> <span className="muted small">ID {r.st.id} · {r.st.league}</span></div>
                  <div className="muted small">{cur ? `No jogo, o ID ${r.st.id} é agora ${cur.name}` : `No jogo já não existe o ID ${r.st.id}`}</div>
                  <div className="wm-kits">
                    {r.st.slots.slice(0, MAX_KITS).map((s) => <KitThumb key={r.st.id + s} label={s} load={() => window.kc.readStoredKit(r.st.id, s, 2)} />)}
                  </div>
                </div>
                <div className="wm-arrow">→</div>
                <div className="wm-side">
                  <div className="wm-pick">
                    <input value={r.q} placeholder="Procurar equipa…" onChange={(e) => upd(i, { q: e.target.value })} />
                    <select value={r.to ?? ''} onChange={(e) => { const v = e.target.value ? Number(e.target.value) : null; upd(i, { to: v, on: v != null }) }}>
                      <option value="">— não mover —</option>
                      {cand.map((t) => <option key={t.id} value={t.id}>{t.name} · {t.league} · {t.id}</option>)}
                    </select>
                  </div>
                  {g ? (
                    <>
                      <div className="muted small">Kits atuais de {g.name} no jogo</div>
                      <div className="wm-kits">
                        {gameKits(g).map((s) => <KitThumb key={g.id + s} label={s} load={() => window.kc.readKitTexture(g.id, s, 'kit', 2)} />)}
                      </div>
                    </>
                  ) : <div className="muted small">Escolhe a equipa de destino.</div>}
                  {bad && <div className="wm-bad">{bad}</div>}
                </div>
              </div>
            )
          })}
        </div>
        <div className="modal-foot">
          <button className="btn ghost" disabled={busy} onClick={() => void ignore()} title="Não voltar a avisar destas equipas">Ignorar estas</button>
          <div className="grow" />
          <button className="btn ghost" disabled={busy} onClick={close}>Mais tarde</button>
          <button className="btn primary" disabled={busy || !ready.length} onClick={() => void apply()}>{busy ? 'A mover…' : `Mover ${ready.length} equipa(s)`}</button>
        </div>
      </div>
    </div>
  )
}
