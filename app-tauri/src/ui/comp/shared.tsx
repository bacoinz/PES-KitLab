import { useEffect, useMemo, useRef, useState } from 'react'

const cache = new Map<string, Promise<string | null>>()
export type PrevKind = 'stadium' | 'ball' | 'logo' | 'badge' | 'coach' | 'emblem'

/** Preview (PNG data URL) of a stadium, ball, competition logo, badge, coach photo or crest; `ver` forces a reload after an edit. */
export function Prev({ kind, id, ver = 0, size = 96 }: { kind: PrevKind; id: string; ver?: number; size?: number }): JSX.Element {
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
    setSrc(null)
    p.then((u) => { if (alive) setSrc(u) })
    return () => { alive = false }
  }, [vis, kind, id, ver])
  const wide = kind === 'stadium'
  return <div ref={ref} className="comp-prev" style={{ width: wide ? size * 1.5 : size, height: size }}>{src ? <img src={src} alt="" /> : <span className="muted small">{vis ? 'sem imagem' : ''}</span>}</div>
}

export interface Item { key: string; label: string; sub?: string; node?: JSX.Element }
export function PickModal({ title, items, onPick, onClose }: { title: string; items: Item[]; onPick: (key: string) => void; onClose: () => void }): JSX.Element {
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

/** Preview + "choose image" / "restore original" buttons of a logo, badge or crest. */
export function ImagePick({ kind, id, ver, has, label, onPick, onClear }: { kind: PrevKind; id: string; ver: number; has: boolean; label: string; onPick: (path: string) => void; onClear: () => void }): JSX.Element {
  return (
    <div className="comp-img-row">
      <Prev kind={kind} id={id} ver={ver} size={88} />
      <div className="comp-img-btns">
        <button className="btn small" onClick={async () => { const f = await window.kc.pickFiles([{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }]); if (f[0]) onPick(f[0]) }}>{label}</button>
        {has && <button className="btn small ghost" onClick={onClear}>Repor original</button>}
        <span className="muted small">{has ? 'Personalizado' : 'Original do jogo'}</span>
      </div>
    </div>
  )
}
