import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { BallPick, CompCatalog, CompPatch, StadiumPick, TeamPatch } from '@shared/ipc'
import { useApp } from '../state'
import { Emblem } from './Teams'
import { Section, Row } from './common'
import { askConfirm } from './dialogs'

const cache = new Map<string, Promise<string | null>>()
/** Preview (PNG data URL) of a stadium, ball, competition logo or badge; `ver` forces a reload after an edit. */
function Prev({ kind, id, ver = 0, size = 96 }: { kind: 'stadium' | 'ball' | 'logo' | 'badge' | 'coach'; id: string; ver?: number; size?: number }): JSX.Element {
  const ref = useRef<HTMLDivElement>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [vis, setVis] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setVis(true); o.disconnect() } })
    o.observe(el)
    return () => o.disconnect()
  }, [])
  useEffect(() => {
    if (!vis) return
    const k = `${kind}:${id}:${ver}`
    let p = cache.get(k)
    if (!p) { p = window.kc.compPreview(kind, id).catch(() => null); cache.set(k, p) }
    let alive = true
    p.then((u) => { if (alive) setSrc(u) })
    return () => { alive = false }
  }, [vis, kind, id, ver])
  const wide = kind === 'stadium'
  return <div ref={ref} className="comp-prev" style={{ width: wide ? size * 1.5 : size, height: size }}>{src ? <img src={src} alt="" /> : <span className="muted small">{vis ? 'sem imagem' : ''}</span>}</div>
}

interface Item { key: string; label: string; sub?: string; node?: JSX.Element }
function PickModal({ title, items, onPick, onClose }: { title: string; items: Item[]; onPick: (key: string) => void; onClose: () => void }): JSX.Element {
  const [q, setQ] = useState('')
  const list = useMemo(() => { const n = q.trim().toLowerCase(); return n ? items.filter((i) => (i.label + ' ' + (i.sub ?? '')).toLowerCase().includes(n)) : items }, [q, items])
  return (
    <div className="modal-bg" onPointerDown={onClose}>
      <div className="modal" onPointerDown={(e) => e.stopPropagation()} style={{ width: 760, maxWidth: '92vw' }}>
        <div className="modal-head"><b>{title}</b><div className="grow" /><input className="search" placeholder="Pesquisar…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus /><button className="btn ghost" onClick={onClose}>✕</button></div>
        <div className="comp-pick-grid">
          {list.map((i) => (
            <button key={i.key} className="comp-pick" onClick={() => onPick(i.key)} title={i.sub}>
              {i.node}
              <span>{i.label}</span>
            </button>
          ))}
          {!list.length && <div className="muted" style={{ padding: 16 }}>Sem resultados.</div>}
        </div>
      </div>
    </div>
  )
}

function ImagePick({ kind, id, ver, has, label, onPick, onClear }: { kind: 'logo' | 'badge'; id: number; ver: number; has: boolean; label: string; onPick: (path: string) => void; onClear: () => void }): JSX.Element {
  return (
    <div className="comp-img-row">
      <Prev kind={kind} id={String(id)} ver={ver} size={88} />
      <div className="comp-img-btns">
        <button className="btn small" onClick={async () => { const f = await window.kc.pickFiles([{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }]); if (f[0]) onPick(f[0]) }}>{label}</button>
        {has && <button className="btn small ghost" onClick={onClear}>Repor original</button>}
        <span className="muted small">{has ? 'Personalizado' : 'Original do jogo'}</span>
      </div>
    </div>
  )
}

