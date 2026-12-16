/** The waving preview of the flag being edited: the composed texture put on the source's atlas, as saving does. */
import { useEffect, useMemo, useState } from 'react'
import { MIRRORED } from '../../flagMirrored'
import { useApp } from '../../state'
import { FlagViewer } from '../../three/FlagViewer'
import { buildAtlas, defaultLook, sourceAtlas, COMMON_CLOTH, type Cloth } from '../../flag'

export function FlagStage({ tex, version }: { tex: HTMLCanvasElement | null; version: number }): JSX.Element {
  const meta = useApp((s) => s.editingFlag)!
  const look = useApp((s) => s.project?.kits[0].flag) ?? defaultLook()
  const target = meta.targets[0] ?? 'common'
  const [source, setSource] = useState<{ img: HTMLImageElement; cloth: Cloth } | null>(null)
  useEffect(() => {
    let alive = true
    Promise.all([sourceAtlas(meta.from, target), window.kc.cfCloth(target, look.shape)]).then(([img, cloth]) => { if (alive) setSource({ img, cloth }) })
      .catch((e) => useApp.getState().notify('err', String((e as Error)?.message ?? e)))
    return () => { alive = false }
  }, [meta.from, target, look.shape])
  const atlas = useMemo(() => (tex && source ? buildAtlas(tex, source.img, source.cloth, { ...meta, mirror: meta.mirror !== MIRRORED.has(meta.from.id) }, look) : null), [tex, version, source, meta.mirror, meta.pole, meta.cap, look.shape, look.sleeve]) // eslint-disable-line react-hooks/exhaustive-deps
  return <FlagViewer atlas={atlas} version={version} cloth={source?.cloth ?? COMMON_CLOTH} long={look.shape === 'tri1'} background={null} />
}
