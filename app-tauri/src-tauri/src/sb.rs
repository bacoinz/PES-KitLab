//! Scoreboards tab: looks inside the packs of `content\scoreboards` (AFP files: textures, named UV plates, shapes), previews their
//! textures and replaces them in the app's own copies (`content\scoreboards\KitCreator_*`). The game's packs are never written.
use crate::game::afp::{Afp, Rgba, FMT_A8, FMT_ARGB};
use crate::game::sidermaps as sm;
use std::sync::Arc;
use crate::game::ap2::{render_scenes, NamedBox, RenderCfg, Scene, Slot, StateGroup};
use crate::store::{b64, encode_png, Store};
use anyhow::{anyhow, bail, Result};
use serde::Serialize;
use std::collections::HashMap;
use std::fs;
use std::path::{Component, Path, PathBuf};

pub const OWN_PREFIX: &str = "KitCreator_";
/// The icons of the pause menu buttons, left to right (the game loads each from `general\matchMenuIcon_tex\matchMenuIcon_<name>.bin`).
/// Instances of the scenes where the game draws the crest of the home / away team.
const HOME_EMBLEMS: &[&str] = &["emblem_home", "emblem_left", "emblem", "teamEmblem", "groupTeamEmblem"];
const AWAY_EMBLEMS: &[&str] = &["emblem_away", "emblem_right"];
/// Instances where the game shows a player's face (a 3D render made in game: no 2D photo exists in the data).
const PHOTO_SLOTS: &[&str] = &["playerImage", "avatar"];
const PAUSE_ICONS: [&str; 8] = ["sideSetting", "operationList", "gamePlan", "replay", "cameraSetting", "generalSetting", "toTeamSelect", "toTopmenu"];

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SbFile { pub rel: String, pub textures: usize, pub size: u64 }
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SbTex { pub index: usize, pub name: String, pub width: u32, pub height: u32, pub format: String, pub editable: bool }
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SbUv { pub index: usize, pub tex: u16, pub x1: f32, pub y1: f32, pub x2: f32, pub y2: f32, pub name: Option<String> }
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SbShape { pub index: usize, pub name: String, pub vertices: Vec<(f32, f32)> }
#[derive(Serialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct SbVariant { pub path: String, pub kind: String, pub files: usize }
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SbTeamColor { pub color: String, pub teams: Vec<u32> }
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SbColor { pub rgb: [u8; 3], pub count: u32 }
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SbInspect { pub textures: Vec<SbTex>, pub uvs: Vec<SbUv>, pub shapes: Vec<SbShape>, pub scenes: Vec<SbScene> }
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SbScene { pub name: String, pub width: i32, pub height: i32 }
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SbSceneView { pub image: String, pub width: u32, pub height: u32, pub origin_x: f32, pub origin_y: f32, pub scale: f32,
    pub missing: Vec<String>, pub groups: Vec<StateGroup>, pub slots: Vec<Slot>, pub boxes: Vec<NamedBox> }

/// `a\b` or `a/b` under `base`, refusing anything that could leave it.
fn safe_join(base: &Path, rel: &str) -> Result<PathBuf> {
    let mut p = base.to_path_buf();
    for part in rel.split(['/', '\\']).filter(|s| !s.is_empty()) {
        if matches!(Path::new(part).components().next(), Some(Component::ParentDir | Component::Prefix(_) | Component::RootDir)) || part.contains(':') { bail!("caminho inválido"); }
        p.push(part);
    }
    Ok(p)
}

fn walk_bins(dir: &Path, base: &Path, out: &mut Vec<PathBuf>) {
    let Ok(rd) = fs::read_dir(dir) else { return };
    let mut v: Vec<PathBuf> = rd.flatten().map(|e| e.path()).collect();
    v.sort();
    for p in v {
        if p.is_dir() { walk_bins(&p, base, out) } else if p.extension().is_some_and(|x| x.eq_ignore_ascii_case("bin")) { out.push(p) }
    }
}

