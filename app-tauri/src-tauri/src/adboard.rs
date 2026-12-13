//! Adboards (LED boards round the pitch). A *pattern* is a folder `common/bg/model/bg/bill/<name>` with four XML files
//! (day/night, dry/rain) and the video `movie/*.usm`; `config/config.xml` picks a pattern by competition / home team.
//! Patterns of a pack also bring the board models (`Asset/…/bill/<name>`) and the ball collision. Ours are called
//! `kc_*` and live in `livecpk\KitCreator`, with a copy of the config that has our rules in it.

use crate::game::cpk::Cpk;
use crate::game::index::read_sider_roots;
use crate::game::usm;
use crate::store::{b64, safe_name, Store};
use anyhow::{anyhow, bail, Context, Result};
use once_cell::sync::Lazy;
use regex::Regex;
use serde::Serialize;
use serde_json::Value;
use std::collections::BTreeMap;
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::Command;

const BILL: &str = "common/bg/model/bg/bill";
const MODELS: &str = "Asset/model/bg/common/bill";
const HIT: &str = "common/render/model/bg/hit/bill";
pub const PREFIX: &str = "kc_";
const BEGIN: &str = "// KitCreator begin";
const END: &str = "// KitCreator end";

static COND: Lazy<Regex> = Lazy::new(|| Regex::new(r"<condition\s[^>]*?/>").unwrap());
static ATTR: Lazy<Regex> = Lazy::new(|| Regex::new(r#"(\w+)="([^"]*)""#).unwrap());
static MOVIE: Lazy<Regex> = Lazy::new(|| Regex::new(r#"<movie\s+path="([^"]*)""#).unwrap());

#[derive(Serialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct AbCond { pub compeid: i64, pub hometeamid: i64, pub pattern: String }

#[derive(Serialize)]
pub struct AbPattern { pub name: String, /// "pack" | "game" | "own"
    pub source: &'static str, pub conds: Vec<AbCond>, /// own patterns: the saved design (None for the rest)
    pub label: Option<String> }

#[derive(Serialize)]
pub struct AbList { pub patterns: Vec<AbPattern>, pub ffmpeg: Option<String> }

#[derive(Serialize)]
pub struct AbPreview { /// data URL: one frame per second, stacked
    pub url: String, pub count: u32, pub width: u32, pub height: u32 }

/// Conditions in file order; `//` and `###` lines are comments.
pub fn parse_config(xml: &str) -> Vec<AbCond> {
    let mut out = vec![];
    for line in xml.lines() {
        let l = line.trim_start();
        if l.starts_with("//") || l.starts_with("###") { continue; }
        for m in COND.find_iter(l) {
            let a: BTreeMap<&str, &str> = ATTR.captures_iter(m.as_str()).map(|c| (c.get(1).unwrap().as_str(), c.get(2).unwrap().as_str())).collect();
            let n = |k: &str| a.get(k).and_then(|v| v.parse().ok()).unwrap_or(-1);
            if let Some(p) = a.get("pattern") { out.push(AbCond { compeid: n("compeid"), hometeamid: n("hometeamid"), pattern: p.to_string() }); }
        }
    }
    out
}

/// The base config with our rules both first and last, so they win whichever way the game reads the list.
pub fn merge_config(base: &str, rules: &[AbCond]) -> Result<String> {
    let block: String = std::iter::once(BEGIN.to_string())
        .chain(rules.iter().map(|r| {
            let excl = if r.hometeamid >= 0 { 0 } else { -1 };
            format!(r#"  <condition stid="-1" compeid="{}" hometeamid="{}" teamexclusion="{excl}" language="-1" region="-1" title="-1" pattern="{}" />"#, r.compeid, r.hometeamid, r.pattern)
        }))
        .chain([END.to_string()])
        .collect::<Vec<_>>().join("\r\n");
    let open = base.find("<bill>").ok_or_else(|| anyhow!("config.xml sem <bill>"))? + "<bill>".len();
    let close = base.rfind("</bill>").ok_or_else(|| anyhow!("config.xml sem </bill>"))?;
    Ok(format!("{}\r\n{block}{}\r\n{block}\r\n{}", &base[..open], &base[open..close].trim_end(), &base[close..]))
}

/// The `ffmpeg` of the settings, else the one on the PATH.
pub fn find_ffmpeg(setting: Option<&str>) -> Option<String> {
    let works = |p: &str| command(p).arg("-version").output().map(|o| o.status.success()).unwrap_or(false);
    setting.into_iter().chain(["ffmpeg"]).find(|p| !p.is_empty() && works(p)).map(str::to_string)
}

fn command(exe: &str) -> Command {
    #[allow(unused_mut)]
    let mut c = Command::new(exe);
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; c.creation_flags(0x0800_0000); }
    c
}

fn run(exe: &str, args: &[String]) -> Result<()> {
    let o = command(exe).args(["-hide_banner", "-loglevel", "error", "-y"]).args(args).output().with_context(|| format!("não foi possível correr {exe}"))?;
    if !o.status.success() { bail!("ffmpeg: {}", String::from_utf8_lossy(&o.stderr).lines().rev().find(|l| !l.trim().is_empty()).unwrap_or("falhou")); }
    Ok(())
}

fn s(p: &Path) -> String { p.to_string_lossy().into_owned() }

fn head(path: &Path, max: u64) -> Result<Vec<u8>> {
    let mut v = vec![];
    fs::File::open(path)?.take(max).read_to_end(&mut v)?;
    Ok(v)
}

/// ffmpeg filter that lays the 6-panel strip of one slide into the 4×2 panels of the video frame (slots 6 and 7,
/// which the boards barely use, repeat panels 1 and 2). `speed` = panels per second, positive moves left.
fn slide_filter(i: usize, speed: f64, w: u32, h: u32) -> String {
    let (pw, ph) = (w / 4, h / 2);
    let scroll = if speed == 0.0 { String::new() } else { format!("scroll=h={:.8},", speed / 6.0 / 30.0) };
    format!(
        "[{i}:v]scale={sw}:{ph}:flags=lanczos,format=rgb24,{scroll}split=3[a{i}][b{i}][c{i}];\
[a{i}]crop={w}:{ph}:0:0[t{i}];[b{i}]crop={half}:{ph}:{w}:0[l{i}];[c{i}]crop={half}:{ph}:0:0[r{i}];\
[l{i}][r{i}]hstack[u{i}];[t{i}][u{i}]vstack,setsar=1,format=yuv420p[v{i}]",
        sw = pw * 6, half = pw * 2
    )
}

const ENCODE: [&str; 15] = ["-an", "-r", "30", "-c:v", "mpeg1video", "-g", "13", "-bf", "2", "-q:v", "2", "-pix_fmt", "yuv420p", "-f", "mpeg1video"];

impl Store {
    fn ab_dir(&self) -> PathBuf { self.data_dir.join("adboards") }

    /// (name in sider.ini order, root) without ours.
    fn ab_roots(&self) -> Vec<PathBuf> {
        let ours = self.our_livecpk().ok();
        self.sider_dir().map(|d| read_sider_roots(&d)).unwrap_or_default().into_iter().filter(|r| Some(r) != ours.as_ref()).collect()
    }

    fn ab_cpk(&self) -> Option<Cpk> { Cpk::open(&self.gi.read().unwrap().paths.root.join("Data").join("dt90_x64.cpk")).ok() }

    /// A file of a pattern: ours first, then the packs, then the game.
    fn ab_read(&self, rel: &str, cpk: Option<&Cpk>) -> Option<Vec<u8>> {
        let ours = self.our_livecpk().ok();
        ours.into_iter().chain(self.ab_roots()).find_map(|r| fs::read(r.join(rel)).ok()).or_else(|| cpk?.read(rel).ok())
    }

    /// The highest priority config that is not ours.
    fn ab_config(&self) -> Result<String> {
        let rel = format!("{BILL}/config/config.xml");
        let b = self.ab_roots().into_iter().find_map(|r| fs::read(r.join(&rel)).ok())
            .or_else(|| self.ab_cpk()?.read(&rel).ok())
            .ok_or_else(|| anyhow!("config.xml dos adboards não encontrado"))?;
        Ok(String::from_utf8_lossy(&b).into_owned())
    }

    pub fn ab_load(&self, name: &str) -> Option<Value> {
        fs::read(self.ab_dir().join(format!("{}.json", safe_name(name)))).ok().and_then(|b| serde_json::from_slice(&b).ok())
    }

    fn ab_designs(&self) -> Vec<Value> {
        let Ok(rd) = fs::read_dir(self.ab_dir()) else { return vec![] };
        let mut v: Vec<Value> = rd.flatten().filter(|e| e.path().extension().is_some_and(|x| x == "json"))
            .filter_map(|e| fs::read(e.path()).ok().and_then(|b| serde_json::from_slice(&b).ok())).collect();
        v.sort_by_key(|d| d["name"].as_str().unwrap_or("").to_string());
        v
    }

    pub fn ab_list(&self, ffmpeg: Option<&str>) -> Result<AbList> {
        let conds = parse_config(&self.ab_config().unwrap_or_default());
        let mut found: BTreeMap<String, &'static str> = BTreeMap::new();
        if let Some(c) = self.ab_cpk() {
            for k in c.files.keys() {
                if let Some(rest) = k.strip_prefix(&format!("{BILL}/")) {
                    if rest.ends_with(".usm") { if let Some((n, _)) = rest.split_once('/') { found.insert(n.to_string(), "game"); } }
                }
            }
        }
        for root in self.ab_roots() {
            for e in fs::read_dir(root.join(BILL)).into_iter().flatten().flatten() {
                let n = e.file_name().to_string_lossy().into_owned();
                if n != "config" && e.path().join("movie").is_dir() { found.insert(n, "pack"); }
            }
        }
        let designs = self.ab_designs();
        let mut patterns: Vec<AbPattern> = designs.iter().filter_map(|d| {
            let name = d["name"].as_str()?.to_string();
            let conds = design_conds(d);
            Some(AbPattern { conds, label: d["label"].as_str().map(str::to_string), source: "own", name })
        }).collect();
        patterns.extend(found.into_iter().filter(|(n, _)| !n.starts_with(PREFIX)).map(|(name, source)| AbPattern {
            conds: conds.iter().filter(|c| c.pattern.eq_ignore_ascii_case(&name)).cloned().collect(),
            name, source, label: None
        }));
        Ok(AbList { patterns, ffmpeg: find_ffmpeg(ffmpeg) })
    }

    /// The video of a pattern, at most `max` bytes of its start.
    fn ab_movie(&self, name: &str, max: u64) -> Result<Vec<u8>> {
        let cpk = self.ab_cpk();
        let xml = self.ab_read(&format!("{BILL}/{name}/{name}_df.xml"), cpk.as_ref()).ok_or_else(|| anyhow!("{name}: sem ficheiros XML"))?;
        let xml = String::from_utf8_lossy(&xml);
        let rel = MOVIE.captures(&xml).map(|c| c[1].trim_start_matches("./").to_string()).ok_or_else(|| anyhow!("{name} não tem vídeo"))?;
        let rel = format!("{BILL}/{name}/{rel}");
        for r in self.our_livecpk().ok().into_iter().chain(self.ab_roots()) {
            let p = r.join(&rel);
            if p.is_file() { return head(&p, max); }
        }
        cpk.and_then(|c| c.read(&rel).ok()).ok_or_else(|| anyhow!("{name}: vídeo não encontrado"))
    }

    /// One frame per second of the first `secs` seconds, stacked in one picture (cached).
    pub fn ab_preview(&self, name: &str, secs: u32, ffmpeg: &str) -> Result<AbPreview> {
        let data = self.ab_movie(name, if secs <= 1 { 3 << 20 } else { 100 << 20 })?;
        let (width, height, frames) = usm::info(&data)?;
        let count = frames.div_ceil(30).clamp(1, secs.max(1));
        let cache = self.ab_dir().join("cache");
        fs::create_dir_all(&cache)?;
        let stamp: u64 = data.len() as u64 ^ data.iter().skip(4096).step_by(4096).fold(0u64, |a, &b| a.wrapping_mul(31).wrapping_add(b as u64));
        let png = cache.join(format!("{}-{count}-{stamp:x}.png", safe_name(name)));
        if !png.is_file() {
            let m1v = cache.join(format!("{}-{count}.m1v", safe_name(name)));
            fs::write(&m1v, usm::demux(&data))?;
            let r = run(ffmpeg, &["-i".into(), s(&m1v), "-vf".into(), format!("select='not(mod(n\\,30))',tile=1x{count}"), "-frames:v".into(), "1".into(), s(&png)]);
            let _ = fs::remove_file(&m1v);
            r?;
        }
        Ok(AbPreview { url: format!("data:image/png;base64,{}", b64(&fs::read(&png)?)), count, width, height })
    }

    /// `.usm` and `.m1v` are copied as they are; anything else goes through ffmpeg.
    pub fn ab_export_video(&self, name: &str, dest: &Path, ffmpeg: Option<&str>) -> Result<()> {
        let data = self.ab_movie(name, u64::MAX)?;
        let ext = dest.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase();
        match ext.as_str() {
            "usm" => fs::write(dest, data)?,
            "m1v" => fs::write(dest, usm::demux(&data))?,
            _ => {
                let exe = find_ffmpeg(ffmpeg).ok_or_else(|| anyhow!("Falta o ffmpeg (Definições)"))?;
                let m1v = dest.with_extension("tmp.m1v");
                fs::write(&m1v, usm::demux(&data))?;
                let r = run(&exe, &["-framerate".into(), "30".into(), "-i".into(), s(&m1v), "-c:v".into(), "mpeg4".into(), "-q:v".into(), "2".into(), s(dest)]);
                let _ = fs::remove_file(&m1v);
                r?;
            }
        }
        Ok(())
    }

    /// Writes our pattern `design.name` from `design.base`: the video is `design.video` (a file of the user's) or
    /// the slides, whose 6-panel strips come as PNGs in `strips`.
    pub fn ab_save(&self, design: &Value, strips: &[Vec<u8>], ffmpeg: Option<&str>) -> Result<String> {
        let name = design["name"].as_str().filter(|n| n.starts_with(PREFIX) && *n == safe_name(n)).ok_or_else(|| anyhow!("nome de adboard inválido"))?.to_string();
        let base = design["base"].as_str().filter(|b| !b.is_empty() && *b == safe_name(b)).ok_or_else(|| anyhow!("falta o adboard de base"))?.to_string();
        let exe = find_ffmpeg(ffmpeg).ok_or_else(|| anyhow!("Falta o ffmpeg (Definições)"))?;
        let template = self.ab_movie(&base, u64::MAX)?;
        let (w, h, _) = usm::info(&template)?;

        fs::create_dir_all(self.ab_dir())?;
        let tmp = self.ab_dir().join("tmp");
        let _ = fs::remove_dir_all(&tmp);
        fs::create_dir_all(&tmp)?;
        let m1v = tmp.join("out.m1v");
        let mut args: Vec<String> = vec![];
        if let Some(video) = design["video"].as_str().filter(|v| !v.is_empty()) {
            args.extend(["-i".into(), video.to_string(), "-vf".into(), format!("scale={w}:{h},setsar=1")]);
        } else {
            let slides = design["slides"].as_array().filter(|s| !s.is_empty()).ok_or_else(|| anyhow!("o adboard não tem imagens"))?;
            if slides.len() != strips.len() { bail!("faltam imagens dos slides"); }
            let (mut filter, mut ends) = (vec![], String::new());
            for (i, (slide, png)) in slides.iter().zip(strips).enumerate() {
                let path = tmp.join(format!("slide{i}.png"));
                fs::write(&path, png)?;
                let secs = slide["secs"].as_f64().unwrap_or(5.0).clamp(0.5, 120.0);
                args.extend(["-framerate".into(), "30".into(), "-loop".into(), "1".into(), "-t".into(), format!("{secs:.3}"), "-i".into(), s(&path)]);
                filter.push(slide_filter(i, slide["speed"].as_f64().unwrap_or(0.0).clamp(-6.0, 6.0), w, h));
                ends.push_str(&format!("[v{i}]"));
            }
            filter.push(format!("{ends}concat=n={}:v=1:a=0[out]", slides.len()));
            args.extend(["-filter_complex".into(), filter.join(";"), "-map".into(), "[out]".into()]);
        }
        args.extend(ENCODE.iter().map(|a| a.to_string()));
        args.push(s(&m1v));
        run(&exe, &args)?;
        let movie = usm::mux(&template, &fs::read(&m1v)?, w, h)?;
        let _ = fs::remove_dir_all(&tmp);

        self.ab_write_pattern(&name, &base, &movie)?;
        fs::write(self.ab_dir().join(format!("{name}.json")), serde_json::to_vec(design)?)?;
        self.ab_write_config()?;
        Ok(name)
    }

    fn ab_write_pattern(&self, name: &str, base: &str, movie: &[u8]) -> Result<()> {
        let ours = self.our_livecpk()?;
        let cpk = self.ab_cpk();
        let df = self.ab_read(&format!("{BILL}/{base}/{base}_df.xml"), cpk.as_ref()).ok_or_else(|| anyhow!("{base}: sem ficheiros XML"))?;
        let dir = ours.join(BILL).join(name);
        fs::create_dir_all(dir.join("movie"))?;
        for v in ["df", "dr", "nf", "nr"] {
            let xml = self.ab_read(&format!("{BILL}/{base}/{base}_{v}.xml"), cpk.as_ref()).unwrap_or_else(|| df.clone());
            let xml = MOVIE.replace(&String::from_utf8_lossy(&xml), r#"<movie path="./movie/bill.usm""#).into_owned();
            fs::write(dir.join(format!("{name}_{v}.xml")), xml)?;
        }
        fs::write(dir.join("movie").join("bill.usm"), movie)?;
        // board models and ball collision of the base (the models keep pointing at the base's carpet textures)
        for ext in ["fpk", "fpkd"] {
            if let Some(b) = self.ab_read(&format!("{MODELS}/{base}/#Win/{base}.{ext}"), None) {
                let d = ours.join(MODELS).join(name).join("#Win");
                fs::create_dir_all(&d)?;
                fs::write(d.join(format!("{name}.{ext}")), b)?;
            }
        }
        for f in ["hit_billboard.geom", "hit_billboard.hkx"] {
            if let Some(b) = self.ab_read(&format!("{HIT}/{base}/{f}"), cpk.as_ref()) {
                let d = ours.join(HIT).join(name);
                fs::create_dir_all(&d)?;
                fs::write(d.join(f), b)?;
            }
        }
        self.ensure_livecpk_root()
    }

    /// Our copy of config.xml: present only while one of our patterns has a rule.
    fn ab_write_config(&self) -> Result<()> {
        let path = self.our_livecpk()?.join(BILL).join("config").join("config.xml");
        let rules: Vec<AbCond> = self.ab_designs().iter().flat_map(design_conds).collect();
        if rules.is_empty() {
            if path.is_file() { fs::remove_file(path)?; }
            return Ok(());
        }
        fs::create_dir_all(path.parent().unwrap())?;
        fs::write(path, merge_config(&self.ab_config()?, &rules)?)?;
        Ok(())
    }

    pub fn ab_delete(&self, name: &str) -> Result<()> {
        if !name.starts_with(PREFIX) || name != safe_name(name) { bail!("só dá para apagar adboards criados na app"); }
        let ours = self.our_livecpk()?;
        for base in [BILL, MODELS, HIT] {
            let d = ours.join(base).join(name);
            if d.is_dir() { fs::remove_dir_all(d)?; }
        }
        let _ = fs::remove_file(self.ab_dir().join(format!("{name}.json")));
        self.ab_write_config()
    }
}

fn design_conds(d: &Value) -> Vec<AbCond> {
    let Some(name) = d["name"].as_str() else { return vec![] };
    d["conds"].as_array().into_iter().flatten().filter_map(|c| {
        let (compeid, hometeamid) = (c["compeid"].as_i64().unwrap_or(-1), c["hometeamid"].as_i64().unwrap_or(-1));
        (compeid >= 0 || hometeamid >= 0).then(|| AbCond { compeid, hometeamid, pattern: name.to_string() })
    }).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn our_rules_go_first_and_last() {
        let base = "<bill>\r\n//x\r\n  <condition compeid=\"9\" hometeamid=\"-1\" pattern=\"a\" />\r\n</bill>\r\n";
        let out = merge_config(base, &[AbCond { compeid: -1, hometeamid: 101, pattern: "kc_a".into() }]).unwrap();
        let p: Vec<String> = parse_config(&out).into_iter().map(|c| c.pattern).collect();
        assert_eq!(p, ["kc_a", "a", "kc_a"]);
    }
}
