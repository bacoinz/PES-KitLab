/**
 * "Bandeiras de Canto" tab (beta): the corner flags of the pack and ours, grouped like the adboards by the country
 * of the competition or club that shows them, one card per owner with all its flags (like a team's kits). Opening
 * one goes to the kit editor (see flag.ts).
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CfFlag, CfList } from '@shared/ipc'
import { useApp, FLAG_TEAM } from '../../state'
import { Flag } from '../Flag'
import { Emblem } from '../Teams'
import { Prev } from '../comp/shared'
import { OTHER, byOwner, groupRank, type Owner } from '../ab/abOwner'
import { askConfirm } from '../dialogs'
import { Icon } from '../icons'
import { t as tr } from '../../i18n'
import { image, forgetAtlases, COMMON_CLOTH } from '../../flag'
import { MIRRORED } from '../../flagMirrored'
import { compsOf, flagOwner, loadCatalog, openKey, openNew, openOwn, openPack, type Catalog, type Comp } from './flags'

const MINE = 'As minhas bandeiras'
const key = (f: CfFlag): string => f.source + ':' + f.id

// thumbnails: the textures are big, so at most two are read at a time
const thumbs = new Map<string, string>()
let running = 0
const waiting: (() => void)[] = []
/** after saving: our flag of this name has a new texture */
export const forgetThumb = (name: string): void => { thumbs.delete('own:' + name) }
/** the cloth of a flag, the right way round */
async function thumb(f: CfFlag): Promise<string> {
  const hit = thumbs.get(key(f))
  if (hit) return hit
  if (running >= 2) await new Promise<void>((go) => waiting.push(go))
  running++
  try {
    const target = f.targets.includes('common') ? 'common' : f.targets[0]
    const im = await image(await window.kc.cfAtlas(f.source, f.id, target))
    const c = document.createElement('canvas'), k = im.width / 1024, [x0, y0, x1, y1] = COMMON_CLOTH
    c.width = 260; c.height = 220
    const g = c.getContext('2d')!
    if (MIRRORED.has(f.source === 'pack' ? f.id : f.from)) { g.translate(c.width, 0); g.scale(-1, 1) }
    g.drawImage(im, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, 0, 0, c.width, c.height)
    const url = c.toDataURL('image/png')
    thumbs.set(key(f), url)
    return url
  } finally { running--; waiting.shift()?.() }
}

export function Thumb({ flag }: { flag: CfFlag }): JSX.Element {
  const [url, setUrl] = useState(thumbs.get(key(flag)) ?? '')
  const [failed, setFailed] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  // the textures are big: only the ones on screen are read
  useEffect(() => {
    const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setSeen(true); o.disconnect() } })
    if (ref.current) o.observe(ref.current)
    return () => o.disconnect()
  }, [])
  useEffect(() => {
    if (!seen) return
    let live = true
    thumb(flag).then((u) => { if (live) setUrl(u) }, () => { if (live) setFailed(true) })
    return () => { live = false }
  }, [flag, seen])
  return <div ref={ref} className="cf-thumb">{url ? <img src={url} alt="" /> : <span className="muted small">{failed ? 'Sem pré-visualização' : 'A ler…'}</span>}</div>
}

/** Before another flag takes the editor tab: false = stay (the same one, already open, or unsaved edits kept). */
async function replaceOpen(same?: string): Promise<boolean> {
  const s = useApp.getState()
  const open = [s, s.parked].find((x) => x?.project?.teamId === FLAG_TEAM)
  if (!open) return true
  if (same && s.editingFlag && openKey(s.editingFlag) === same) { s.setView('cfEdit'); return false }
  return open.project === open.savedProject || askConfirm(tr('Há alterações por guardar nesta bandeira. Fechar na mesma e perdê-las?'), { ok: 'Fechar', danger: true })
}

interface Card { key: string; owner: Owner; club: boolean; flags: CfFlag[] }

