/** Whose a corner flag is (one club or one competition), and opening it in the editor. */
import type { CfFlag, CompCatalog } from '@shared/ipc'
import type { TeamInfo } from '@shared/types'
import { useApp } from '../../state'
import { migrateKit, uid, type Asset, type KitDesign } from '../../model/design'
import { baseFromAtlas, blankFlagKit, defaultLook, emblemAsset, image, shapeOf, sourceAtlas, type FlagMeta } from '../../flag'
import { MIRRORED } from '../../flagMirrored'
import { OTHER, ownerOf, type Owner } from '../ab/abOwner'

export type Comp = CompCatalog['comps'][number]
export interface Catalog { comps: Comp[]; teams: TeamInfo[]; colors: CompCatalog['teamColors'] }
export async function loadCatalog(): Promise<Catalog> {
  const [c, teams] = await Promise.all([window.kc.compList(), window.kc.listTeams()])
  return { comps: c.comps, teams, colors: c.teamColors }
}

/** The competitions of the game a list of Sider tournament ids stands for (the flags' rules use those). */
export const compsOf = (ids: number[], comps: Comp[]): Comp[] => comps.filter((c) => c.siderIds.some((i) => ids.includes(i)))

export interface FlagOwner { key: string; owner: Owner; club: boolean }

/** The pack's country folders, and the clubs of its "Other UEFA" one. */
const COUNTRY: Record<string, string> = {
  Argentina: 'Argentina', Belgium: 'Bélgica', Brazil: 'Brasil', Chile: 'Chile', China: 'China', Colombia: 'Colômbia', Denmark: 'Dinamarca', Ecuador: 'Equador', England: 'Inglaterra',
  France: 'França', Germany: 'Alemanha', Greece: 'Grécia', Italy: 'Itália', Japan: 'Japão', Mexico: 'México', Netherlands: 'Países Baixos', Paraguay: 'Paraguai', Portugal: 'Portugal',
  Russia: 'Rússia', 'Saudi Arabia': 'Arábia Saudita', Scotland: 'Escócia', Spain: 'Espanha', Turkey: 'Turquia', Uruguay: 'Uruguai', USA: 'EUA',
  'AEK Athens': 'Grécia', Olympiacos: 'Grécia', PAOK: 'Grécia', Panatinaikos: 'Grécia', 'Dinamo Zagreb': 'Croácia', 'Dynamo Kyiv': 'Ucrânia', 'Legia Warsaw': 'Polónia', Ludogorets: 'Bulgária', Malmo: 'Suécia', 'Qarabağ': 'Azerbaijão', 'Red Bull Salzburg': 'Áustria',
  'Shakhtar Donetsk': 'Ucrânia', 'Slavia Praha': 'República Checa', 'Sparta Praha': 'República Checa', 'Young-Boys': 'Suíça', Zurich: 'Suíça'
}
const CLUBS = 'Competições internacionais (clubes)', NATIONS = 'Competições internacionais (seleções)'
/** competition folders whose rules name no competition of this game */
const COMPETITION: Record<string, string> = {
  'AFC Asian Cup_': NATIONS, 'Africa Cup of Nations_': NATIONS, 'Copa America_': NATIONS, 'FIFA World Cup Final': NATIONS, 'FIFA World Cup_': NATIONS, 'UEFA Euro_': NATIONS,
  'FIFA Club World Cup_': CLUBS, 'International Champions Cup': CLUBS, 'UEFA Champions League Final_Paris': CLUBS,
  'Copa Japonesa': 'Japão', 'Supercopa Japonesa': 'Japão', 'Copa MX': 'México', 'Liga MX': 'México', 'Croky Cup': 'Bélgica', CSL: 'China', 'Supercopa China': 'China',
  EFL: 'Inglaterra', LaLiga: 'Espanha', 'Serie A': 'Itália', 'Turkish Super Cup': 'Turquia'
}
const plain = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

/** A club's flag stays with the club whatever competitions it names; a pack folder shared by several clubs is its own. */
export function flagOwner(f: CfFlag, { comps, teams }: Catalog): FlagOwner {
  const [kind, land, name] = (f.source === 'pack' ? f.id : f.from).split('\\')
  const one = f.teams.length === 1 ? teams.find((t) => t.id === f.teams[0]) : undefined
  if (kind === 'Teams' && land !== 'NT' && name) {
    const country = COUNTRY[land === 'Other UEFA' ? name : land] ?? land
    const here = (t: TeamInfo): boolean => t.country === country || t.country === 'Outras equipas'
    // the pack's id can be an older one: then the only club of that country with the folder's name
    const named = teams.filter((t) => here(t) && (plain(t.name).includes(plain(name)) || plain(name).includes(plain(t.name))))
    const club = one && here(one) ? one : named.length === 1 ? named[0] : undefined
    return { key: club ? 't' + club.id : 'dir:' + land + '\\' + name, owner: { group: country, title: club?.name ?? name, order: 0, team: club?.id }, club: true }
  }
  const mine = compsOf(f.comps, comps).sort((a, b) => a.order - b.order || a.id - b.id)
  const conds = one ? [{ compeid: -1, hometeamid: one.id, pattern: '' }]
    : f.teams.length ? f.teams.map((hometeamid) => ({ compeid: -1, hometeamid, pattern: '' }))
    : mine.map((c) => ({ compeid: c.id, hometeamid: -1, pattern: '' }))
  const owner = ownerOf({ name: f.label, conds }, comps, teams)
  const key = one ? 't' + one.id : !f.teams.length && mine.length ? 'c' + mine[0].id : f.source + ':' + f.id
  if (owner.group === OTHER && kind === 'Competitions' && COMPETITION[land]) return { key, owner: { ...owner, group: COMPETITION[land], title: f.label }, club: false }
  return { key, owner: owner.group === OTHER && !one && !mine.length ? { ...owner, title: f.label } : owner, club: !!one }
}

