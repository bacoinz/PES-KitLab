// Runs UI scenarios in the built app (src-tauri/target/release) through KC_SCRIPT and prints one log per scenario.
//   node scripts/ui-verify/run.mjs [tabs rows layers flyouts]  [--out <dir>] [--compare <dir>]
// Build first (npm run dist:same). KC_MONITOR (e.g. 2) is passed on. --compare diffs the logs with those of an earlier run
// (run once with the build from before a refactor, then again after, to see that nothing changed).
// The scenarios change the open project in memory only (nothing is saved).
import { spawnSync } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'
import { scenarios } from './scenarios.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const args = process.argv.slice(2)
const opt = (n) => { const i = args.indexOf(n); return i < 0 ? undefined : args.splice(i, 2)[1] }
const out = path.resolve(opt('--out') ?? path.join(os.tmpdir(), 'kc-ui-verify'))
const cmp = opt('--compare')
const names = args.length ? args : Object.keys(scenarios)
fs.mkdirSync(out, { recursive: true })
const exe = path.join(root, 'src-tauri/target/release/pes-kit-creator.exe')
let bad = 0
for (const n of names) {
  if (!scenarios[n]) throw new Error('unknown scenario ' + n + ' (have: ' + Object.keys(scenarios).join(', ') + ')')
  const file = path.join(out, n + '.json')
  fs.rmSync(file + '.log', { force: true })
  fs.writeFileSync(file, JSON.stringify(scenarios[n]()))
  spawnSync(exe, [], { cwd: path.dirname(exe), timeout: 600000, stdio: 'ignore', env: { ...process.env, KC_SCRIPT: file, KC_DATA: path.join(root, 'KitCreatorData') } })
  const log = fs.existsSync(file + '.log') ? fs.readFileSync(file + '.log', 'utf8') : 'NO LOG'
  console.log(`== ${n}\n${log.split('|').join('\n')}`)
  if (/ERR |TIMEOUT|NO LOG|errors \["/.test(log)) { bad++; console.log(`!! ${n}: errors or timeout`) }
  if (cmp) {
    const old = path.join(path.resolve(cmp), n + '.json.log')
    const same = fs.existsSync(old) && fs.readFileSync(old, 'utf8') === log
    console.log(same ? `-- ${n}: same as ${cmp}` : `-- ${n}: DIFFERENT from ${cmp}`)
    if (!same) bad++
  }
}
process.exit(bad ? 1 : 0)
