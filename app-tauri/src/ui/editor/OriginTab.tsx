import { memo, useEffect, useState } from 'react'
import type { ParsedKitlab } from '../../kitlab'
import { askConfirm, askPrompt } from '../dialogs'
import { assetFromFile } from '../../state'
import type { Asset, LogoPlacement, Logos } from '../../model/design'
import { slotLabel, isRefereeId, uid, defaultDesign, slotOrder, mergeLogos, copyNumbers, kitAssetIds } from '../../model/design'
import { TEMPLATES, applyTpl } from '../../model/templates'
import { PatternGenPanel } from '../PatternGenPanel'
import { VariantsPanel } from '../VariantsPanel'
import { palette, rgbaToCanvas, canvasToDataUrl } from '../../compositor/images'
import { Swatch } from '../ColorPicker'
import { parseKitlab } from '../../kitlab'
import { ReferencePanel } from '../ReferencePanel'
import { Section, Row, Select, Pop, MenuList, type MenuItem } from '../common'
import { ThumbButton } from '../Picker'
import { templatePreview } from '../../previews'
import type { TabCtx } from './ctx'

export const OriginTab = memo(function OriginTab({ ctx, kitPalette, swapColor, copyFrom, loadUserTpls, exportKitlabNow, setKitlabFile }: { ctx: TabCtx; kitPalette: string[]; swapColor: (from: string, to: string) => void; copyFrom: (slot: string, invert: boolean) => void; loadUserTpls: () => void; exportKitlabNow: () => Promise<void>; setKitlabFile: (f: ParsedKitlab | null) => void }): JSX.Element {
  const [licence, setLicence] = useState<string | null>(null)
  useEffect(() => { setLicence(null); if (ctx.project.teamId >= 0) window.kc.licenceHint(ctx.project.teamId).then(setLicence).catch(() => undefined) }, [ctx.project.teamId])
  const [copyColors, setCopyColors] = useState(false)
  const [comps, setComps] = useState<string[]>([])
  useEffect(() => { window.kc.listCompGroups().then((g) => setComps(g.map((x) => x.name))).catch(() => undefined) }, [])
  const { tab, kit, project, assets, atlases, up, setProject, setActiveSlot, notify, addAsset, go, setFly } = ctx
  return (
    <>
      {licence && <div className="warn-box" data-notr>⚠ {licence}</div>}
      <Section group={tab} title="Cores do kit" onActivate={() => go('all')}>
        <div className="muted small">Todas as cores deste equipamento. Muda uma e todas as camadas, designs, gola e punhos com essa cor mudam também — para fazer variantes do mesmo kit noutras cores.</div>
        <div className="kit-palette">
          {kitPalette.map((c) => <Swatch key={c} value={c} title={c} className="swatch-btn kp-sw" onChange={(v) => { if (v.toLowerCase() !== c) swapColor(c, v) }} />)}
        </div>
      </Section>
      {project.teamId >= 990000 && (
        <Section group={tab} title="Importar kit de árbitro" onActivate={() => go('all')}>
          <div className="muted small">Escolhe uma pasta de kits de árbitro (por exemplo uma do pack RefKitServer, com Asset\model\…\referee_1.ftex) e os cinco kits ficam como imagem base, para editares por cima.</div>
          <button className="btn small" onClick={async () => {
            const dir = await window.kc.pickFolder('Pasta de kits de árbitro')
            if (!dir) return
            const found: Record<string, string> = {}
            for (let n = 1; n <= 5; n++) {
              const img = await window.kc.readRefereeFolder(dir, n, 0)
              if (!img) continue
              const a: Asset = { id: uid(), name: 'árbitro ' + n, dataUrl: await canvasToDataUrl(rgbaToCanvas(img)) }
              addAsset(a)
              found['p' + n] = a.id
            }
            if (!Object.keys(found).length) return notify('err', 'Não encontrei referee_1.ftex a referee_5.ftex nessa pasta')
            setProject((p) => ({ ...p, kits: p.kits.map((k) => (found[k.slot] ? { ...k, base: { ...k.base, kind: 'image', imageAssetId: found[k.slot], recolor: [] } } : k)) }))
            notify('ok', Object.keys(found).length + ' kit(s) de árbitro importados')
          }}>Importar pasta…</button>
        </Section>
      )}
      {project.teamId >= 0 && (
        <Section group={tab} title="Competição" onActivate={() => go('all')}>
          <Row label="Usar só em">
            <Select value={kit.competition ?? ''} options={[['', 'Todas as competições'], ...[...new Set([...comps, ...(kit.competition ? [kit.competition] : [])])].map((c) => [c, c] as [string, string])]} onChange={(competition) => (isRefereeId(project.teamId) ? setProject((p) => ({ ...p, kits: p.kits.map((k) => ({ ...k, competition: competition || undefined })) })) : up((k) => ({ ...k, competition: competition || undefined })))} />
          </Row>
          <div className="muted small">{isRefereeId(project.teamId) ? 'O jogo escolhe o conjunto de árbitro pela competição e usa um dos 5 kits: a escolha vale para os 5 kits do conjunto. Vários conjuntos na mesma competição são sorteados.' : 'Num kit de competição o jogo só o usa nos jogos dessa competição (ex.: UCL). A lista vem dos badges de manga do Sider.'}</div>
        </Section>
      )}
      <Section group={tab} title="Ponto de partida" onActivate={() => go('all')}>
        <Row label="Origem">
          <Select value={kit.base.kind} options={[['template', 'Criado aqui (camadas)'], ['image', 'Imagem / kit do jogo']]} onChange={(kind) => up((k) => ({ ...k, base: { ...k.base, kind } }))} />
        </Row>
        <div className="btn-row">
          <button className="btn small" onClick={async () => {
            const img = await window.kc.readKitTexture(project.teamId, kit.slot, 'kit', 0)
            if (!img) return notify('err', 'Esta equipa não tem este kit no jogo')
            const a: Asset = { id: uid(), name: 'kit do jogo ' + kit.slot, dataUrl: await canvasToDataUrl(rgbaToCanvas(img)) }
            addAsset(a)
            up((k) => ({ ...k, base: { ...k.base, kind: 'image', imageAssetId: a.id, recolor: [] } }))
          }}>Kit atual do jogo</button>
          <button className="btn small" onClick={async () => {
            const f = await window.kc.pickFiles([{ name: 'Kits', extensions: ['png', 'dds', 'ftex', 'jpg', 'webp'] }])
            if (!f[0]) return
            try {
              const a = await assetFromFile(f[0], Infinity)
              addAsset(a)
              up((k) => ({ ...k, base: { ...k.base, kind: 'image', imageAssetId: a.id, recolor: [] } }))
            } catch (e) { notify('err', String(e)) }
          }}>Importar…</button>
        </div>
        <div className="btn-row">
          {project.kits.length > 1 && (
            <Pop label="Copiar de…" icon="copy" title="Copia o design de outro equipamento da equipa">
              {(close) => (
                <MenuList close={close} items={[
                  { caption: 'Design de' },
                  ...project.kits.filter((k) => k.slot !== kit.slot).map((k): MenuItem => ({ label: slotLabel(project.teamId, k.slot), onClick: () => copyFrom(k.slot, false) })),
                  'sep',
                  { caption: 'Com as cores invertidas' },
                  ...project.kits.filter((k) => k.slot !== kit.slot).map((k): MenuItem => ({ label: slotLabel(project.teamId, k.slot), icon: 'swap', onClick: () => copyFrom(k.slot, true) }))
                ]} />
              )}
            </Pop>
          )}
          <button className="btn small ghost" onClick={() => up((k) => ({ ...defaultDesign(k.slot), logos: k.logos }))}>Começar do zero</button>
        </div>
      </Section>
      <Section group={tab} title="Templates" open={false}>
        <div className="btn-row">
          <button className="btn small" title="Guarda este equipamento (camadas, cores, gola, punhos, marca) como template, sem o emblema nem os patrocinadores" onClick={async () => {
            const name = await askPrompt('Nome do template', `${project.teamName} ${slotLabel(project.teamId, kit.slot)}`)
            if (!name) return
            // without the crest and the sponsors; the brand stays
            const L = kit.logos
            const off = (lp: LogoPlacement): LogoPlacement => ({ ...lp, assetId: undefined, enabled: false })
            const logos: Logos = { ...L, crest: off(L.crest), shortsCrest: off(L.shortsCrest), sponsor: off(L.sponsor), backSponsor: off(L.backSponsor), sponsors: [], backSponsors: [], sleeveBadges: (L.sleeveBadges ?? []).filter((b) => b.brand), shortsSponsor: L.shortsSponsor ? off(L.shortsSponsor) : undefined, shortsSponsors: [] }
            const t = { ...kit, logos, armband: kit.armband ? { ...kit.armband, crest: false } : kit.armband }
            const used = kitAssetIds(t)
            const id = uid() + Date.now().toString(36)
            await window.kc.saveUserTemplate(id, JSON.stringify({ id, name, date: new Date().toISOString(), kit: t, assets: Object.fromEntries([...used].filter((a) => assets[a]).map((a) => [a, assets[a]])) }))
            notify('ok', 'Template guardado: ' + name)
          }}>Guardar como template…</button>
          <button className="btn small" onClick={loadUserTpls}>Carregar template ▸</button>
        </div>
        {kit.base.kind === 'template' && (
          <>
          <div className="muted small">Aplica um conjunto pronto (design da camisola, mangas, calções e meias) com as cores atuais. Depois afinas tudo nas outras abas.</div>
          <ThumbButton label={TEMPLATES.find((t) => t.id === kit.templateId)?.name ?? 'Escolher template'} onClick={() => setFly({ kind: 'template' })}
            load={() => templatePreview(kit, kit.templateId ?? 'classic', assets)} deps={[kit.templateId, kit.colors.shirt, kit.colors.shirt2, kit.colors.shirt3]} />
          </>
        )}
      </Section>
      <Section group={tab} title="Gerar" open={false}>
        {kit.base.kind === 'template' && (
          <>
            <div className="sub-title">Gerador de padrões</div>
          <PatternGenPanel kit={kit} assets={assets} onApply={(tpl, c1, c2, c3) => up((k) => applyTpl(k, tpl, c1, c2, c3))} />
          </>
        )}
        <div className="sub-title">Variantes de cor</div>
        <VariantsPanel project={project} kit={kit} assets={assets} atlases={atlases} onCreate={(kits) => {
          setProject((pr) => ({ ...pr, kits: [...pr.kits, ...kits].sort((a, b) => slotOrder(a.slot, b.slot)) }))
          setActiveSlot(kits[0].slot)
          notify('ok', `${kits.length} variante(s) criada(s)`)
        }} />
      </Section>
      <Section group={tab} title="Copiar para todos os kits" open={false}>
        <div className="muted small">Copia deste kit ({slotLabel(project.teamId, kit.slot)}) para os outros equipamentos da equipa. Os logos que um kit já tem ficam como estão; só se acrescenta o que falta.</div>
        <label className="check"><input type="checkbox" checked={copyColors} onChange={(e) => setCopyColors(e.target.checked)} /> Copiar também as cores</label>
        <div className="btn-row">
          <button className="btn small" onClick={async () => {
            const others = project.kits.filter((k) => k.slot !== kit.slot).map((k) => slotLabel(project.teamId, k.slot)).join(', ')
            if (!(await askConfirm(`Copiar os emblemas, marcas e patrocínios deste kit para ${others}?` + (copyColors ? ' (com as cores)' : ' (sem as cores)'), { ok: 'Copiar' }))) return
            setProject((p) => ({ ...p, kits: p.kits.map((k) => (k.slot === kit.slot ? k : { ...k, logos: mergeLogos(k.logos, kit.logos, copyColors) })) }))
          }}>Logos e patrocínios → todos</button>
          <button className="btn small" onClick={async () => {
            const others = project.kits.filter((k) => k.slot !== kit.slot).map((k) => slotLabel(project.teamId, k.slot)).join(', ')
            if (!(await askConfirm(`Copiar os números, nomes, fontes e posições deste kit para ${others}?` + (copyColors ? ' (com as cores)' : ' (sem as cores)'), { ok: 'Copiar' }))) return
            const keys = ['Name', 'NameShape', 'NameY', 'NameSize', 'NameStretch', 'BackNumberY', 'BackNumberSize', 'BackNumberSpacing', 'BackNumberType', 'ChestNumberX', 'ChestNumberY', 'ChestNumberSize', 'ShortsNumberSide', 'ShortsNumberX', 'ShortsNumberY', 'ShortsNumberSize']
            setProject((p) => ({ ...p, kits: p.kits.map((k) => (k.slot === kit.slot ? k : { ...k, numbers: copyNumbers(k.numbers, kit.numbers, copyColors), config: { ...k.config, ...Object.fromEntries(keys.filter((x) => kit.config[x] !== undefined).map((x) => [x, kit.config[x]])) } })) }))
          }}>Números, nomes e fontes → todos</button>
        </div>
      </Section>
      <Section group={tab} title="Partilhar (.kitlab)" open={false}>
        <div className="btn-row">
          <button className="btn small" title="Grava este equipamento com tudo o que usa (camadas, cores, números, patrocinadores, emblema, marca e imagens) num único ficheiro .kitlab" onClick={exportKitlabNow}>Exportar .kitlab…</button>
          <button className="btn small" title="Abre um ficheiro .kitlab e põe o kit num equipamento desta equipa" onClick={async () => {
            try {
              const [p] = await window.kc.pickFiles([{ name: 'PES KitLab', extensions: ['kitlab'] }])
              if (p) setKitlabFile(await parseKitlab(p))
            } catch (e) { notify('err', String((e as Error).message ?? e)) }
          }}>Importar .kitlab…</button>
        </div>
      </Section>
      <Section group={tab} title="Imagem de referência" open={false}>
        <ReferencePanel />
      </Section>
    </>
  )
})