fn copy_tree(from: &Path, to: &Path) -> Result<()> {
    fs::create_dir_all(to)?;
    for e in fs::read_dir(from)?.flatten() {
        let (p, q) = (e.path(), to.join(e.file_name()));
        if p.is_dir() { copy_tree(&p, &q)? } else { fs::copy(&p, &q)?; }
    }
    Ok(())
}

/// Per-colour / per-team variants the scoreboard server looks for inside a pack (`modules\common\scoreboards.lua`, `make_key`): the game's file
/// `common\menu\…` is served from `<pack>\<kind>\<a>\<b>\…\common\menu\…` when that mirror exists. (kind, number of folders below it)
const VARIANT_KINDS: [(&str, usize); 6] = [("teams_color", 2), ("lineup_color", 1), ("contrast_color", 3), ("contrast_names", 1), ("contrast_names_teams", 3), ("flag_teams", 2)];

/// A variant path (`teams_color/red/blue`) the app may create: a known kind with the right number of simple folder names.
pub fn variant_ok(v: &str) -> bool {
    let parts: Vec<&str> = v.split('/').collect();
    let Some((_, depth)) = VARIANT_KINDS.iter().find(|(k, _)| *k == parts[0]) else { return false };
    parts.len() == depth + 1 && parts.iter().all(|p| !p.is_empty() && p.chars().all(|c| c.is_ascii_alphanumeric() || c == '_'))
}

/// The variants that exist in a pack folder, with the number of AFP files each one has.
pub fn scan_variants(pack: &Path) -> Vec<SbVariant> {
    fn dig(dir: &Path, rel: &str, left: usize, kind: &str, out: &mut Vec<SbVariant>) {
        if left == 0 {
            let menu = dir.join("common").join("menu");
            let mut f = vec![];
            walk_bins(&menu, &menu, &mut f);
            if !f.is_empty() { out.push(SbVariant { path: rel.to_string(), kind: kind.to_string(), files: f.len() }); }
            return;
        }
        let Ok(rd) = fs::read_dir(dir) else { return };
        let mut v: Vec<PathBuf> = rd.flatten().map(|e| e.path()).filter(|p| p.is_dir()).collect();
        v.sort();
        for p in v {
            let n = p.file_name().unwrap_or_default().to_string_lossy().to_string();
            if matches!(n.as_str(), "common" | "tvbroadcast" | "movie") { continue; }
            dig(&p, &format!("{rel}/{n}"), left - 1, kind, out);
        }
    }
    let mut out = vec![];
    for (k, depth) in VARIANT_KINDS { dig(&pack.join(k), k, depth, k, &mut out); }
    out
}

/// `team_colors.ini`: `<team id>=<colour name>` per line, `--` starts a comment. Colours with their team ids.
pub fn parse_team_colors(text: &str) -> Vec<SbTeamColor> {
    let mut m: std::collections::BTreeMap<String, Vec<u32>> = Default::default();
    for l in text.lines() {
        let l = l.split("--").next().unwrap_or("").trim();
        let Some((id, c)) = l.split_once('=') else { continue };
        if let Ok(id) = id.trim().parse::<u32>() { let c = c.trim(); if !c.is_empty() { m.entry(c.to_string()).or_default().push(id); } }
    }
    m.into_iter().map(|(color, teams)| SbTeamColor { color, teams }).collect()
}

fn safe_name(s: &str) -> String {
    s.trim().chars().map(|c| if c.is_alphanumeric() || matches!(c, ' ' | '-' | '_') { c } else { '_' }).collect::<String>().trim().to_string()
}

