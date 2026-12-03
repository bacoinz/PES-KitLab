import { useMemo, useState } from 'react'
import { useApp } from '../../state'
import { slotLabel, uid, type Asset } from '../../model/design'
import { rgbaToCanvas, canvasToDataUrl } from '../../compositor/images'
import type { TabCtx } from './ctx'

/** "Copy from another existing kit": the texture of a kit (p1, p2…) of any team or referee set in the game becomes the base of this kit. */
export function CopyFromKit({ ctx }: { ctx: TabCtx }): JSX.Element {
  const teams = useApp((s) => s.teams)
  const { kit, up, addAsset, notify } = ctx
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [teamId, setTeamId] = useState<number | null>(null)
  const found = useMemo(() => {
    const t = q.trim().toLowerCase()
    return t ? teams.filter((x) => x.slots.length && (x.name.toLowerCase().includes(t) || String(x.id) === t || x.league.toLowerCase().includes(t))).slice(0, 40) : []
  }, [teams, q])
  const team = teams.find((x) => x.id === teamId)
  const take = async (slot: string): Promise<void> => {
    if (!team) return
    const img = await window.kc.readKitTexture(team.id, slot, 'kit', 0)
    if (!img) return notify('err', 'Esse kit não tem textura no jogo')
    const a: Asset = { id: uid(), name: `${team.name} ${slotLabel(team.id, slot)}`, dataUrl: await canvasToDataUrl(rgbaToCanvas(img)) }
    addAsset(a)
    // the settings that go with the texture (collar, shirt / shorts model…), like opening a game kit
    const cfg: Record<string, number | string> = {}
    for (const [key, val] of Object.entries(team.slots.find((s) => s.slot === slot)?.config ?? {})) {
      if ((/File$|Color/i.test(key) && key !== 'UndershirtColor') || val === '') continue
      cfg[key] = Number.isFinite(Number(val)) ? Number(val) : val
    }
    up((k) => ({ ...k, base: { ...k.base, kind: 'image', imageAssetId: a.id, recolor: [], clean: undefined, cleanLogos: undefined, cleanRects: undefined }, config: { ...k.config, ...cfg } }))
    notify('ok', `Kit copiado de ${team.name} (${slotLabel(team.id, slot)})`)
  }
  return (
    <>
      <div className="btn-row"><button className={'btn small' + (open ? ' primary' : '')} title="Usa o kit de outra equipa ou competição como base deste" onClick={() => setOpen(!open)}>Copiar de outro kit do jogo…</button></div>
      {open && (
        <div className="copy-kit">
          <div className="muted small">Usa o kit (p1, p2…) de outra equipa ou competição como base deste, para reutilizar o modelo e depois mudar só o que for preciso (os patrocínios, por exemplo).</div>
          <input className="search" placeholder="Pesquisar equipa ou competição…" value={q} onChange={(e) => { setQ(e.target.value); setTeamId(null) }} />
          {!team && found.map((t) => <button key={t.id} className="btn small ghost copy-kit-row" onClick={() => setTeamId(t.id)}>{t.name} <span className="muted">· {t.league}</span></button>)}
          {team && (
            <>
              <div className="small"><b>{team.name}</b> <button className="btn tiny ghost" onClick={() => setTeamId(null)}>mudar</button></div>
              <div className="btn-row">{team.slots.map((s) => <button key={s.slot} className="btn small" onClick={() => void take(s.slot)}>{slotLabel(team.id, s.slot)}</button>)}</div>
            </>
          )}
        </div>
      )}
    </>
  )
}