/** A folder name nobody has yet. */
export function freeName(title: string, flags: CfFlag[]): string {
  const base = title.replace(/[<>:"/\\|?*#,]/g, '_').trim().replace(/\.+$/, '') || 'Bandeira'
  const taken = new Set(flags.filter((f) => f.source === 'own').map((f) => f.id.toLowerCase()))
  let name = base
  for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${base} ${n}`
  return name
}

/** The flag being edited, so the editor's tabs can tell which one of its owner's is open. */
export const openKey = (m: FlagMeta): string => (m.saved ? 'own:' + m.name : 'pack:' + m.from.id)

// every flag goes to the common model and the old one; the module shows them in any stadium
const TARGETS = ['common', 'old']

export async function openOwn(name: string): Promise<void> {
  const d = await window.kc.cfLoad(name) as (FlagMeta & { kit: KitDesign; assets: Record<string, Asset> }) | null
  if (!d) throw new Error('bandeira não encontrada')
  const { kit, assets, ...meta } = d
  useApp.getState().openFlag({ ...meta, targets: TARGETS, saved: true }, migrateKit({ ...kit, flag: kit.flag ?? defaultLook() }), assets)
  // one saved by an earlier version still has to be written again for the game
  if (!kit.flag?.stitch.scale || meta.targets.join() !== TARGETS.join()) useApp.getState().setFlag({})
}

type Design = { kit: KitDesign; assets: Record<string, Asset>; mirror: boolean; pole: string; cap: string; from: FlagMeta['from'] }

/** What a flag looks like, to open or to copy: ours as it was saved; a pack's is its picture under a plain design. */
export async function designOf(f: CfFlag): Promise<Design> {
  if (f.source === 'own') {
    const d = await window.kc.cfLoad(f.id) as Design | null
    if (!d) throw new Error('bandeira não encontrada')
    return { kit: migrateKit({ ...d.kit, flag: d.kit.flag ?? defaultLook() }), assets: d.assets, mirror: d.mirror, pole: d.pole, cap: d.cap, from: d.from }
  }
  const from = { source: 'pack', id: f.id }
  const target = f.targets.includes('common') ? 'common' : f.targets[0]
  const atlas = await sourceAtlas(from, target), cloth = await window.kc.cfCloth(target, '')
  // a folder with no common texture brings its own, longer, model
  const shape = shapeOf(atlas, cloth, target !== 'common')
  // a picture stored back to front is turned to read in the editor and turned back when saved
  const mirror = shape === 'rect' && MIRRORED.has(f.id)
  const asset: Asset = { id: uid(), name: f.label, dataUrl: baseFromAtlas(atlas, cloth, mirror), w: 2048, h: 2048 }
  return { kit: { ...blankFlagKit(), flag: { ...defaultLook(), shape, folds: 0 }, base: { kind: 'image', imageAssetId: asset.id, recolor: [] } }, assets: { [asset.id]: asset }, mirror, pole: '', cap: '', from }
}

/** A copy of a pack flag, to change: saved as ours, for the same club or competition. */
export async function openPack(f: CfFlag, flags: CfFlag[], title: string, team?: number): Promise<void> {
  const { kit, assets, mirror, pole, cap, from } = await designOf(f)
  const rules = { teams: team != null ? [team] : f.teams.slice(0, 1), comps: f.comps, always: f.id === 'Default' }
  const meta: FlagMeta = { name: freeName(title, flags), title, rules, targets: TARGETS, mirror, pole, cap, from }
  useApp.getState().openFlag(meta, kit, assets)
}

/** The most used colour of an emblem, white aside (a white flag would hide it). */
function mainColor(im: HTMLImageElement): string {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.drawImage(im, 0, 0, 64, 64)
  const p = g.getImageData(0, 0, 64, 64).data, count = new Map<number, number>()
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 250 || Math.min(p[i], p[i + 1], p[i + 2]) > 220) continue
    const k = ((p[i] >> 5) << 6) | ((p[i + 1] >> 5) << 3) | (p[i + 2] >> 5)
    count.set(k, (count.get(k) ?? 0) + 1)
  }
  const k = [...count].sort((a, b) => b[1] - a[1])[0]?.[0]
  if (k === undefined) return '#d65f1a'
  return '#' + [k >> 6, (k >> 3) & 7, k & 7].map((v) => Math.round((v * 255) / 7).toString(16).padStart(2, '0')).join('')
}

/** A new flag: a club's in its colour, a competition's in white, both with their emblem on. */
export async function openNew(who: { team?: number; comp?: number }, flags: CfFlag[], cat: Catalog): Promise<void> {
  const team = cat.teams.find((t) => t.id === who.team), comp = cat.comps.find((c) => c.id === who.comp)
  const title = team?.name ?? comp?.name ?? 'Bandeira'
  const crest = await emblemAsset(team ? { team: team.id } : { comp: comp?.id }, title)
  // a club the game has no colours for takes the main one of its emblem
  const color = team ? cat.colors[team.id]?.[0] ?? (crest ? mainColor(await image(crest.dataUrl)) : '#d65f1a') : '#ffffff'
  const kit = blankFlagKit(color), look = defaultLook()
  const rules = { teams: team ? [team.id] : [], comps: comp?.siderIds ?? [], always: false }
  useApp.getState().openFlag(
    { name: freeName(title, flags), title, rules, targets: TARGETS, mirror: false, pole: '', cap: '', from: { source: 'pack', id: '' } },
    { ...kit, flag: { ...look, crest: { ...look.crest, on: !!crest, assetId: crest?.id } } }, crest ? { [crest.id]: crest } : {})
}