/// The folder of a pack inside `dir` (itself or up to three levels down): the one with `common\menu\general\game2d.bin`.
pub fn find_pack_root(dir: &Path, depth: u8) -> Option<PathBuf> {
    if dir.join("common").join("menu").join("general").join("game2d.bin").is_file() { return Some(dir.to_path_buf()); }
    if depth == 0 { return None; }
    let mut subs: Vec<PathBuf> = fs::read_dir(dir).ok()?.flatten().map(|e| e.path()).filter(|p| p.is_dir()).collect();
    subs.sort();
    subs.into_iter().find_map(|p| find_pack_root(&p, depth - 1))
}

/// Unpacks a zip into `to` (an empty folder), refusing paths that leave it and archives over 1.5 GB.
pub fn extract_zip(zip_file: &Path, to: &Path) -> Result<()> {
    let mut z = zip::ZipArchive::new(fs::File::open(zip_file)?).map_err(|_| anyhow!("não é um ficheiro .zip válido"))?;
    let mut total = 0u64;
    for i in 0..z.len() {
        let mut f = z.by_index(i)?;
        let Some(rel) = f.enclosed_name() else { bail!("o zip tem um caminho inválido") };
        let out = to.join(rel);
        if f.is_dir() { fs::create_dir_all(&out)?; continue; }
        total += f.size();
        if total > 1_500_000_000 { bail!("o zip é demasiado grande"); }
        if let Some(p) = out.parent() { fs::create_dir_all(p)?; }
        std::io::copy(&mut f, &mut fs::File::create(&out)?)?;
    }
    Ok(())
}

impl Store {
    fn sb_pack_dir(&self, folder: &str) -> Result<PathBuf> {
        let d = safe_join(&self.content_dir()?.join("scoreboards"), folder)?;
        if folder.trim().is_empty() || !d.is_dir() { bail!("pack não encontrado"); }
        Ok(d)
    }
    fn sb_afp(&self, folder: &str, rel: &str) -> Result<(PathBuf, Afp)> {
        let f = safe_join(&self.sb_pack_dir(folder)?.join("common").join("menu"), rel)?;
        if !f.extension().is_some_and(|x| x.eq_ignore_ascii_case("bin")) { bail!("ficheiro inválido"); }
        let a = Afp::parse(&fs::read(&f).map_err(|e| anyhow!("{}: {e}", f.display()))?)?;
        Ok((f, a))
    }

    pub fn sb_files(&self, folder: &str) -> Result<Vec<SbFile>> {
        let menu = self.sb_pack_dir(folder)?.join("common").join("menu");
        let mut files = vec![];
        walk_bins(&menu, &menu, &mut files);
        Ok(files.into_iter().map(|p| {
            let rel = p.strip_prefix(&menu).unwrap_or(&p).to_string_lossy().replace('\\', "/");
            let size = fs::metadata(&p).map(|m| m.len()).unwrap_or(0);
            let textures = fs::read(&p).ok().and_then(|b| Afp::parse(&b).ok()).map(|a| a.texture_count()).unwrap_or(0);
            SbFile { rel, textures, size }
        }).collect())
    }

    pub fn sb_inspect(&self, folder: &str, rel: &str) -> Result<SbInspect> {
        let (_, a) = self.sb_afp(folder, rel)?;
        Ok(SbInspect {
            textures: a.textures()?.into_iter().map(|t| SbTex {
                editable: t.editable(), format: match t.format { FMT_ARGB => "ARGB".into(), FMT_A8 => "A8".into(), f => format!("{f:#x}") },
                index: t.index, name: t.name, width: t.width, height: t.height,
            }).collect(),
            uvs: a.uvs()?.into_iter().map(|u| SbUv { index: u.index, tex: u.tex, x1: u.x1, y1: u.y1, x2: u.x2, y2: u.y2, name: u.name }).collect(),
            shapes: a.shapes()?.into_iter().map(|s| SbShape { index: s.index, name: s.name, vertices: s.vertices }).collect(),
            scenes: a.scenes().unwrap_or_default().into_iter().map(|s| SbScene { width: s.bounds[2] - s.bounds[0], height: s.bounds[3] - s.bounds[1], name: s.name }).collect(),
        })
    }

