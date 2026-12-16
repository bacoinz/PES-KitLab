/** The flags of the open flag's club (or competition), as tabs like a team's kits. */
import { useEffect, useState } from 'react'
import type { CfFlag } from '@shared/ipc'
import { useApp } from '../../state'
import { askConfirm } from '../dialogs'
import { compsOf, flagOwner, loadCatalog, openKey, openNew, openOwn, openPack, type Catalog } from './flags'

export function FlagSlots(): JSX.Element | null {
  const meta = useApp((s) => s.editingFlag)
  const dirty = useApp((s) => s.project !== s.savedProject)
  const notify = useApp((s) => s.notify)
  const [data, setData] = useState<{ flags: CfFlag[]; cat: Catalog } | null>(null)
  useEffect(() => {
    let alive = true
    Promise.all([window.kc.cfList(), loadCatalog()]).then(([l, cat]) => { if (alive) setData({ flags: l.flags, cat }) }).catch(() => undefined)
    return () => { alive = false }
  }, [meta?.name, meta?.saved])
  if (!meta || !data) return null
  const { flags, cat } = data
  const team = meta.rules.teams[0], comp = team == null ? compsOf(meta.rules.comps, cat.comps)[0]?.id : undefined
  const key = team != null ? 't' + team : comp != null ? 'c' + comp : ''
  // a pack flag we already have our own copy of is not listed again
  const copied = new Set(flags.filter((f) => f.source === 'own').map((f) => f.from))
  const list = flags.filter((f) => key && flagOwner(f, cat).key === key && (f.source === 'own' || !copied.has(f.id)))
  const cur = openKey(meta)
  const label = (f: CfFlag): string => (team != null ? compsOf(f.comps, cat.comps).map((c) => c.name).join(', ') || 'Todos os jogos' : f.label)
  const go = async (open: () => Promise<void>): Promise<void> => {
    try {
      if (dirty && !(await askConfirm('Há alterações por guardar nesta bandeira. Mudar na mesma e perdê-las?', { ok: 'Mudar', danger: true }))) return
      await open()
    } catch (e) { notify('err', String((e as Error)?.message ?? e)) }
  }
  return (
    <div className="slot-tabs">
      {list.map((f, i) => (
        <button key={f.source + f.id} className={'slot-tab' + (f.source + ':' + f.id === cur ? ' active' : '')} title={label(f)}
          onClick={() => { if (f.source + ':' + f.id !== cur) void go(() => (f.source === 'own' ? openOwn(f.id) : openPack(f, flags, meta.title, team))) }}>{i + 1} · {label(f)}</button>
      ))}
      {!meta.saved && !list.some((f) => f.source + ':' + f.id === cur) && <button className="slot-tab active">Nova</button>}
      {key && <button className="slot-tab slot-plus" title="Nova bandeira para este clube ou competição" onClick={() => void go(() => openNew(team != null ? { team } : { comp }, flags, cat))}>+ bandeira</button>}
    </div>
  )
}
