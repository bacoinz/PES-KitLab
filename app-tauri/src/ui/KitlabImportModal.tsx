/** Import dialog for a `.kitlab` file: the team, which kits of the file go to which kit slot, and whether to use the
 *  file's crest / brand / sponsors. The kits become a new version of the team (Versões), not written to the game. */
import { useEffect, useMemo, useState } from 'react'
import type { TeamInfo } from '@shared/types'
import { useApp } from '../state'
import { ALL_SLOTS, SLOT_LABEL, type TeamProject } from '../model/design'
import { exportKitlab, importKitlabVersion, kitlabShareOk, slotFamily, useKitlabUi, type KitlabPick, type ParsedKitlab } from '../kitlab'
import { composeKit, frontThumb } from '../compositor/compose'
import { canvasToDataUrl } from '../compositor/images'
import { kitPreview3d } from '../previews'
import { Snapshots } from './Snapshots'

/** Every kit in its own slot when it is free among the picks, else the next free one of its kind. */
function defaultSlots(file: ParsedKitlab): string[] {
  const used = new Set<string>()
  return file.kits.map((k) => {
    const s = used.has(k.slot) ? ALL_SLOTS.find((x) => slotFamily(x) === slotFamily(k.slot) && !used.has(x)) ?? k.slot : k.slot
    used.add(s)
    return s
  })
}