    /// PNG data URL of a texture, at most `max` px wide (the UV rectangles are drawn over it in percent, so the scale doesn't matter).
    pub fn sb_texture(&self, folder: &str, rel: &str, index: usize, max: u32) -> Result<String> {
        let (_, a) = self.sb_afp(folder, rel)?;
        let t = a.decode_texture(index)?;
        let img = image::RgbaImage::from_raw(t.width, t.height, t.data).ok_or_else(|| anyhow!("imagem inválida"))?;
        let img = if t.width > max { image::imageops::resize(&img, max, (t.height * max / t.width).max(1), image::imageops::FilterType::Triangle) } else { img };
        Ok(format!("data:image/png;base64,{}", b64(&encode_png(img.as_raw(), img.width(), img.height())?)))
    }

    /// A scene (one screen element) drawn from the pack, in the given states (instance name -> frame label).
    pub fn sb_scene(&self, folder: &str, rel: &str, scene: &str, states: HashMap<String, String>, emblems: Option<(u32, u32)>, icons: Option<Vec<String>>, no_guides: Option<bool>) -> Result<SbSceneView> {
        let menu = self.sb_pack_dir(folder)?.join("common").join("menu");
        let (path, afp) = self.sb_afp(folder, rel)?;
        // the other files of the pack share their images (logos, pieces named cmn*, hudTexPes_*...)
        let mut files = vec![];
        walk_bins(&menu, &menu, &mut files);
        // a variant holds only the files that differ: the rest of the pack (the base folder) supplies the other images
        if let Some((base, _)) = folder.split_once('/') {
            if let Ok(bm) = self.sb_pack_dir(base).map(|d| d.join("common").join("menu")) {
                let mut bf = vec![];
                walk_bins(&bm, &bm, &mut bf);
                files.extend(bf.into_iter().filter(|p| !menu.join(p.strip_prefix(&bm).unwrap_or(p)).exists()));
            }
        }
        let others: Vec<Afp> = files.iter().filter(|p| **p != path).filter_map(|p| fs::read(p).ok().and_then(|b| Afp::parse(&b).ok())).filter(|a| a.texture_count() > 0).collect();
        let refs: Vec<&Afp> = others.iter().collect();
        // `a+b+c`: several scenes of the file stacked (the game composes some screens that way)
        let all = afp.scenes()?;
        let mut sel: Vec<&Scene> = vec![];
        for n in scene.split('+') { sel.push(all.iter().find(|s| s.name == n).ok_or_else(|| anyhow!("cena {n} não existe"))?); }
        let w = (sel[0].bounds[2] - sel[0].bounds[0]).max(1) as f32;
        let mut cfg = RenderCfg { states, scale: (1400.0 / w).clamp(1.0, 3.0), no_guides: no_guides.unwrap_or(false), ..Default::default() };
        if sel.iter().any(|s| s.name.starts_with("pauseMenuSelect")) {
            cfg.margin = Some(1000.0); // the row of buttons runs far past the screen edges
            let names: Vec<String> = icons.unwrap_or_else(|| PAUSE_ICONS.iter().map(|s| s.to_string()).collect());
            let imgs: Vec<Arc<Rgba>> = names.iter().filter_map(|n| self.menu_icon(&menu, n)).collect();
            cfg.fills.insert("loaderTex".into(), imgs);
        }
        // the TV logo of the live scoreboard hangs far to the right of the clock
        if sel.iter().any(|s| s.name == "game2d_score") { cfg.margin = Some(1750.0); cfg.scale = 1.0; }
        // sample crests of two teams of the game in the boxes where the game puts the teams' crests
        if emblems.is_some() {
            let sil = Self::silhouette();
            for n in PHOTO_SLOTS { cfg.fills.insert((*n).to_string(), vec![sil.clone(); 24]); }
        }
        if let Some((home, away)) = emblems {
            for (names, id) in [(HOME_EMBLEMS, home), (AWAY_EMBLEMS, away)] {
                if let Some(c) = self.crest(id) { for n in names { cfg.fills.insert((*n).to_string(), vec![c.clone(); 24]); } }
            }
        }
        let r = render_scenes(&afp, &sel, &cfg, &refs)?;
        let png = encode_png(&r.image.data, r.image.width, r.image.height)?;
        Ok(SbSceneView { image: format!("data:image/png;base64,{}", b64(&png)), width: r.image.width, height: r.image.height, origin_x: r.origin.0, origin_y: r.origin.1, scale: r.scale,
                         missing: r.missing, groups: r.groups, slots: r.slots, boxes: r.boxes })
    }

