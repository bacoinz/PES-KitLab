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
import { createHash } from 'crypto'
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

/** Stops what a killed run leaves behind: the test exe (matched by its own path, so a copy the user is working in is never touched) and its whole process tree, WebView2 included. */
function cleanup() {
  const ps = `for ($i = 0; $i -lt 30; $i++) {
    $p = @(Get-Process -Name 'pes-kit-creator' -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq '${exe.replace(/'/g, "''")}' })
    if (-not $p.Count) { if ($i -ge 3) { break } } else { $p | ForEach-Object { taskkill /F /T /PID $_.Id | Out-Null } }
    Start-Sleep -Seconds 1
  }`
  spawnSync('powershell', ['-NoProfile', '-Command', ps], { stdio: 'ignore' })
}
process.on('SIGINT', () => { cleanup(); process.exit(130) })
process.on('SIGTERM', () => { cleanup(); process.exit(143) })

let bad = 0
const sha = (f) => createHash('sha1').update(fs.readFileSync(f)).digest('hex')
const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : [])

/** Scenarios that write into the real game folder: back up what they may touch first, and put it back if anything differs afterwards. */
function gameGuard(out) {
  const gameRoot = JSON.parse(fs.readFileSync(path.join(root, 'KitCreatorData', 'settings.json'), 'utf8')).gameRoot
  const sider = path.join(gameRoot, 'SiderAddons')
  const files = [path.join(sider, 'content', 'kits', 'map.txt'), path.join(sider, 'content', 'kits', 'map_comp.txt'), path.join(sider, 'content', 'referee', 'map_competitions.txt'), path.join(sider, 'sider.ini'), path.join(sider, 'modules', 'KitCreator_CornerFlag.lua'), ...['stadiums/map_competitions.txt', 'stadiums/map_teams.txt', 'scoreboards/map_competitions.txt', 'omb/map_competitions.txt', 'SleeveBadge/map.txt'].map((m) => path.join(sider, 'content', m))]
  const dirs = [path.join(sider, 'content', 'kits', 'KitCreator'), path.join(sider, 'livecpk', 'KitCreator'), path.join(sider, 'content', 'KitCreator_CornerFlag')]
  const bak = path.join(out, 'game-backup'); fs.rmSync(bak, { recursive: true, force: true }); fs.mkdirSync(bak, { recursive: true })
  const rel = (f) => path.relative(sider, f)
  const refDirs = () => { const r = path.join(sider, 'content', 'referee'); return fs.existsSync(r) ? fs.readdirSync(r).filter((x) => x.startsWith('KitCreator_')).map((x) => path.join(r, x)) : [] }
  const snap = () => { const m = new Map(); for (const f of files) if (fs.existsSync(f)) m.set(rel(f), sha(f)); for (const d of [...dirs, ...refDirs()]) for (const f of walk(d)) m.set(rel(f), sha(f)); return m }
  const before = snap()
  for (const [r] of before) { const dst = path.join(bak, r); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(path.join(sider, r), dst) }
  return () => {
    const after = snap(); const diffs = []
    for (const [r, h] of after) if (before.get(r) !== h) diffs.push((before.has(r) ? 'changed ' : 'new ') + r)
    for (const [r] of before) if (!after.has(r)) diffs.push('missing ' + r)
    if (!diffs.length) { console.log('-- game files: identical to before (' + before.size + ' checked)'); return true }
    console.log('!! game files differ after the run, putting them back: ' + diffs.join('; '))
    for (const r of after.keys()) if (!before.has(r)) fs.rmSync(path.join(sider, r), { force: true })
    for (const [r] of before) if (!after.has(r) || after.get(r) !== before.get(r)) { fs.mkdirSync(path.dirname(path.join(sider, r)), { recursive: true }); fs.copyFileSync(path.join(bak, r), path.join(sider, r)) }
    const again = snap(); const left = [...before].filter(([r, h]) => again.get(r) !== h).length + [...again.keys()].filter((r) => !before.has(r)).length
    console.log(left ? '!! ' + left + ' file(s) still differ' : '-- game files restored from the backup'); return false
  }
}
for (const n of names) {
  if (!scenarios[n]) throw new Error('unknown scenario ' + n + ' (have: ' + Object.keys(scenarios).join(', ') + ')')
  cleanup()
  const file = path.join(out, n + '.json')
  const data = path.join(out, 'data'), saved = path.join(out, 'saved')
  fs.rmSync(data, { recursive: true, force: true }); fs.rmSync(saved, { recursive: true, force: true })
  fs.cpSync(path.join(root, 'KitCreatorData'), data, { recursive: true }); fs.mkdirSync(saved, { recursive: true })
  fs.rmSync(file + '.log', { force: true })
  fs.mkdirSync(path.join(out, 'shots'), { recursive: true })
  const check = n === 'export' || n === 'referee' || n === 'competitions' || n === 'adboard' || n === 'cornerflag' ? gameGuard(out) : null
  fs.writeFileSync(file, JSON.stringify(scenarios[n]({ out, saved, root })))
  const env = { ...process.env, KC_SCRIPT: file, KC_DATA: data, KC_SAVE_DIR: saved, KC_PICK_FILE: path.join(saved, 'SL Benfica p1.kitlab'), KC_PICK_FOLDER: path.join(saved, 'kitserver'), ...(n === 'referee' ? { KC_PICK_FOLDER: path.join(root, '..', 'RefKitServer Vol-10', 'content', 'referee_kit-server', 'EPL') } : {}), ...(n === 'adboard' ? { KC_PICK_FILE: path.join(saved, 'kitserver', 'clip.mp4') } : {}), ...(n === 'analyzer' ? { KC_PICK_FILE: path.join(root, 'public', 'kit-template.png') } : {}) }
  spawnSync(exe, [], { cwd: path.dirname(exe), timeout: 900000, stdio: 'ignore', env })
  cleanup()
  if (check && !check()) bad++
  // the scoreboard editor scenario makes its own copy of a pack in the game: take it away
  if (n === 'sbnew') fs.rmSync(path.join(JSON.parse(fs.readFileSync(path.join(root, 'KitCreatorData', 'settings.json'), 'utf8')).gameRoot, 'SiderAddons', 'content', 'scoreboards', 'KitCreator_uitest_sbnew'), { recursive: true, force: true })
  const log = fs.existsSync(file + '.log') ? fs.readFileSync(file + '.log', 'utf8') : 'NO LOG'
  console.log(`== ${n}\n${log.split('|').join('\n')}`)
  const files = walk(saved).map((p) => { const b = fs.readFileSync(p); return `${path.relative(saved, p)} (${b.length} bytes, ${b.subarray(0, 4).toString('latin1').replace(/[^ -~]/g, '.')})` })
  if (files.length) console.log('-- saved: ' + files.join('; '))
  const shots = fs.readdirSync(path.join(out, 'shots')).filter((f) => /.png$/.test(f)); if (n === 'socksVisual' && shots.length) console.log('-- shots: ' + shots.map((f) => f + ' ' + sha(path.join(out, 'shots', f)).slice(0, 8)).join('; '))
  if (/ERR |TIMEOUT|NO LOG|missing: |errors \["/.test(log)) { bad++; console.log(`!! ${n}: errors or timeout`) }
  if (cmp) {
    const old = path.join(path.resolve(cmp), n + '.json.log')
    const same = fs.existsSync(old) && fs.readFileSync(old, 'utf8') === log
    console.log(same ? `-- ${n}: same as ${cmp}` : `-- ${n}: DIFFERENT from ${cmp}`)
    if (!same) bad++
  }
}
process.exit(bad ? 1 : 0)
