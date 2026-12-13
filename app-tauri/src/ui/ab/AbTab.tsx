/**
 * "Adboard" tab (beta): the adboard patterns of the packs, the game and ours, grouped by the country of the
 * competition or home team that shows them. Opening one goes to the editor.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { AbList, AbPattern, CompCatalog } from '@shared/ipc'
import type { TeamInfo } from '@shared/types'
import { useApp } from '../../state'
import { Flag } from '../Flag'
import { AbEditor } from './AbEditor'
import { AbNew } from './AbNew'
import type { AbDesign } from './abModel'

const MINE = 'Os meus adboards'
const OTHER = 'Outros'

// thumbnails: the game files are big, so at most two are read at a time
const thumbs = new Map<string, string>()
let running = 0
const waiting: (() => void)[] = []
async function thumb(name: string): Promise<string> {
  const hit = thumbs.get(name)
  if (hit) return hit
  if (running >= 2) await new Promise<void>((go) => waiting.push(go))
  running++
  try {
    const url = (await window.kc.abPreview(name, 1)).url
    thumbs.set(name, url)
    return url
  } finally { running--; waiting.shift()?.() }
}
export const forgetThumb = (name: string): void => { thumbs.delete(name) }

function Thumb({ name }: { name: string }): JSX.Element {
  const [url, setUrl] = useState(thumbs.get(name) ?? '')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    thumb(name).then((u) => { if (live) setUrl(u) }, () => { if (live) setFailed(true) })
    return () => { live = false }
  }, [name])
  return <div className="ab-thumb">{url ? <img src={url} alt="" /> : <span className="muted small">{failed ? 'Sem pré-visualização' : 'A ler…'}</span>}</div>
}

export function AbTab(): JSX.Element {
  const notify = useApp((s) => s.notify)
  const setView = useApp((s) => s.setView)
  const [list, setList] = useState<AbList | null>(null)
  const [comps, setComps] = useState<CompCatalog['comps']>([])
  const [teams, setTeams] = useState<TeamInfo[]>([])
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<string | null>(null)
  const [size, setSize] = useState(() => Number(localStorage.getItem('kc.abGrid')) || 320)
  const [open, setOpen] = useState<{ pattern: AbPattern | null; initial: AbDesign | null } | null>(null)
  const [creating, setCreating] = useState(false)

  const reload = useCallback(async () => {
    try {
      const [l, c, t] = await Promise.all([window.kc.abList(), window.kc.compList(), window.kc.listTeams()])
      setList(l); setComps(c.comps); setTeams(t)
    } catch (e) { notify('err', String((e as Error)?.message ?? e)) }
  }, [notify])
  useEffect(() => { void reload() }, [reload])

  const groupOf = useCallback((p: AbPattern): string => {
    if (p.source === 'own') return MINE
    for (const c of p.conds) {
      const g = c.hometeamid >= 0 ? teams.find((t) => t.id === c.hometeamid)?.country : comps.find((x) => x.id === c.compeid)?.group
      if (g) return g
    }
    return OTHER
  }, [comps, teams])
  const groups = useMemo(() => {
    const m = new Map<string, number>()
    for (const p of list?.patterns ?? []) m.set(groupOf(p), (m.get(groupOf(p)) ?? 0) + 1)
    const rank = (g: string): number => (g === MINE ? -1 : g === OTHER ? 2 : g.startsWith('Competições') ? 0 : 1)
    return [...m.entries()].sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0], 'pt'))
  }, [list, groupOf])
  const cur = group ?? groups[0]?.[0] ?? null
  const n = q.trim().toLowerCase()
  const shown = (list?.patterns ?? []).filter((p) => (n ? (p.name + ' ' + (p.label ?? '') + ' ' + groupOf(p)).toLowerCase().includes(n) : groupOf(p) === cur))

  const uses = (p: AbPattern): string => [...new Set(p.conds.map((c) => (c.hometeamid >= 0 ? teams.find((t) => t.id === c.hometeamid)?.name : comps.find((x) => x.id === c.compeid)?.name) ?? ''))].filter(Boolean).slice(0, 3).join(' · ')

  if (!list) return <div className="pv-empty"><div className="muted">A ler adboards…</div></div>
  if (!list.ffmpeg) return (
    <div className="pv-empty">
      <div className="muted">Os adboards são vídeos: é preciso o ffmpeg.exe. Escolhe-o nas Definições.</div>
      <button className="btn primary" onClick={() => setView('settings')}>Abrir as Definições</button>
    </div>
  )
  if (open) return <AbEditor {...open} comps={comps} teams={teams} onClose={() => { setOpen(null); void reload() }} />
  return (
    <div className="teams">
      <aside className="leagues comp-leagues">
        <input className="search comp-search" placeholder="Pesquisar adboard…" value={q} onChange={(e) => setQ(e.target.value)} />
        {groups.map(([g, count]) => (
          <div key={g} className="country">
            <button className={'league country-head' + (!n && cur === g ? ' active' : '')} onClick={() => { setGroup(g); setQ('') }}>
              {g === MINE ? <span aria-hidden="true">★</span> : <Flag name={g} />}<b>{g}</b><span className="grow" /><span>{count}</span>
            </button>
          </div>
        ))}
      </aside>
      <section className="team-list">
        <div className="toolbar">
          <b>{n ? 'Resultados' : cur}</b><span className="muted small">{shown.length}</span>
          <div className="grow" />
          <button className="btn small primary" onClick={() => setCreating(true)}>＋ Novo adboard</button>
          <input type="range" min={240} max={620} value={size} title="Tamanho dos cartões" onChange={(e) => { setSize(Number(e.target.value)); localStorage.setItem('kc.abGrid', e.target.value) }} />
        </div>
        <div className="team-grid" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${size}px, 1fr))` }}>
          {shown.map((p) => (
            <div key={p.name} className="team-card sb-card" onDoubleClick={() => setOpen({ pattern: p, initial: null })}>
              <Thumb name={p.name} />
              <b data-notr>{p.label ?? p.name}</b>
              <span className="muted small" data-notr>{uses(p) || p.name}</span>
              <button className="btn small primary" onClick={() => setOpen({ pattern: p, initial: null })}>Editar</button>
            </div>
          ))}
        </div>
      </section>
      {creating && <AbNew country={cur} comps={comps} teams={teams} taken={new Set(list.patterns.map((p) => p.name))}
        onCreate={(d) => { setCreating(false); setOpen({ pattern: null, initial: d }) }} onClose={() => setCreating(false)} />}
    </div>
  )
}
