//! Sider content maps edited by the Competitions tab: stadiums, scoreboards and balls (`content\stadiums|scoreboards|omb`).
//! Only KitCreator's own section is written; foreign rows of an overridden id are switched off with a reversible `#KC-off ` prefix.
use crate::game::kitserver::{read_text, KC_BEGIN, KC_END};
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;
use std::fs;
use std::path::{Path, PathBuf};

pub const OFF: &str = "#KC-off ";

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct StadiumPick { pub id: String, pub name: String, pub folder: String }
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BallPick { pub id: String, pub name: String, pub folder: String }

/// First comma field of a map row as a number (comment and blank rows give None).
fn row_id(line: &str) -> Option<u32> {
    let l = line.trim_start_matches('\u{feff}').trim_start();
    if l.starts_with('#') { return None; }
    l.split(',').next()?.trim().parse().ok()
}

/// Rows of the map that are not ours and not switched off, with their id.
pub fn foreign_ids(text: &str) -> BTreeSet<u32> {
    let mut ours = false;
    let mut out = BTreeSet::new();
    for raw in text.replace('\r', "").split('\n') {
        if raw.starts_with(KC_BEGIN) { ours = true; continue; }
        if raw.starts_with(KC_END) { ours = false; continue; }
        if !ours { if let Some(id) = row_id(raw) { out.insert(id); } }
    }
    out
}

/// The ids of `want` plus every foreign id of the same competition (the game adds 1024 per season-phase variant: 2, 1026, 2050 …).
pub fn expand_ids(text: &str, want: &BTreeSet<u32>) -> BTreeSet<u32> {
    let mut out = want.clone();
    for id in foreign_ids(text) { if id >= 1024 && id != 65535 && want.contains(&(id % 1024)) { out.insert(id); } }
    out
}

/// Rewrites a map: restores every `#KC-off ` row, switches off the foreign rows of `ids`, then writes `lines` as our section.
/// Line endings and the final newline are kept byte for byte, so with nothing to apply the file comes back exactly as it was.
pub fn apply(text: &str, ids: &BTreeSet<u32>, lines: &[String]) -> String {
    let crlf = text.contains("\r\n");
    let mut parts: Vec<&str> = text.split('\n').collect();
    let trailing_nl = parts.len() > 1 && parts.last() == Some(&"");
    if trailing_nl { parts.pop(); }
    let mut kept: Vec<String> = vec![];
    let mut skip = false;
    for raw in parts {
        if raw.starts_with(KC_BEGIN) {
            skip = true;
            if kept.last().map(|l| l.trim().is_empty()).unwrap_or(false) { kept.pop(); }
            continue;
        }
        if raw.starts_with(KC_END) { skip = false; continue; }
        if skip { continue; }
        kept.push(raw.strip_prefix(OFF).unwrap_or(raw).to_string());
    }
    for l in kept.iter_mut() {
        if let Some(id) = row_id(l) { if ids.contains(&id) { *l = format!("{OFF}{l}"); } }
    }
    let cr = if crlf { "\r" } else { "" };
    if !lines.is_empty() {
        kept.push(cr.to_string());
        kept.push(format!("{KC_BEGIN}{cr}"));
        kept.extend(lines.iter().map(|l| format!("{l}{cr}")));
        kept.push(format!("{KC_END}{cr}"));
    }
    kept.join("\n") + if trailing_nl { "\n" } else { "" }
}

/// Id → raw text of the foreign rows of the map (for "what the game uses now").
pub fn foreign_rows(text: &str) -> Vec<(u32, Vec<String>)> {
    let mut ours = false;
    let mut out: Vec<(u32, Vec<String>)> = vec![];
    for raw in text.replace('\r', "").split('\n') {
        if raw.starts_with(KC_BEGIN) { ours = true; continue; }
        if raw.starts_with(KC_END) { ours = false; continue; }
        if ours { continue; }
        let l = raw.strip_prefix(OFF).unwrap_or(raw);
        if let Some(id) = row_id(l) {
            let f: Vec<String> = l.split('#').next().unwrap_or("").split(',').map(|s| s.trim().to_string()).collect();
            match out.iter_mut().find(|(i, _)| *i == id) { Some((_, v)) => v.push(f.join("|")), None => out.push((id, vec![f.join("|")])) }
        }
    }
    out
}

