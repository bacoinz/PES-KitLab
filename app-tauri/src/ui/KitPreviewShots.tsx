import { useEffect, useRef, useState } from 'react'
import { composeKit } from '../compositor/compose'
import { KitViewer, type CamView } from '../three/KitViewer'
import { canvasToDataUrl, canvas, ctx2d } from '../compositor/images'
import type { Asset, KitDesign } from '../model/design'

/** `<kit>_1` shirt front, `_2` shirt back, `_3` whole kit */
const VIEWS: CamView[] = ['front', 'back', 'all']

export interface Shot { id: string; dataUrl: string }

/** File name prefix of a kit's previews: 1, 2, 3… for players, g1… for goalkeepers; null for versions (no previews). */
export const previewName = (slot: string): string | null => {
  const m = /^([pg])(\d{1,2})$/.exec(slot)
  return m ? (m[1] === 'g' ? 'g' : '') + m[2] : null
}

/** Off-screen 3D view that photographs the kits one after the other, then calls `done`. */
export function KitPreviewShots({ kits, assets, done }: { kits: KitDesign[]; assets: Record<string, Asset>; done: (shots: Shot[], error?: unknown) => void }): JSX.Element | null {
  const [i, setI] = useState(0)
  const [tex, setTex] = useState<OffscreenCanvas | null>(null)
  const take = useRef<((view?: CamView) => Promise<Blob | null>) | null>(null)
  const shots = useRef<Shot[]>([])
  const kit = kits[i]
  useEffect(() => {
    setTex(null)
    if (!kit) return
    let alive = true
    composeKit(kit, assets).then((c) => { if (alive) setTex(c) }).catch((e) => done([], e))
    return () => { alive = false }
  }, [kit]) // eslint-disable-line react-hooks/exhaustive-deps
  const shoot = async (): Promise<void> => {
    try {
      for (const [n, view] of VIEWS.entries()) {
        const blob = await take.current?.(view)
        if (!blob) throw new Error('Não foi possível desenhar a pré-visualização 3D.')
        const bmp = await createImageBitmap(blob)
        const c = canvas(bmp.width, bmp.height)
        ctx2d(c).drawImage(bmp, 0, 0)
        shots.current.push({ id: `${previewName(kit.slot)}_${n + 1}`, dataUrl: await canvasToDataUrl(c) })
      }
      if (i + 1 < kits.length) setI(i + 1)
      else done(shots.current)
    } catch (e) { done([], e) }
  }
  if (!kit || !tex) return null
  const cfg = (key: string, d: number): number => { const v = Number(kit.config[key]); return kit.config[key] !== undefined && Number.isFinite(v) ? v : d }
  return (
    <div style={{ position: 'fixed', left: -10000, top: 0, width: 1100, height: 1000 }} aria-hidden>
      <KitViewer key={i} texture={tex} version={1} collar={cfg('Collar', 66)} shortsModel={cfg('ShortsModel', 1)} armband={!!kit.armband?.show}
        tight={cfg('TightKit', 1) === 1} kappa={cfg('ShortSleevesModel', 1) === 2} shine={kit.shine ?? 0}
        snapshot={(f) => { take.current = f }} onBuilt={() => void shoot()} />
    </div>
  )
}
