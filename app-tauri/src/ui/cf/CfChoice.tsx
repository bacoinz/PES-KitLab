/**
 * Competitions tab: the corner flag of a competition, or of a club's home games (beta). A club can show the
 * competition's flag in that competition and its own everywhere else. Written to the game at once.
 */
import { useCallback, useEffect, useState } from 'react'
import type { CfAssigned, CfFlag, CfList, CompCatalog } from '@shared/ipc'
import { useApp } from '../../state'
import { PickModal } from '../comp/shared'
import { byOwner, OTHER } from '../ab/abOwner'
import { Thumb } from './CfTab'
import { flagOwner } from './flags'

const keyOf = (f: CfFlag): string => f.source + ':' + f.id

export function CfChoice({ comp, team, comps, ver }: {
  comp: CompCatalog['comps'][number]
  /** set = the club's flag, seen from that competition */
  team?: number
  comps: CompCatalog['comps']
  /** changes when the tab reloads */
  ver: number
}): JSX.Element {
  const { teams, notify } = useApp()
  const [list, setList] = useState<CfList | null>(null)
  const [mine, setMine] = useState<CfAssigned>({})
  const [pick, setPick] = useState(false)
  const fail = useCallback((e: unknown) => notify('err', String((e as Error)?.message ?? e)), [notify])
  const load = useCallback(async () => {
    try { const [l, a] = await Promise.all([window.kc.cfList(), window.kc.cfAssigned()]); setList(l); setMine(a) } catch (e) { fail(e) }
  }, [fail])
  useEffect(() => { void load() }, [load, comp.id, team, ver])

  if (!list) return <div className="muted small">A ler bandeiras…</div>
  // ours before the pack's: what a club or competition shows when nothing was chosen here
  const flags = [...list.flags].sort((a, b) => Number(b.source === 'own') - Number(a.source === 'own'))
  const find = (key: string | undefined): CfFlag | undefined => flags.find((f) => keyOf(f) === key)
  const ofComp = find(mine.comps?.[comp.id]?.flag) ?? flags.find((f) => !f.teams.length && f.comps.some((s) => comp.siderIds.includes(s)))
  const ofTeam = team == null ? undefined : find(mine.teams?.[team]) ?? flags.find((f) => f.teams.includes(team))
  const pair = `${team},${comp.id}`
  const useComp = team != null && !!mine.teamComp?.[pair]
  const shown = team == null || useComp ? ofComp : ofTeam
  const chosen = team == null ? !!mine.comps?.[comp.id] : !!mine.teams?.[team]

  const set = async (kind: keyof CfAssigned, key: string, value: unknown, ok: string): Promise<void> => {
    try { await window.kc.cfAssign(kind, key, value); await load(); notify('ok', ok) } catch (e) { fail(e) }
  }
  const choose = (flag: string | null, ok: string): Promise<void> =>
    team == null ? set('comps', String(comp.id), flag && { flag, sider: comp.siderIds }, ok) : set('teams', String(team), flag, ok)

  const items = () => {
    const cat = { comps, teams, colors: {} }
    // a pack flag we already have our own copy of is not listed again
    const copied = new Set(flags.filter((f) => f.source === 'own').map((f) => f.from))
    return flags.filter((f) => f.source === 'own' || !copied.has(f.id)).map((f) => ({ f, o: flagOwner(f, cat).owner })).sort((a, b) => byOwner(a.o, b.o))
      .map(({ f, o }) => ({ key: keyOf(f), label: o.title, sub: f.label, group: o.group || OTHER, node: <div className="cf-box"><Thumb flag={f} /></div> }))
  }

  return (
    <div className="comp-img-row">
      {shown && <div className="cf-box"><Thumb key={keyOf(shown)} flag={shown} /></div>}
      <div className="comp-img-btns">
        {shown ? <b data-notr>{shown.label}</b> : <b>Original do jogo</b>}
        <button className="btn small" onClick={() => setPick(true)}>Escolher bandeira…</button>
        {team != null && comp.siderIds.length > 0 && (
          <button className="btn small" disabled={!useComp && !ofComp} title={ofComp ? undefined : 'Esta competição não tem bandeira: escolhe uma primeiro'}
            onClick={() => void set('teamComp', pair, useComp ? null : { flag: keyOf(ofComp!), sider: comp.siderIds }, 'Bandeira aplicada. Reinicia o Sider para a veres.')}>
            {useComp ? 'Usar a bandeira do clube' : 'Usar bandeira desta competição'}
          </button>
        )}
        {chosen && <button className="btn small ghost" onClick={() => void choose(null, 'Bandeira reposta')}>Repor</button>}
      </div>
      {pick && <PickModal wide title="Escolher bandeira" items={items()} onClose={() => setPick(false)} onPick={(k) => { setPick(false); void choose(k, 'Bandeira aplicada. Reinicia o Sider para a veres.') }} />}
    </div>
  )
}