/// Row-field safe text: no commas, no line breaks.
pub fn clean(s: &str) -> String { s.replace([',', '\r', '\n', '#'], " ").trim().to_string() }

fn rel(base: &Path, p: &Path) -> String { p.strip_prefix(base).unwrap_or(p).to_string_lossy().replace('/', "\\") }

fn walk(base: &Path, dir: &Path, depth: u32, f: &mut dyn FnMut(&Path) -> bool) {
    if depth > 3 { return; }
    let Ok(rd) = fs::read_dir(dir) else { return };
    let mut v: Vec<PathBuf> = rd.flatten().map(|e| e.path()).filter(|p| p.is_dir()).collect();
    v.sort();
    for p in v {
        if f(&p) { continue; }
        walk(base, &p, depth + 1, f);
    }
}

pub struct StadiumFound { pub id: String, pub name: String, pub folder: String, pub preview: PathBuf }

/// Stadium folders of content\stadiums: those with `common\render\thumbnail\stadium\stNNN.dds`.
pub fn list_stadiums(content: &Path) -> Vec<StadiumFound> {
    let base = content.join("stadiums");
    let mut out = vec![];
    walk(&base, &base, 0, &mut |d| {
        let th = d.join("common").join("render").join("thumbnail").join("stadium");
        let Ok(rd) = fs::read_dir(&th) else { return false };
        let Some(f) = rd.flatten().map(|e| e.path()).find(|p| p.extension().map(|x| x.eq_ignore_ascii_case("dds")).unwrap_or(false)) else { return false };
        let id: String = f.file_stem().unwrap_or_default().to_string_lossy().trim_start_matches(|c: char| c.is_alphabetic()).to_string();
        if id.is_empty() { return false; }
        out.push(StadiumFound { id, name: d.file_name().unwrap_or_default().to_string_lossy().into_owned(), folder: rel(&base, d), preview: f });
        true
    });
    out
}

pub struct BallFound { pub id: String, pub name: String, pub folder: String, pub preview: Option<PathBuf> }

/// Ball folders of content\omb: those with `Asset\model\ball\ballNNN`.
pub fn list_balls(content: &Path) -> Vec<BallFound> {
    let base = content.join("omb");
    let mut out = vec![];
    walk(&base, &base, 0, &mut |d| {
        let bd = d.join("Asset").join("model").join("ball");
        let Ok(rd) = fs::read_dir(&bd) else { return false };
        let Some(id) = rd.flatten().filter(|e| e.path().is_dir()).map(|e| e.file_name().to_string_lossy().into_owned()).find_map(|n| n.strip_prefix("ball").filter(|x| !x.is_empty() && x.chars().all(|c| c.is_ascii_digit())).map(String::from)) else { return false };
        let preview = Some(d.join("common").join("render").join("thumbnail").join("ball").join(format!("ball_{id}.dds"))).filter(|p| p.exists());
        out.push(BallFound { name: rel(&base, d), folder: rel(&base, d), id, preview });
        true
    });
    out
}

/// Scoreboard folders of content\scoreboards: those with `common\menu\general\game2d.bin`.
pub fn list_scoreboards(content: &Path) -> Vec<String> {
    let base = content.join("scoreboards");
    let mut out = vec![];
    walk(&base, &base, 0, &mut |d| {
        if d.join("common").join("menu").join("general").join("game2d.bin").exists() { out.push(rel(&base, d)); true } else { false }
    });
    out
}

pub fn read_or_empty(p: &Path) -> String { read_text(p).unwrap_or_default() }

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn apply_roundtrip_keeps_foreign_rows() {
        let orig = "# head\r\n\t2,\t\tUCL\r\n1026,\tUCL\r\n17, EPL\r\n";
        let want: BTreeSet<u32> = [2].into();
        let ids = expand_ids(orig, &want);
        assert!(ids.contains(&1026) && !ids.contains(&17));
        let a = apply(orig, &ids, &["2, X".into()]);
        assert!(a.contains("#KC-off \t2,") && a.contains("#KC-off 1026,") && a.contains("17, EPL") && a.contains(KC_BEGIN) && a.contains("2, X"));
        let b = apply(&a, &BTreeSet::new(), &[]);
        assert_eq!(b.replace("\r\n", "\n").trim_end(), orig.replace("\r\n", "\n").trim_end());
    }
}
