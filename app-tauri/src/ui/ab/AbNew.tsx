/** The "new adboard" dialog: who it is for, central board, and video / static / animated. */
import { useState } from 'react'
import type { CompCatalog } from '@shared/ipc'
import type { TeamInfo } from '@shared/types'
import { CENTRE, FAR, GOAL, KINDS, MODELS, arrange, blank, slug, type AbDesign, type Kind, type Model } from './abModel'

export function AbNew({ country, comps, teams, taken, onCreate, onClose }: {
  /** the country open in the list: its competitions and teams come first */
  country: string | null
  comps: CompCatalog['comps']; teams: TeamInfo[]
  /** names already used */
  taken: Set<string>
  onCreate: (d: AbDesign) => void; onClose: () => void
}): JSX.Element {
  const [who, setWho] = useState<'comp' | 'team'>('comp')
  const [id, setId] = useState<number | ''>('')
  const [kind, setKind] = useState<Kind>('static')
  const [central, setCentral] = useState(false)
  const [model, setModel] = useState<Model>('loop')
  const [far, setFar] = useState(6)
  const [same, setSame] = useState(true)
  const [goal, setGoal] = useState(6)

  const all = who === 'comp' ? comps.map((c) => ({ id: c.id, name: c.name, group: c.group })) : teams.map((t) => ({ id: t.id, name: t.name, group: t.country }))
  const byName = (a: { name: string }, b: { name: string }): number => a.name.localeCompare(b.name, 'pt')
  const here = all.filter((x) => x.group === country).sort(byName)
  const rest = all.filter((x) => x.group !== country).sort(byName)
  const chosen = all.find((x) => x.id === id)

  const create = (): void => {
    if (!chosen) return
    let label = chosen.name
    for (let n = 2; taken.has(slug(label)); n++) label = `${chosen.name.slice(0, 14)} ${n}`
    const d = blank(label, kind, model)
    d.conds = [who === 'comp' ? { compeid: chosen.id, hometeamid: -1 } : { compeid: -1, hometeamid: chosen.id }]
    if (kind !== 'video') {
      d.central = central
      arrange(d, Math.max(1, Math.min(central ? FAR - CENTRE.length : FAR, far)), Math.max(1, Math.min(GOAL, goal)), same)
    }
    onCreate(d)
  }
  const radio = <T,>(value: T, set: (v: T) => void, options: [T, string][], name: string): JSX.Element => (
    <div className="ab-choice">
      {options.map(([v, l]) => <label key={String(v)}><input type="radio" name={name} checked={value === v} onChange={() => set(v)} /> <span>{l}</span></label>)}
    </div>
  )
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal ab-new" role="dialog" aria-label="Novo adboard" onClick={(e) => e.stopPropagation()}>
        <h3>Novo adboard</h3>
        <div className="small muted">Para quem é</div>
        {radio<'comp' | 'team'>(who, (v) => { setWho(v); setId('') }, [['comp', 'Competição (genérico)'], ['team', 'Um clube']], 'who')}
        <select value={id} aria-label="Competição ou clube" onChange={(e) => setId(e.target.value ? Number(e.target.value) : '')}>
          <option value="">Escolhe…</option>
          {here.length > 0 && <optgroup label={country ?? ''}>{here.map((x) => <option key={x.id} value={x.id} data-notr>{x.name}</option>)}</optgroup>}
          <optgroup label="Outros">{rest.map((x) => <option key={x.id} value={x.id} data-notr>{x.name}</option>)}</optgroup>
        </select>
        <div className="small muted">Tipo</div>
        {radio<Kind>(kind, setKind, [['static', KINDS.static], ['anim', KINDS.anim], ['video', KINDS.video]], 'kind')}
        {kind === 'video' ? <>
          <div className="small muted">Modelo</div>
          {radio<Model>(model, setModel, MODELS, 'model')}
        </> : <>
          <label className="small"><input type="checkbox" checked={central} onChange={(e) => setCentral(e.target.checked)} /> <span>Adboard central (lateral oposta à câmara)</span></label>
          <label className="small muted">Painéis diferentes na lateral <input type="number" min={1} max={central ? FAR - CENTRE.length : FAR} value={far} onChange={(e) => setFar(Number(e.target.value))} /></label>
          <label className="small"><input type="checkbox" checked={same} onChange={(e) => setSame(e.target.checked)} /> <span>Atrás das balizas usa os mesmos</span></label>
          {!same && <label className="small muted">Atrás de cada baliza <input type="number" min={1} max={GOAL} value={goal} onChange={(e) => setGoal(Number(e.target.value))} /></label>}
        </>}
        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn primary" disabled={!chosen} onClick={create}>Criar</button>
        </div>
      </div>
    </div>
  )
}