    /// A neutral head-and-shoulders silhouette on a rounded square, for the slots of player photos.
    pub fn silhouette() -> Arc<Rgba> {
        let n = 96usize;
        let mut data = vec![0u8; n * n * 4];
        let cover = |d: f32| (0.5 - d).clamp(0.0, 1.0); // 1 px anti-aliasing from a signed distance
        for y in 0..n {
            for x in 0..n {
                let (px, py) = (x as f32 + 0.5, y as f32 + 0.5);
                // rounded square (radius 14)
                let (dx, dy) = ((px - 48.0).abs() - (48.0 - 14.0), (py - 48.0).abs() - (48.0 - 14.0));
                let sq = (dx.max(0.0).powi(2) + dy.max(0.0).powi(2)).sqrt() + dx.max(dy).min(0.0) - 14.0;
                let head = ((px - 48.0).powi(2) + (py - 38.0).powi(2)).sqrt() - 17.0;
                let body = (((px - 48.0) / 34.0).powi(2) + ((py - 98.0) / 32.0).powi(2)).sqrt() * 32.0 - 32.0;
                let (a_sq, a_fig) = (cover(sq), cover(head).max(cover(body)) * cover(sq));
                let (bg, fg) = ([52.0, 64.0, 78.0], [150.0, 164.0, 178.0]);
                let al = a_sq * 0.92;
                let o = (y * n + x) * 4;
                for k in 0..3 { data[o + k] = (bg[k] * (1.0 - a_fig) + fg[k] * a_fig) as u8; }
                data[o + 3] = (255.0 * al.max(a_fig)) as u8;
            }
        }
        Arc::new(Rgba { width: n as u32, height: n as u32, data })
    }

    /// The crest of a team of the game (its biggest emblem file), decoded.
    fn crest(&self, id: u32) -> Option<Arc<Rgba>> {
        let g = self.gi.read().ok()?;
        let b = crate::game::teams::EMBLEM_SUFFIXES.iter().find_map(|s| g.read(&crate::game::teams::emblem_path(id, s)))?;
        let img = image::load_from_memory(&b).ok()?.to_rgba8();
        Some(Arc::new(Rgba { width: img.width(), height: img.height(), data: img.into_raw() }))
    }

    /// A menu icon: the pack's own file, else the same icon of another pack (a pack without it makes the game use its default one).
    fn menu_icon(&self, menu: &Path, name: &str) -> Option<Arc<Rgba>> {
        let rel = format!("general/matchMenuIcon_tex/matchMenuIcon_{name}.bin");
        let own = menu.join(&rel);
        let mut cands = vec![own];
        if let Ok(content) = self.content_dir() {
            for sb in sm::list_scoreboards(&content) { cands.push(content.join("scoreboards").join(&sb.folder).join("common").join("menu").join(&rel)); }
        }
        let path = cands.into_iter().find(|p| p.is_file())?;
        let a = Afp::parse(&fs::read(path).ok()?).ok()?;
        a.decode_texture(0).ok().map(Arc::new)
    }