export function CfTab(): JSX.Element {
  const notify = useApp((s) => s.notify)
  const [list, setList] = useState<CfList | null>(null)
  const [cat, setCat] = useState<Catalog>({ comps: [], teams: [], colors: {} })
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<string | null>(null)
  const [size, setSize] = useState(() => Number(localStorage.getItem('kc.cfGrid')) || 260)
  const [creating, setCreating] = useState(false)
  const fail = useCallback((e: unknown) => notify('err', String((e as Error)?.message ?? e)), [notify])

  const reload = useCallback(async () => {
    try {
      const [l, c] = await Promise.all([window.kc.cfList(), loadCatalog()])
      setList(l); setCat(c)
    } catch (e) { fail(e) }
  }, [fail])
  useEffect(() => { void reload() }, [reload])

  const cards = useMemo(() => {
    const m = new Map<string, Card>()
    // a pack flag we already have our own copy of is not shown again
    const copied = new Set((list?.flags ?? []).filter((f) => f.source === 'own').map((f) => f.from))
    for (const f of [...(list?.flags ?? [])].sort((a, b) => Number(b.source === 'own') - Number(a.source === 'own'))) {
      if (f.source === 'pack' && copied.has(f.id)) continue
      const { key, owner, club } = flagOwner(f, cat)
      const card = m.get(key)
      if (card) card.flags.push(f); else m.set(key, { key, owner, club, flags: [f] })
    }
    return [...m.values()]
  }, [list, cat])
  const groupsOf = useCallback((c: Card): string[] => (c.flags.some((f) => f.source === 'own') ? [MINE, c.owner.group || OTHER] : [c.owner.group || OTHER]), [])
  const groups = useMemo(() => {
    const m = new Map<string, number>()
    for (const c of cards) for (const g of groupsOf(c)) m.set(g, (m.get(g) ?? 0) + 1)
    const rank = (g: string): number => (g === MINE ? -1 : groupRank(g))
    return [...m.entries()].sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0], 'pt'))
  }, [cards, groupsOf])
  const cur = group && groups.some(([g]) => g === group) ? group : groups[0]?.[0] ?? null
  const n = q.trim().toLowerCase()
  const shown = cards.filter((c) => (n ? (c.owner.title + ' ' + c.flags.map((f) => f.id + ' ' + f.label).join(' ') + ' ' + groupsOf(c).join(' ')).toLowerCase().includes(n) : groupsOf(c).includes(cur!)))
    .sort((a, b) => byOwner(a.owner, b.owner))

  const edit = async (c: Card, f: CfFlag): Promise<void> => {
    if (!(await replaceOpen(key(f)))) return
    const title = c.owner.team != null || c.owner.comp != null ? c.owner.title : f.label
    void (f.source === 'own' ? openOwn(f.id) : openPack(f, list!.flags, title, c.owner.team)).catch(fail)
  }
  const remove = async (f: CfFlag): Promise<void> => {
    try {
      if (!(await askConfirm(`${f.label}\n\n` + tr('Apagar esta bandeira? É apagada a textura e as regras dos jogos. Esta ação é irremediável.'), { ok: 'Apagar', danger: true }))) return
      await window.kc.cfDelete(f.id)
      const open = useApp.getState().editingFlag
      if (open && openKey(open) === key(f)) useApp.getState().closeFlag()
      thumbs.delete(key(f)); forgetAtlases()
      await reload()
    } catch (e) { fail(e) }
  }
  const caption = (c: Card, f: CfFlag): string => (c.owner.team != null ? compsOf(f.comps, cat.comps).map((x) => x.name).join(', ') || 'Todos os jogos' : f.label)
  const card = (c: Card): JSX.Element => {
    const o = c.owner, named = c.club || o.comp != null
    // one flag of ours: its bin sits by the name; several: each has its own, over its picture
    const mine = c.flags.filter((f) => f.source === 'own')
    const bin = (f: CfFlag, cls: string): JSX.Element => <button className={'btn small ghost danger ' + cls} title="Apagar bandeira" aria-label="Apagar bandeira" onClick={() => void remove(f)}><Icon name="trash" size={14} /></button>
    return (
      <div key={c.key} className={'team-card sb-card' + (c.flags.some((f) => f.source === 'own') ? ' ab-own' : '')}>
        <div className="ab-owner">
          {o.team != null ? <Emblem id={o.team} size={36} /> : o.comp != null ? <Prev kind="logo" id={String(o.comp)} size={36} /> : <Flag name={o.group} />}
          <b data-notr={named || undefined}>{o.title}</b>
          {mine.length === 1 && bin(mine[0], 'cf-bin')}
        </div>
        <div className="cf-slots" style={{ gridTemplateColumns: `repeat(${Math.ceil(Math.sqrt(c.flags.length))}, minmax(0, 1fr))` }}>
          {c.flags.map((f) => (
            <div key={key(f)} className="cf-slot">
              <button className="cf-open" title="Editar" onClick={() => void edit(c, f)}><Thumb flag={f} /></button>
              <span className="muted small" title={caption(c, f)}>{caption(c, f)}</span>
              {mine.length > 1 && f.source === 'own' && bin(f, 'cf-bin-over')}
            </div>
          ))}
        </div>
        <div className="ab-card-acts">
          <button className="btn small primary" onClick={() => void edit(c, c.flags[0])}>Editar</button>
        </div>
      </div>
    )
  }
  // clubs under their division (their league before any cup), divisions in the game's order
  const league = new Map<number, Comp>()
  for (const c of [...cat.comps].sort((a, b) => Number(a.group.startsWith('Competições')) - Number(b.group.startsWith('Competições')) || a.order - b.order)) for (const t of c.teams) if (!league.has(t)) league.set(t, c)
  const divisions = new Map<Comp | undefined, Card[]>()
  for (const c of shown.filter((c) => c.club)) {
    const l = c.owner.team != null ? league.get(c.owner.team) : undefined
    divisions.set(l, [...(divisions.get(l) ?? []), c])
  }
  const clubs = [...divisions].sort(([a], [b]) => Number(!a) - Number(!b) || a!.group.localeCompare(b!.group, 'pt') || a!.order - b!.order)
  // the country is only said when the list mixes them
  const division = (l: Comp | undefined): string => (!l ? 'Outros clubes' : !n && l.group === cur ? l.name : `${l.group} · ${l.name}`)

  if (!list) return <div className="pv-empty"><div className="muted">A ler bandeiras…</div></div>
  return (
    <div className="teams">
      <aside className="leagues comp-leagues">
        <input className="search comp-search" placeholder="Pesquisar bandeira…" value={q} onChange={(e) => setQ(e.target.value)} />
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
          <button className="btn small primary" onClick={() => setCreating(true)}>＋ Nova bandeira</button>
          <input type="range" min={200} max={460} value={size} title="Tamanho dos cartões" onChange={(e) => { setSize(Number(e.target.value)); localStorage.setItem('kc.cfGrid', e.target.value) }} />
        </div>
        <div className="team-grid" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${size}px, 1fr))` }}>
          {shown.filter((c) => !c.club).map(card)}
          {clubs.map(([l, list]) => (
            <Fragment key={l?.id ?? 'other'}>
              <h4 className="ab-sub">{division(l)}</h4>
              {list.map(card)}
            </Fragment>
          ))}
        </div>
      </section>
      {creating && <CfNew flags={list.flags} cat={cat} onClose={() => setCreating(false)} />}
    </div>
  )
}

/** Competitions by country, or clubs by the competition they play in (their league before any cup). */
export function choices(kind: 'comp' | 'team', { comps, teams }: Catalog): [string, { id: number; name: string }[]][] {
  const groups = new Map<string, { id: number; name: string }[]>()
  const add = (g: string, id: number, name: string): void => { groups.set(g, [...(groups.get(g) ?? []), { id, name }]) }
  const sorted = [...comps].sort((a, b) => groupRank(a.group) - groupRank(b.group) || a.group.localeCompare(b.group, 'pt') || a.order - b.order)
  if (kind === 'comp') {
    for (const c of sorted) if (c.siderIds.length) add(c.group || OTHER, c.id, c.name)
    return [...groups.entries()]
  }
  const league = new Map<number, Comp>()
  const intl = (c: Comp): number => Number(c.group.startsWith('Competições'))
  for (const c of [...sorted].sort((a, b) => intl(a) - intl(b) || a.order - b.order)) for (const t of c.teams) if (!league.has(t)) league.set(t, c)
  const rank = new Map(sorted.map((c, i) => [c.id, i]))
  const at = (id: number): number => rank.get(league.get(id)?.id ?? -1) ?? 9999
  for (const t of [...teams].sort((a, b) => at(a.id) - at(b.id) || a.name.localeCompare(b.name, 'pt'))) {
    const c = league.get(t.id)
    add(c ? `${c.group} · ${c.name}` : OTHER, t.id, t.name)
  }
  return [...groups.entries()]
}

function CfNew({ flags, cat, onClose }: { flags: CfFlag[]; cat: Catalog; onClose: () => void }): JSX.Element {
  const notify = useApp((s) => s.notify)
  const [kind, setKind] = useState<'comp' | 'team'>('team')
  const [who, setWho] = useState('')
  const options = useMemo(() => choices(kind, cat), [kind, cat])
  const create = async (): Promise<void> => {
    if (!(await replaceOpen())) return
    void openNew(kind === 'team' ? { team: Number(who) } : { comp: Number(who) }, flags, cat).catch((e) => notify('err', String((e as Error)?.message ?? e)))
  }
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal ab-new" role="dialog" aria-label="Nova bandeira" onClick={(e) => e.stopPropagation()}>
        <h3>Nova bandeira</h3>
        <label className="cf-row">Tipo
          <select value={kind} onChange={(e) => { setKind(e.target.value as 'comp' | 'team'); setWho('') }}>
            <option value="team">Clube</option>
            <option value="comp">Competição</option>
          </select>
        </label>
        <label className="cf-row">{kind === 'team' ? 'Clube' : 'Competição'}
          <select value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="">Escolher…</option>
            {options.map(([g, items]) => <optgroup key={g} label={g}>{items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>)}
          </select>
        </label>
        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn primary" disabled={!who} onClick={() => void create()}>Criar</button>
        </div>
      </div>
    </div>
  )
}
