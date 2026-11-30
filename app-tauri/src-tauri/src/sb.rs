//! Scoreboards tab: looks inside the packs of `content\scoreboards` (AFP files: textures, named UV plates, shapes), previews their
//! textures and replaces them in the app's own copies (`content\scoreboards\KitCreator_*`). The game's packs are never written.
use crate::game::afp::{Afp, FMT_A8, FMT_ARGB};
use crate::store::{b64, encode_png, Store};
use anyhow::{anyhow, bail, Result};
use serde::Serialize;
use std::fs;
use std::path::{Component, Path, PathBuf};

pub const OWN_PREFIX: &str = "KitCreator_";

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
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SbInspect { pub textures: Vec<SbTex>, pub uvs: Vec<SbUv>, pub shapes: Vec<SbShape> }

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

fn safe_name(s: &str) -> String {
    s.trim().chars().map(|c| if c.is_alphanumeric() || matches!(c, ' ' | '-' | '_') { c } else { '_' }).collect::<String>().trim().to_string()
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

    /// Replaces one texture with a PNG of the same size. Only the app's own copies (`KitCreator_*`) can be written.
    pub fn sb_replace_texture(&self, folder: &str, rel: &str, index: usize, png: &Path) -> Result<()> {
        if !folder.starts_with(OWN_PREFIX) { bail!("só os packs criados pela app (KitCreator_…) se podem alterar; cria uma cópia primeiro"); }
        let (f, mut a) = self.sb_afp(folder, rel)?;
        let t = a.textures()?.into_iter().find(|t| t.index == index).ok_or_else(|| anyhow!("textura {index} não existe"))?;
        if !t.editable() { bail!("esta textura (máscara de 8 bits) ainda não se pode substituir"); }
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