    /// Copies a pack to `KitCreator_<name>` (all its files) so it can be edited; returns the new folder.
    pub fn sb_make_copy(&self, src: &str, name: &str) -> Result<String> {
        let from = self.sb_pack_dir(src)?;
        let n = safe_name(name);
        if n.is_empty() { bail!("dá um nome ao pack"); }
        let folder = format!("{OWN_PREFIX}{n}");
        let to = self.content_dir()?.join("scoreboards").join(&folder);
        if to.exists() { bail!("já existe um pack com esse nome"); }
        copy_tree(&from, &to)?;
        Ok(folder)
    }

    /// Imports a scoreboard pack (a folder or a .zip with `common\menu\general\game2d.bin` inside) as `KitCreator_<name>`; returns the new folder.
    pub fn sb_import(&self, path: &str, name: &str) -> Result<String> {
        let n = safe_name(name);
        if n.is_empty() { bail!("dá um nome ao pack"); }
        let folder = format!("{OWN_PREFIX}{n}");
        let to = self.content_dir()?.join("scoreboards").join(&folder);
        if to.exists() { bail!("já existe um pack com esse nome"); }
        let src = PathBuf::from(path);
        let tmp = std::env::temp_dir().join(format!("kc_sb_import_{}", std::process::id()));
        let _ = fs::remove_dir_all(&tmp);
        let r = (|| -> Result<()> {
            let root = if src.is_dir() { find_pack_root(&src, 3) } else { fs::create_dir_all(&tmp)?; extract_zip(&src, &tmp)?; find_pack_root(&tmp, 3) };
            let root = root.ok_or_else(|| anyhow!("isto não é um scoreboard: falta common/menu/general/game2d.bin"))?;
            copy_tree(&root, &to)
        })();
        let _ = fs::remove_dir_all(&tmp);
        if r.is_err() { let _ = fs::remove_dir_all(&to); }
        r?;
        Ok(folder)
    }

    /// The variants inside a pack (a variant folder given instead of the pack is read as its pack).
    pub fn sb_variants(&self, folder: &str) -> Result<Vec<SbVariant>> {
        Ok(scan_variants(&self.sb_pack_dir(folder.split('/').next().unwrap_or(folder))?))
    }

    /// Colours of `team_colors.ini` (what the server calls each team's colour) with their team ids.
    pub fn sb_team_colors(&self) -> Result<Vec<SbTeamColor>> {
        let f = self.content_dir()?.join("scoreboards").join("team_colors.ini");
        Ok(parse_team_colors(&fs::read_to_string(f).unwrap_or_default()))
    }

    /// Makes the variant `variant` of an own pack hold a copy of the pack's file `rel` (the server then plays that copy for the matching teams).
    pub fn sb_add_variant_file(&self, folder: &str, variant: &str, rel: &str) -> Result<()> {
        let pack = folder.split('/').next().unwrap_or(folder);
        if !pack.starts_with(OWN_PREFIX) { bail!("só os packs criados pela app (KitCreator_…) se podem alterar; cria uma cópia primeiro"); }
        if !variant_ok(variant) { bail!("variante inválida"); }
        let base = self.sb_pack_dir(pack)?;
        let from = safe_join(&base.join("common").join("menu"), rel)?;
        if !from.is_file() { bail!("o ficheiro não existe no pack"); }
        let to = safe_join(&safe_join(&base, variant)?.join("common").join("menu"), rel)?;
        if to.exists() { return Ok(()); }
        if let Some(p) = to.parent() { fs::create_dir_all(p)?; }
        fs::copy(&from, &to)?;
        Ok(())
    }

    /// Loads a file of one of the app's own packs, lets `f` change it and writes it back (atomically). The game's packs are refused.
    fn sb_edit<T>(&self, folder: &str, rel: &str, f: impl FnOnce(&mut Afp) -> Result<T>) -> Result<T> {
        if !folder.starts_with(OWN_PREFIX) { bail!("só os packs criados pela app (KitCreator_…) se podem alterar; cria uma cópia primeiro"); }
        let (path, mut a) = self.sb_afp(folder, rel)?;
        let r = f(&mut a)?;
        let tmp = path.with_extension("bin.tmp");
        fs::write(&tmp, a.to_file()?)?;
        fs::rename(&tmp, &path)?;
        Ok(r)
    }

