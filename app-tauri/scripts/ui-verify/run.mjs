// Runs UI scenarios in the built app (src-tauri/target/release) through KC_SCRIPT and prints one log per scenario.
//   node scripts/ui-verify/run.mjs [scenario ...]  [--out <dir>] [--compare <dir>] [--exe <path>]
// Build first (npm run dist:same; `cargo test` rebuilds the exe without the UI, so use `npm run test:rust` for the Rust tests).
// KC_MONITOR (e.g. 2) is passed on. --compare diffs the logs with those of an earlier run (run once with the build from before
// a refactor, then again after, to see that nothing changed). --exe runs another build (e.g. an older one from a worktree).
// Every scenario runs on a fresh copy of KitCreatorData inside <out>/data, so nothing it saves touches the real data; "save as"
// dialogs write into <out>/saved (KC_SAVE_DIR) and "open file" picks KC_PICK_FILE (the file the scenario exported first).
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
const exe = path.resolve(opt('--exe') ?? path.join(root, 'src-tauri/target/release/pes-kit-creator.exe'))
const names = args.length ? args : Object.keys(scenarios)
fs.mkdirSync(out, { recursive: true })

// a build made by `cargo test` / `cargo build` (not by tauri build) points at the dev server: no UI inside
if (!/assets\/index-[A-Za-z0-9_-]+\.js/.test(fs.readFileSync(exe, 'latin1'))) {
  console.error(`${exe} has no UI inside (built by cargo, not by tauri). Run: npm run dist:same`)
  process.exit(2)
}

/** Stops what a killed run leaves behind: the app and its WebView2 processes (they lock the data folder and the next start panics with 0x800700AA). */
function cleanup() {
  const ps = `for ($i = 0; $i -lt 30; $i++) {
    Get-Process -Name 'pes-kit-creator' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    $w = @(Get-CimInstance Win32_Process -Filter "Name='msedgewebview2.exe'" | Where-Object { $_.CommandLine -match 'pt\\.kitcreator\\.pes' })
    if (-not $w.Count) { if ($i -ge 3) { break } } else { $w | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue } }
    Start-Sleep -Seconds 1
  }`
  spawnSync('powershell', ['-NoProfile', '-Command', ps], { stdio: 'ignore' })
}
process.on('SIGINT', () => { cleanup(); process.exit(130) })
process.on('SIGTERM', () => { cleanup(); process.exit(143) })

let bad = 0
for (const n of names) {
  if (!scenarios[n]) throw new Error('unknown scenario ' + n + ' (have: ' + Object.keys(scenarios).join(', ') + ')')
  cleanup()
  const file = path.join(out, n + '.json')
  const data = path.join(out, 'data'), saved = path.join(out, 'saved')
  fs.rmSync(data, { recursive: true, force: true }); fs.rmSync(saved, { recursive: true, force: true })
  fs.cpSync(path.join(root, 'KitCreatorData'), data, { recursive: true }); fs.mkdirSync(saved, { recursive: true })
  fs.rmSync(file + '.log', { force: true })
  fs.writeFileSync(file, JSON.stringify(scenarios[n]()))
  const env = { ...process.env, KC_SCRIPT: file, KC_DATA: data, KC_SAVE_DIR: saved, KC_PICK_FILE: path.join(saved, 'SL Benfica-p1.kitlab') }
  spawnSync(exe, [], { cwd: path.dirname(exe), timeout: 900000, stdio: 'ignore', env })
  cleanup()
  const log = fs.existsSync(file + '.log') ? fs.readFileSync(file + '.log', 'utf8') : 'NO LOG'
  console.log(`== ${n}\n${log.split('|').join('\n')}`)
  const files = fs.readdirSync(saved).map((f) => { const b = fs.readFileSync(path.join(saved, f)); return `${f} (${b.length} bytes, ${b.subarray(0, 4).toString('latin1').replace(/[^ -~]/g, '.')})` })
  if (files.length) console.log('-- saved: ' + files.join('; '))
  if (/ERR |TIMEOUT|NO LOG|errors \["/.test(log)) { bad++; console.log(`!! ${n}: errors or timeout`) }
  if (cmp) {
    const old = path.join(path.resolve(cmp), n + '.json.log')
    const same = fs.existsSync(old) && fs.readFileSync(old, 'utf8') === log
    console.log(same ? `-- ${n}: same as ${cmp}` : `-- ${n}: DIFFERENT from ${cmp}`)
    if (!same) bad++
  }
}
process.exit(bad ? 1 : 0)