export function KitlabImportModal({ file, teamId, onClose }: { file: ParsedKitlab; teamId?: number; onClose: () => void }): JSX.Element {
  const { teams, notify, refreshTeams } = useApp()
  const [team, setTeam] = useState<TeamInfo | undefined>(() =>
    teams.find((t) => t.id === teamId) ?? (file.team ? teams.find((t) => t.name.toLowerCase() === file.team.toLowerCase()) : undefined))
  const [q, setQ] = useState('')
  const found = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (s ? teams.filter((t) => t.name.toLowerCase().includes(s) || String(t.id) === s) : teams).slice(0, 300)
  }, [teams, q])
  const [on, setOn] = useState<boolean[]>(() => file.kits.map(() => true))
  const [slots, setSlots] = useState<string[]>(() => defaultSlots(file))
  const anyCrest = file.kits.some((k) => k.crestId), anyBrand = file.kits.some((k) => k.brandId)
  const sponsors = file.kits.reduce((n, k) => n + k.sponsors, 0)
  const fileCrest = file.kits.map((k) => k.crestId).find(Boolean), fileBrand = file.kits.map((k) => k.brandId).find(Boolean)
  // the team's crest is usually the right one (a club's own file brings its own: same team name)
  const sameTeam = !!team && !!file.team && team.name.toLowerCase() === file.team.toLowerCase()
  const [crest, setCrest] = useState(sameTeam)
  const [brand, setBrand] = useState(true)
  const [withSponsors, setWithSponsors] = useState(true)
  const [name, setName] = useState('Importado: ' + file.name)
  const [imgs, setImgs] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<TeamInfo | null>(null)
  useEffect(() => {
    let live = true
    const key = 'kitlab:' + Math.random().toString(36).slice(2)
    void (async () => {
      for (const [i, k] of file.kits.entries()) {
        const img = await kitPreview3d(k.kit, file.assets, 'torso', key + i).catch(() => '')
        if (!live) return
        setImgs((v) => { const n = [...v]; n[i] = img; return n })
      }
    })()
    return () => { live = false }
  }, [file])
  useEffect(() => {
    const k = (e: KeyboardEvent): void => { if (e.key === 'Escape' && !busy) onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose, busy])
  if (done) return <Snapshots team={done} onClose={onClose} />
  const picks: KitlabPick[] = file.kits.flatMap((_, i) => (on[i] ? [{ kit: i, slot: slots[i] }] : []))
  const dup = picks.find((p, i) => picks.findIndex((x) => x.slot === p.slot) !== i)
  const taken = new Set(team?.slots.map((s) => s.slot) ?? [])
  const doImport = async (): Promise<void> => {
    if (!team || !picks.length || dup) return
    setBusy(true)
    try {
      await importKitlabVersion(team, file, picks, { crest, brand, sponsors: withSponsors }, name, (m) => useApp.setState({ progress: m }))
      await refreshTeams()
      notify('ok', `${picks.length} kit(s) importado(s) numa versão nova de ${team.name}`)
      setDone(team)
    } catch (e) { notify('err', String((e as Error).message ?? e)) } finally { useApp.setState({ progress: '' }); setBusy(false) }
  }
  const Thumb = ({ id }: { id?: string }): JSX.Element | null => (id && file.assets[id] ? <img className="logo-thumb big" src={file.assets[id].dataUrl} alt="" title={file.assets[id].name} /> : null)
  return (
    <div className="modal-bg" onPointerDown={() => { if (!busy) onClose() }}>
      <div className="modal kitlab-import" onPointerDown={(e) => e.stopPropagation()}>
        <div className="modal-head"><b>Importar .kitlab</b><span className="muted small"> · {file.name}{file.team && file.team !== file.name ? ' · ' + file.team : ''}</span><div className="grow" /><button className="btn ghost" disabled={busy} onClick={onClose}>✕</button></div>
        <div className="kitlab-opts pad">
          <div className="set-grid">
            <label>Equipa</label>
            <div className="kitlab-team">
              <input placeholder="Procurar equipa" value={q} onChange={(e) => setQ(e.target.value)} />
              <select value={team?.id ?? ''} onChange={(e) => setTeam(teams.find((t) => t.id === Number(e.target.value)))}>
                {!team && <option value="">— escolhe a equipa —</option>}
                {team && !found.includes(team) && <option value={team.id}>{team.name}</option>}
                {found.map((t) => <option key={t.id} value={t.id}>{t.name} · {t.league}</option>)}
              </select>
            </div>
          </div>
          <div className="kitlab-kits">
            {file.kits.map((k, i) => (
              <div key={i} className={'kitlab-kit' + (on[i] ? '' : ' off')}>
                <label className="check"><input type="checkbox" checked={on[i]} onChange={(e) => setOn((v) => v.map((x, j) => (j === i ? e.target.checked : x)))} /> {SLOT_LABEL[k.slot] ?? k.slot}</label>
                <div className="kitlab-prev">{imgs[i] ? <img src={imgs[i]} alt="" /> : imgs[i] === '' ? <span className="muted small">—</span> : <span className="spinner" />}</div>
                <select value={slots[i]} disabled={!on[i]} title="Equipamento de destino" onChange={(e) => setSlots((v) => v.map((x, j) => (j === i ? e.target.value : x)))}>
                  {ALL_SLOTS.filter((s) => slotFamily(s) === slotFamily(k.slot)).map((s) => <option key={s} value={s}>{SLOT_LABEL[s] ?? s}</option>)}
                </select>
                {on[i] && taken.has(slots[i]) && <span className="muted small">Substitui o que a equipa já tem</span>}
              </div>
            ))}
          </div>
          {anyCrest && (
            <label className="check kitlab-row">
              <input type="checkbox" checked={crest} onChange={(e) => setCrest(e.target.checked)} />
              <span className="grow">Usar o emblema do ficheiro</span><Thumb id={fileCrest} />
            </label>
          )}
          {anyBrand && (
            <label className="check kitlab-row">
              <input type="checkbox" checked={brand} onChange={(e) => setBrand(e.target.checked)} />
              <span className="grow">Usar a marca do ficheiro</span><Thumb id={fileBrand} />
            </label>
          )}
          {sponsors > 0 && (
            <label className="check kitlab-row">
              <input type="checkbox" checked={withSponsors} onChange={(e) => setWithSponsors(e.target.checked)} />
              <span className="grow">Importar os patrocinadores ({sponsors})</span>
            </label>
          )}
          <div className="set-grid">
            <label>Nome da versão</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="muted small">Os kits entram numa versão nova da equipa (Versões), com os outros equipamentos dela. O jogo só muda quando ativares essa versão. Sem a opção do emblema ou da marca, a posição, o tamanho e as cores ficam as do ficheiro, mas a imagem passa a ser a da equipa.</div>
          {dup && <div className="kitlab-warn">Há dois kits para o mesmo equipamento ({SLOT_LABEL[dup.slot] ?? dup.slot}).</div>}
          {file.missingFonts.length > 0 && <div className="kitlab-warn">Tipos de letra que não estão instalados neste PC: {file.missingFonts.join(', ')}. O kit usa outro no lugar deles.</div>}
          {file.missingAssets > 0 && <div className="kitlab-warn">{file.missingAssets} imagem(ns) em falta no ficheiro.</div>}
          <div className="set-row"><div className="grow" /><button className="btn" disabled={busy} onClick={onClose}>Cancelar</button><button className="btn primary" disabled={busy || !team || !picks.length || !!dup} onClick={doImport}>{busy ? <span className="spinner" /> : null} Importar</button></div>
        </div>
      </div>
    </div>
  )
}