    /// The main colours of a plate (a UV rectangle of its texture), most frequent first.
    pub fn sb_plate_colors(&self, folder: &str, rel: &str, uv: usize) -> Result<Vec<SbColor>> {
        let (_, a) = self.sb_afp(folder, rel)?;
        let u = a.uvs()?.into_iter().find(|u| u.index == uv).ok_or_else(|| anyhow!("placa {uv} não existe"))?;
        let t = a.decode_texture(u.tex as usize)?;
        Ok(t.colors_in((u.x1, u.y1, u.x2, u.y2), 8).into_iter().map(|(rgb, count)| SbColor { rgb, count }).collect())
    }

    /// Paints one colour of a plate with another (alpha kept). Returns the number of pixels changed.
    pub fn sb_recolor(&self, folder: &str, rel: &str, uv: usize, from: [u8; 3], to: [u8; 3], tol: u8) -> Result<u32> {
        self.sb_edit(folder, rel, |a| {
            let u = a.uvs()?.into_iter().find(|u| u.index == uv).ok_or_else(|| anyhow!("placa {uv} não existe"))?;
            let i = u.tex as usize;
            if !a.textures()?.get(i).is_some_and(|t| t.format == FMT_ARGB) { bail!("as cores só se alteram em texturas de 32 bits (esta é uma máscara de 8 bits)"); }
            let mut t = a.decode_texture(i)?;
            let n = t.recolor((u.x1, u.y1, u.x2, u.y2), from, to, tol);
            if n > 0 { a.replace_texture(i, &t.data)?; }
            Ok(n)
        })
    }

    /// Moves / resizes a plate: its rectangle in texture pixels.
    pub fn sb_set_uv(&self, folder: &str, rel: &str, uv: usize, r: [f32; 4]) -> Result<()> {
        self.sb_edit(folder, rel, |a| a.set_uv(uv, r[0], r[1], r[2], r[3]))
    }

    /// New vertices for a shape (same number as it has).
    pub fn sb_set_shape(&self, folder: &str, rel: &str, index: usize, v: Vec<(f32, f32)>) -> Result<()> {
        self.sb_edit(folder, rel, |a| a.set_shape_vertices(index, &v))
    }

    /// Replaces one texture with a PNG of the same size. Only the app's own copies (`KitCreator_*`) can be written.
    pub fn sb_replace_texture(&self, folder: &str, rel: &str, index: usize, png: &Path) -> Result<()> {
        if !folder.starts_with(OWN_PREFIX) { bail!("só os packs criados pela app (KitCreator_…) se podem alterar; cria uma cópia primeiro"); }
        let (f, mut a) = self.sb_afp(folder, rel)?;
        let t = a.textures()?.into_iter().find(|t| t.index == index).ok_or_else(|| anyhow!("textura {index} não existe"))?;
        if !t.editable() { bail!("formato de textura não suportado"); }
        let img = image::open(png)?.to_rgba8();
        if (img.width(), img.height()) != (t.width, t.height) { bail!("a imagem tem de ter {}×{} px (tem {}×{})", t.width, t.height, img.width(), img.height()); }
        a.replace_texture(index, img.as_raw())?;
        let out = a.to_file()?;
        let tmp = f.with_extension("bin.tmp");
        fs::write(&tmp, out)?;
        fs::rename(&tmp, &f)?;
        Ok(())
    }

    /// The texture as a PNG file (to edit it elsewhere and bring it back with `sb_replace_texture`).
    pub fn sb_export_texture(&self, folder: &str, rel: &str, index: usize, to: &Path) -> Result<()> {
        let (_, a) = self.sb_afp(folder, rel)?;
        let t = a.decode_texture(index)?;
        fs::write(to, encode_png(&t.data, t.width, t.height)?)?;
        Ok(())
    }
}