/** Names, coach and rivals of a team: written to a copy of Team.bin / Coach.bin / Derby.bin in livecpk\KitCreator. */
function TeamData({ cat, teamId, ver, busy, apply }: { cat: CompCatalog; teamId: number; ver: number; busy: boolean; apply: (p: TeamPatch, ok?: string) => Promise<void> }): JSX.Element {
  const { teams } = useApp()
  const t = teams.find((x) => x.id === teamId)!
  const ed = cat.state.teams[teamId] ?? {}
  const [name, setName] = useState(t.name)
  const [abbr, setAbbr] = useState(t.abbr)
  const [cq, setCq] = useState('')
  const [rq, setRq] = useState('')
  useEffect(() => { setName(t.name); setAbbr(t.abbr); setCq(''); setRq('') }, [teamId, t.name, t.abbr])
  const key = cat.teamCoach[teamId]
  const coachName = cat.coaches.find((c) => c[0] === key)?.[1] ?? '—'
  const coachList = useMemo(() => { const n = cq.trim().toLowerCase(); return n ? cat.coaches.filter((c) => c[1].toLowerCase().includes(n)).slice(0, 40) : [] }, [cq, cat.coaches])
  const rivals = cat.rivals[teamId] ?? []
  const byId = new Map(teams.map((x) => [x.id, x]))
  const rivalList = useMemo(() => { const n = rq.trim().toLowerCase(); return n.length < 2 ? [] : teams.filter((x) => x.id < 990000 && x.id !== teamId && !rivals.includes(x.id) && x.name.toLowerCase().includes(n)).slice(0, 30) }, [rq, teams, teamId, rivals])
  const [custom, setCustom] = useState('')
  return (
    <>
      <Row label="Nome completo"><input className="search" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && name !== t.name && apply({ name }, 'Nome alterado')} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} /></Row>
      <Row label="Nome curto (3 letras)"><input className="search" style={{ width: 80 }} value={abbr} maxLength={3} onChange={(e) => setAbbr(e.target.value.toUpperCase())} onBlur={() => abbr.trim() && abbr !== t.abbr && apply({ abbr }, 'Nome curto alterado')} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} /></Row>
      <div className="comp-img-row">
        <Prev kind="coach" id={String(key ?? 0)} ver={ver} size={88} />
        <div className="comp-img-btns">
          <b>Treinador: {ed.coachName ?? coachName}</b>
          <input className="search" placeholder="Procurar treinador…" value={cq} onChange={(e) => setCq(e.target.value)} />
          {coachList.map((c) => <button key={c[0]} className="btn small ghost" onClick={() => apply({ coachKey: c[0] }, 'Treinador alterado')}>{c[1]}</button>)}
          <div className="muted small">Ou criar um treinador novo para esta equipa:</div>
          <div><input className="search" placeholder="Nome do treinador" value={custom} onChange={(e) => setCustom(e.target.value)} /> <button className="btn small" disabled={busy || !custom.trim()} onClick={() => apply({ coachName: custom }, 'Treinador criado')}>Criar</button></div>
          {ed.coachName && <button className="btn small" onClick={async () => { const f = await window.kc.pickFiles([{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }]); if (f[0]) await apply({ coachPhotoPath: f[0] }, 'Foto aplicada') }}>Escolher foto…</button>}
        </div>
      </div>
      <div>
        <div className="muted small">Rivais (derbis)</div>
        <div className="comp-teams">
          {rivals.map((id) => <span key={id} className="comp-team"><Emblem id={id} size={28} /><span className="grow">{byId.get(id)?.name ?? id}</span><button className="btn tiny ghost" title="Remover" onClick={() => apply({ rivals: rivals.filter((r) => r !== id) })}>✕</button></span>)}
        </div>
        <input className="search" placeholder="Adicionar rival…" value={rq} onChange={(e) => setRq(e.target.value)} style={{ marginTop: 6 }} />
        {rivalList.map((x) => <button key={x.id} className="btn small ghost" onClick={() => { setRq(''); void apply({ rivals: [...rivals, x.id] }) }}>{x.name}</button>)}
      </div>
      <div className="muted small">Cores da equipa: o campo ainda não está descodificado no Team.bin; as cores do kit editam-se no Editor.</div>
      {(ed.name || ed.abbr || ed.coachKey != null || ed.coachName || ed.rivals) && <div><button className="btn small danger" onClick={() => apply({ reset: true }, 'Equipa reposta')}>Repor dados desta equipa</button></div>}
    </>
  )
}