/** The open .kitlab dialogs, for the whole app (topbar button, drag and drop, team cards, editor). */
export function KitlabDialogs(): JSX.Element | null {
  const { exp, imp } = useKitlabUi()
  if (imp) return <KitlabImportModal file={imp.file} teamId={imp.teamId} onClose={() => useKitlabUi.setState({ imp: null })} />
  if (exp) return <KitlabExportModal project={exp.project} initial={exp.slots} onClose={() => useKitlabUi.setState({ exp: null })} />
  return null
}

/** Which kits of a project go into one `.kitlab`. */
function KitlabExportModal({ project, initial, onClose }: { project: TeamProject; initial: string[]; onClose: () => void }): JSX.Element {
  const notify = useApp((s) => s.notify)
  const [sel, setSel] = useState<Set<string>>(() => new Set(initial.length ? initial : project.kits.map((k) => k.slot)))
  const [thumbs, setThumbs] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    void (async () => {
      for (const k of project.kits) {
        const t = await composeKit(k, project.assets, { scale: 0.25 }).then((c) => canvasToDataUrl(frontThumb(c, 128))).catch(() => '')
        if (!live) return
        setThumbs((v) => ({ ...v, [k.slot]: t }))
      }
    })()
    return () => { live = false }
  }, [project])
  useEffect(() => {
    const k = (e: KeyboardEvent): void => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const toggle = (s: string): void => setSel((v) => { const n = new Set(v); if (n.has(s)) n.delete(s); else n.add(s); return n })
  const go = async (): Promise<void> => {
    if (!(await kitlabShareOk())) return
    setBusy(true)
    try {
      const r = await exportKitlab(project, [...sel], await window.kc.getVersion())
      if (r.path) { notify('ok', `${sel.size} kit(s) exportado(s): ${r.path}`); onClose() }
    } catch (e) { notify('err', String((e as Error).message ?? e)) } finally { setBusy(false) }
  }
  return (
    <div className="modal-bg" onPointerDown={onClose}>
      <div className="modal kitlab-import" onPointerDown={(e) => e.stopPropagation()}>
        <div className="modal-head"><b>Exportar .kitlab</b><span className="muted small"> · {project.teamName}</span><div className="grow" /><button className="btn ghost" onClick={onClose}>✕</button></div>
        <div className="kitlab-opts pad">
          <div className="muted small">Escolhe os equipamentos: ficam todos num só ficheiro .kitlab, com o emblema, a marca e as imagens que usam.</div>
          <div className="kitlab-kits">
            {project.kits.map((k) => (
              <label key={k.slot} className={'kitlab-kit' + (sel.has(k.slot) ? '' : ' off')}>
                <span className="check"><input type="checkbox" checked={sel.has(k.slot)} onChange={() => toggle(k.slot)} /> {SLOT_LABEL[k.slot] ?? k.slot}</span>
                <div className="kitlab-prev">{thumbs[k.slot] ? <img src={thumbs[k.slot]} alt="" /> : thumbs[k.slot] === '' ? <span className="muted small">—</span> : <span className="spinner" />}</div>
              </label>
            ))}
          </div>
          <div className="set-row">
            <button className="btn small" onClick={() => setSel(new Set(project.kits.map((k) => k.slot)))}>Todos</button>
            <button className="btn small" onClick={() => setSel(new Set())}>Nenhum</button>
            <div className="grow" />
            <button className="btn" onClick={onClose}>Cancelar</button>
            <button className="btn primary" disabled={busy || !sel.size} onClick={go}>Exportar</button>
          </div>
        </div>
      </div>
    </div>
  )
}
