/** The flags as the pictures of a picker: grouped by country, each under its club or competition. */
import type { CfFlag } from '@shared/ipc'
import { byOwner, OTHER } from '../ab/abOwner'
import type { Item } from '../comp/shared'
import { Thumb } from './CfTab'
import { flagOwner, type Catalog } from './flags'

export const flagKey = (f: CfFlag): string => f.source + ':' + f.id

export function flagItems(flags: CfFlag[], cat: Catalog): Item[] {
  // a pack flag we already have our own copy of is not listed again
  const copied = new Set(flags.filter((f) => f.source === 'own').map((f) => f.from))
  return flags.filter((f) => f.source === 'own' || !copied.has(f.id)).map((f) => ({ f, owner: flagOwner(f, cat).owner }))
    .sort((a, b) => byOwner(a.owner, b.owner))
    .map(({ f, owner }) => ({ key: flagKey(f), label: owner.title, sub: f.label, group: owner.group || OTHER, node: <div className="cf-box"><Thumb flag={f} /></div> }))
}