export function Competitions(): JSX.Element {
  const { teams, notify, refreshTeams } = useApp()
  const [cat, setCat] = useState<CompCatalog | null>(null)
  const [sel, setSel] = useState<number | null>(null)
  const [q, setQ] = useState('')
  const [ver, setVer] = useState(0)
  const [pick, setPick] = useState<null | 'stadium' | 'ball' | { team: number }>(null)
  const [team, setTeam] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    try { const c = await window.kc.compList(); setCat(c); setSel((s) => s ?? c.comps.find((x) => x.teams.length)?.id ?? c.comps[0]?.id ?? null) } catch (e) { notify('err', String((e as Error)?.message ?? e)) }
  }, [notify])
  useEffect(() => { void reload() }, [reload])

  const byId = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams])
  const comps = useMemo(() => {
    if (!cat) return []
    const n = q.trim().toLowerCase()
    return cat.comps.filter((c) => c.teams.length > 0 || c.id === 65535 || cat.state.comps[c.id]).filter((c) => !n || (c.name + ' ' + c.fileName + ' ' + c.id).toLowerCase().includes(n)).sort((a, b) => a.name.localeCompare(b.name, 'pt'))
  }, [cat, q])
  const cur = cat?.comps.find((c) => c.id === sel) ?? null
  const a = (cur && cat?.state.comps[cur.id]) || {}

  const run = async (f: () => Promise<unknown>, ok?: string): Promise<void> => {
    setBusy(true)
    try { await f(); setVer((v) => v + 1); await reload(); if (ok) notify('ok', ok) } catch (e) { notify('err', String((e as Error)?.message ?? e)) } finally { setBusy(false) }
  }
  const set = (patch: CompPatch, ok?: string): Promise<void> => run(() => window.kc.compSet(cur!.id, patch), ok)

  if (!cat) return <div className="pv-empty"><div className="muted">A ler competições…</div></div>
  const has = (f: string): boolean => cat.has.some((h) => h === f)
  const nowOf = (m: Record<number, string>): string => (cur ? m[cur.id] : '') || '—'
  const teamPick = team != null ? cat.state.teamStadiums[team] : undefined

  return (
    <div className="teams">
      <aside className="leagues">
        <div className="leagues-head">Competições</div>
        <input className="search" style={{ margin: '0 6px 6px' }} placeholder="Pesquisar…" value={q} onChange={(e) => setQ(e.target.value)} />
        {comps.map((c) => {
          const st = cat.state.comps[c.id]
          return (
            <button key={c.id} className={'league' + (sel === c.id ? ' active' : '')} onClick={() => { setSel(c.id); setTeam(null) }}>
              <span className="grow">{st ? '● ' : ''}{c.name}</span><span>{c.teams.length || ''}</span>
            </button>
          )
        })}
      </aside>
      <section className="team-list">
        <div className="toolbar">
          <b>{cur?.name ?? 'Competições'}</b>{cur && <span className="muted small">ID {cur.id}</span>}
          <div className="grow" />
          <button className="btn small" disabled={busy} title="Guarda as tuas alterações num ficheiro .kcpack para partilhar" onClick={() => run(async () => { const p = await window.kc.compExport(); if (p) notify('ok', 'Pacote guardado: ' + p) })}>Exportar pacote</button>
          <button className="btn small" disabled={busy} title="Aplica um .kcpack de outra pessoa (junta às tuas alterações)" onClick={() => run(async () => { const w = await window.kc.compImport(); if (w) notify(w.length ? 'err' : 'ok', w.length ? 'Pacote importado. Em falta neste jogo: ' + w.join('; ') : 'Pacote importado') })}>Importar pacote</button>
          <button className="btn small danger" disabled={busy} onClick={async () => { if (await askConfirm('Repor todas as alterações de competições e estádios das equipas? Os mapas do Sider voltam ao que o jogo tinha.', { ok: 'Repor tudo', danger: true })) await run(() => window.kc.compResetAll(), 'Competições repostas') }}>Repor tudo</button>
        </div>
        {cur && (
          <div className="comp-body">
            <Section title="Logo da competição">
              <ImagePick kind="logo" id={cur.id} ver={ver} has={!!a.logo} label="Escolher logo…" onPick={(p) => set({ logoPath: p }, 'Logo aplicado')} onClear={() => set({ logoPath: null })} />
              <div className="muted small">Escreve emblemLc em livecpk\KitCreator (PNG 256/512, variantes normal, b e w).</div>
            </Section>
            <Section title="Badge de manga">
              <ImagePick kind="badge" id={cur.id} ver={ver} has={!!a.badge} label="Escolher badge…" onPick={(p) => set({ badgePath: p }, 'Badge aplicado')} onClear={() => set({ badgePath: null })} />
              <div className="muted small">Cria content\SleeveBadge\KitCreator_{cur.id} e uma linha na secção KitCreator do map.txt.</div>
            </Section>
            <Section title="Estádio">
              {has('stadiums/map_competitions.txt') ? (
                <div className="comp-img-row">
                  {a.stadium ? <Prev kind="stadium" id={a.stadium.folder} size={72} /> : null}
                  <div className="comp-img-btns">
                    <b>{a.stadium?.name ?? 'Original do jogo'}</b>
                    <span className="muted small">No jogo: {nowOf(cat.current.stadiums)}</span>
                    <div><button className="btn small" onClick={() => setPick('stadium')}>Escolher estádio…</button> {a.stadium && <button className="btn small ghost" onClick={() => set({ stadium: null })}>Repor</button>}</div>
                  </div>
                </div>
              ) : <div className="muted small">Servidor de estádios do Sider não encontrado.</div>}
            </Section>
            <Section title="Scoreboard">
              {has('scoreboards/map_competitions.txt') ? (
                <Row label={'No jogo: ' + nowOf(cat.current.scoreboards)}>
                  <select value={a.scoreboard ?? ''} onChange={(e) => set({ scoreboard: e.target.value || null })}>
                    <option value="">Original do jogo</option>
                    {cat.scoreboards.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Row>
              ) : <div className="muted small">Servidor de scoreboards do Sider não encontrado.</div>}
            </Section>
            <Section title="Bola">
              {has('omb/map_competitions.txt') ? (
                <div className="comp-img-row">
                  {a.ball ? <Prev kind="ball" id={a.ball.folder} size={72} /> : null}
                  <div className="comp-img-btns">
                    <b>{a.ball?.name ?? 'Original do jogo'}</b>
                    <span className="muted small">No jogo: {nowOf(cat.current.balls)}</span>
                    <div><button className="btn small" onClick={() => setPick('ball')}>Escolher bola…</button> {a.ball && <button className="btn small ghost" onClick={() => set({ ball: null })}>Repor</button>}</div>
                  </div>
                </div>
              ) : <div className="muted small">Servidor de bolas do Sider não encontrado.</div>}
            </Section>
            {Object.keys(a).length > 0 && <div><button className="btn small danger" onClick={() => set({ reset: true }, 'Competição reposta')}>Repor esta competição</button></div>}
            {cur.teams.length > 0 && (
              <Section title={`Equipas (${cur.teams.length})`}>
                <div className="comp-teams">
                  {cur.teams.map((id) => {
                    const t = byId.get(id)
                    if (!t) return null
                    return (
                      <button key={id} className={'comp-team' + (team === id ? ' active' : '')} onClick={() => setTeam(id)}>
                        <Emblem id={id} size={36} /><span className="grow">{t.name}</span>{cat.state.teamStadiums[id] && <span title="Estádio personalizado">●</span>}
                      </button>
                    )
                  })}
                </div>
              </Section>
            )}
            {team != null && byId.get(team) && (
              <Section title={byId.get(team)!.name}>
                {has('stadiums/map_teams.txt') ? (
                  <div className="comp-img-row">
                    {teamPick ? <Prev kind="stadium" id={teamPick.folder} size={72} /> : null}
                    <div className="comp-img-btns">
                      <b>{teamPick?.name ?? 'Original do jogo'}</b>
                      <span className="muted small">No jogo: {cat.current.teamStadiums[team] || '—'}</span>
                      <div><button className="btn small" onClick={() => setPick({ team })}>Escolher estádio…</button> {teamPick && <button className="btn small ghost" onClick={() => run(() => window.kc.compTeamStadium(team, null))}>Repor</button>}</div>
                    </div>
                  </div>
                ) : <div className="muted small">Servidor de estádios do Sider não encontrado.</div>}
                <TeamData cat={cat} teamId={team} ver={ver} busy={busy} apply={(p, ok) => run(async () => { await window.kc.compTeamSet(team, p); await refreshTeams() }, ok)} />
              </Section>
            )}
          </div>
        )}
      </section>
      {pick && (pick === 'ball' ? (
        <PickModal title="Escolher bola" items={cat.balls.map((b) => ({ key: b.folder, label: b.name, sub: 'ID ' + b.id, node: b.preview ? <Prev kind="ball" id={b.folder} size={84} /> : <div className="comp-prev" style={{ width: 84, height: 84 }} /> }))}
          onClose={() => setPick(null)} onPick={(k) => { const b = cat.balls.find((x) => x.folder === k)!; setPick(null); const bp: BallPick = { id: b.id, name: b.name, folder: b.folder }; void set({ ball: bp }, 'Bola aplicada') }} />
      ) : (
        <PickModal title="Escolher estádio" items={cat.stadiums.map((s) => ({ key: s.folder, label: s.name, sub: 'ID ' + s.id, node: <Prev kind="stadium" id={s.folder} size={84} /> }))}
          onClose={() => setPick(null)} onPick={(k) => {
            const s = cat.stadiums.find((x) => x.folder === k)!; const sp: StadiumPick = { id: s.id, name: s.name, folder: s.folder }
            const target = pick
            setPick(null)
            if (typeof target === 'object') void run(() => window.kc.compTeamStadium(target.team, sp), 'Estádio aplicado')
            else void set({ stadium: sp }, 'Estádio aplicado')
          }} />
      ))}
    </div>
  )
}
