import { useMemo } from 'react'
import { useApp } from '../../state'
import type { Asset, KitDesign, OverlayLayer } from '../../model/design'
import { cachedPreview, kitPreview3d } from '../../previews'
import { composeKit } from '../../compositor/compose'
import { defaultLook, FLAG_WINDOW } from '../../flag'
import { stripLogos } from './helpers'

/** The plain kit the picker grids draw their previews on (Definições → Pré-visualizações sets its colours) and the 3D preview of one layer on it. */
export function usePreviewKit(kit: KitDesign, assets: Record<string, Asset>) {
  const settings = useApp((s) => s.settings)
  const PV = useMemo(() => settings?.previewColors ?? ['#ff1493', '#39ff14', '#00e5ff'], [settings?.previewColors])
  const PVB = settings?.previewBase ?? '#eeeeee'
  const pvKit: KitDesign = useMemo(() => ({
    ...kit, layers: [], fills: {}, fabrics: [], raglan: undefined, sleeveStitch: undefined, sleeveTrim: undefined,
    colors: { ...kit.colors, shirt: PVB, sleeves: PVB, shorts: PVB, socks: PVB, cuffs: PVB, collar: '#cfcfcf' },
    sleevePattern: { ...kit.sleevePattern, id: 'none' }, shortsPattern: { ...kit.shortsPattern, id: 'none' }, socksPattern: { ...kit.socksPattern, id: 'none' },
    cuffs: { ...(kit.cuffs ?? { c1: PVB, c2: PVB, width: 60 }), style: 'none' }, collar: { style: 'solid', c1: '#cfcfcf', c2: PV[1], c3: PV[2] }
  }), [kit, PV, PVB])
  const pv3 = (L: OverlayLayer, P: 'torso' | 'shorts' | 'socks' | 'cuff' | 'side' | 'shoulder', key: string, base: KitDesign = kit): Promise<string> =>
    base.flag ? flagPreview(L, base, key) : kitPreview3d({ ...stripLogos(base), layers: [L] }, assets, P, key + JSON.stringify([base.colors, base.config.Collar, base.config.ShortsModel, base === pvKit ? PV : 0]))
  // on a flag the preview is the flag itself, not a shirt
  const flagPreview = (L: OverlayLayer, base: KitDesign, key: string): Promise<string> =>
    cachedPreview('flag:' + key + JSON.stringify([base.colors.shirt, base.base, L]), async () => {
      const t = await composeKit({ ...base, layers: [L], flag: defaultLook() }, assets, { scale: 0.5 })
      const c = document.createElement('canvas'), W = FLAG_WINDOW
      c.width = 320; c.height = 271
      c.getContext('2d')!.drawImage(t, W.x / 2, W.y / 2, W.w / 2, W.h / 2, 0, 0, c.width, c.height)
      return c.toDataURL('image/png')
    })
  return { PV, PVB, pvKit, pv3 }
}
