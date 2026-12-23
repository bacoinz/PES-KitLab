<div align="center">

<img src="docs/screenshots/cover.png" alt="PES KitLab: design football kits in 3D, ready for the game" width="100%">

**Design football kits with a live 3D preview and export them straight to the game.**<br>
A portable Windows app for SP Football Life 2027 (PES 2021 base) and Sider's kit-server.

<a href="https://github.com/bacoinz/PES-KitLab/releases/latest"><img src="https://img.shields.io/github/v/release/bacoinz/PES-KitLab?style=flat-square&label=download&color=22c55e&labelColor=16161d" alt="Latest release"></a> <a href="LICENSE.md"><img src="https://img.shields.io/badge/license-PolyForm%20Noncommercial-22c55e?style=flat-square&labelColor=16161d" alt="License: PolyForm Noncommercial"></a> <img src="https://img.shields.io/badge/Windows-portable-22c55e?style=flat-square&logo=windows&logoColor=white&labelColor=16161d" alt="Windows portable"> <img src="https://img.shields.io/badge/Tauri%202-Rust%20%C2%B7%20React%20%C2%B7%20three.js-22c55e?style=flat-square&logo=tauri&logoColor=white&labelColor=16161d" alt="Tauri 2, Rust, React, three.js"> <img src="https://img.shields.io/badge/interface-PT%20%C2%B7%20EN%20%C2%B7%20ES%20%C2%B7%20FR%20%C2%B7%20DE%20%C2%B7%20IT-22c55e?style=flat-square&labelColor=16161d" alt="Interface: Portuguese, English, Spanish, French, German, Italian"> <a href="https://ko-fi.com/bacoinz"><img src="https://img.shields.io/badge/Ko--fi-support%20PES%20KitLab-22c55e?style=flat-square&logo=kofi&logoColor=white&labelColor=16161d" alt="Support PES KitLab on Ko-fi"></a> <a href="https://github.com/sponsors/bacoinz"><img src="https://img.shields.io/badge/Sponsor-on%20GitHub-22c55e?style=flat-square&logo=githubsponsors&logoColor=white&labelColor=16161d" alt="Sponsor on GitHub"></a> <a href="https://discord.gg/Y9vFzueQWw"><img src="https://img.shields.io/badge/Discord-join%20the%20server-22c55e?style=flat-square&logo=discord&logoColor=white&labelColor=16161d" alt="Join the PES KitLab Discord"></a>

[Download](https://github.com/bacoinz/PES-KitLab/releases/latest) · [Features](#features) · [How to use](#how-to-use) · [Compatible modules](#compatible-sider-modules-and-livecpk) · [Build from source](#build-from-source) · [Changelog](CHANGELOG.md) · [🇵🇹 Português](README.pt-PT.md)

</div>

> [!NOTE]
> **The interface is written in European Portuguese and translated to English, Spanish, French, German and Italian.** On first start it follows the language of your Windows (English if it is not one of these); change it in Settings → General.

## Why PES KitLab

Making a kit for the game usually means editing a 2048×2048 texture in an image editor, guessing where each seam lands on the 3D model, converting the result to FTEX and copying files around by hand.

PES KitLab does the whole chain:
- It reads the teams of your game and the kits they already have.
- You design on the 2D texture or the 3D model, with layers, and see both at the same time.
- It exports to Sider's kit-server in one click, and restoring the original is one more.

It writes its own files and its own sections of the Sider maps, and what it changes can be restored. The one exception is deleting an installed adboard, which asks first and cannot be undone.

## Highlights of 0.7

- **Corner flags.** A new tab to design the corner flags of a club or a competition, copy an existing one, see it waving in 3D and save it straight to the game.
- **A corner flag per competition and club.** A club can have its own flag and use the competition's flag in that competition.
- **3D ball viewer.** Turn the ball of a competition, or flick it to keep it spinning.
- **Editor tabs.** Kits, adboards and corner flags are edited in their own tabs: switch between them without losing the work.

## Features

**Editor**

- **Layers, like in a graphics editor:** drag to reorder, groups, masks (any layer, a group or the sleeves), lock, opacity, 16 blend modes, blur, mirror, rotation, offset and size on every layer. Undo history of up to 300 steps.
- **Designs menu with 3D previews:** stripes, hoops, bands, checks, gradients, zig-zag, waves, panels (sides, shoulders, cuffs, hems), 133 collar models and your own graphics and patterns.
- **Collars, sleeves and panels measured on the game's models:** shoulder panels that run to the cuff, sleeves with or without shoulders, symmetric collar designs on both faces.
- **Text, vector pen, custom patterns (tiled, in a row or in a column) and images, also on the collar,** with a background remover and a monochrome logo tool.
- **Per-layer stitching** and fabric on the shirt, shorts and socks, with shine for the 3D preview.
- **Colour picker** with kit/team/saved palettes, transparency and an eyedropper that works anywhere on screen.
- **Cleaner imports.** Lasso the parts to remove from an imported kit and let content-aware fill rebuild them, or start from another kit of the game.
- **Analyzer: any texture becomes editable layers.** Load a PNG, an FTEX or a kit from the game and get real layers back, to merge, recolour and save to your Library.
- **Pattern generator and colour variants.** Pick a style, get a full editable kit, then create inverted, complementary or triad versions in the free kit slots.
- **Reference image window** floating over the 3D and 2D views, with an eyedropper that reads from it.

**Interface**

- A start screen with the logo and version: it asks for the game folder only the first time, then shows the loading steps.
- A footer with the GitHub repository, other projects and credits, also at the bottom of Settings.
- A Ko-fi donate button on the start screen and in Settings ("Support the project").
- **A new home screen: Recent Kits.** Pinned at the top of the sidebar, it lists the teams you saved last, each with a turning 3D preview of its first kits, so you can jump straight back into editing.
- **Command palette (Ctrl+K)** and shortcuts you can rebind, plus a **legibility check** for names and numbers.
- **Error reports.** Every error message has an **Error report** button, and a crash opens its report on the next start. Copy it, save it to a file, send it on Discord or open a GitHub issue. Nothing is sent by itself.

**Logos and numbers**

- Club crest, brand, sponsors, shorts and socks logos with their own position, size and rotation.
- Name and number with the game's fonts, PC fonts or your own FTEX sets, with outline and recolouring.
- Captain's armband, with its own pattern and 3D fit.
- "Add to the other kits" and "copy to all kits" on every logo.

**3D view**

- Uses the game's own shirt, sleeves and collar models, tucked in or out, long sleeves, armband.
- 12 light presets, three environments, transparent or coloured background, snapshot to PNG.

**Competitions & Clubs**

- Every competition of the game with its teams, grouped by country, international ones by confederation.
- **Per competition:** logo, sleeve badge, ball, scoreboard and corner flag (picked from the ones installed on your Sider), with previews. The ball also opens in 3D.
- **Per team:** stadium, crest, full and short name, coach (with photo), up to 3 rivals, team colours and the colours of every kit.
- **Reset** brings the original back; share your choices as a `.kcpack` file.
- Shows each competition's game id and its Sider id. League cups and play-offs of the world leagues are named after their league.

**Referees**

- One referee set per competition, with five kits (up to nine for the Euro and the AFC Champions League).
- Shows the kits the game already has and imports any referee kit folder.
- Finds the referee kit folders you install in `content\referee` by itself and files them under their league (by folder name, Sider ids and the league's regional association). Folders that fit nowhere go to **Others**, and **General › Game kits › Kits folder** assigns any folder to a competition by hand.

**Adboards**

- Every adboard of the game and of your installed packs, grouped by country, with a preview. The ones you made have a yellow border.
- **New adboard** for a competition or a club: **Static** (grouped, symmetric or all different panels), **Static with animations** or **Video**, with or without a central board.
- Pictures and texts in layers on every panel, PNG templates at the exact size, and the carpets on the grass beside the goals.
- **Delete** also removes adboards installed by packs. It cannot be undone.
- Needs ffmpeg, which the tab can download for you. The 4 board models new adboards are built from come inside the app.

**Teams and export**

- Reads every team of the game (1,000+), shows their current kits and lets you edit the in-game kit.
- The sidebar groups series and regional divisions; **Settings › Preload thumbnails** draws a country's kit thumbnails in advance, in the background.
- **Bulk generation:** pick many teams, choose templates (45 included, plus your own) and create all their kits with each team's colours.
- **Competition kits:** a kit can be used only in one competition. **Check kits** (Settings → Export) finds broken kit-server folders.
- Exports to the kit-server with versions, restore original, zip export and 512 to 4096 px textures.
- Warns you when a team comes from a pack whose kits the Sider kit-server will disable.
- **Templates library.** Kits → Templates has one row per brand with a 3D gallery of your saved templates and PNG kit textures. Ctrl+click to select several and set their brand at once; brand variants (`adidas_trefoil`, `nikev2`…) group under one brand.
- **Kit versions.** Kits with an `x` in their folder name (`p1x1`, `p1x2`…) show as versions of their main kit, with a **V** button on the cards and **V2**, **V3** tabs in the editor.
- **Share kits with `.kitlab` files.** One file carries the layers, colours, fabrics, numbers, names, crest, brand and images, for one kit, several kits or templates. Import it on any team, or drop it on the window.

**Corner flags**

- The flags of the `Stadium_CornerFlag` pack and your own, grouped by country and competition, clubs by division.
- Layers, emblem, designs, four shapes, stitching, fabric, pole and cap colours, with a waving 3D preview.
- **Copy a flag** from another club or competition and give it to the club you choose.
- A club can have its own flag and use the competition's flag in a given competition.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/recent.png" alt="Recent Kits: the teams you saved last, with a turning 3D preview"></td>
    <td width="50%"><img src="docs/screenshots/teams.png" alt="Every team of the game, with their kits"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/editor-3d.png" alt="The editor with a live 3D preview"></td>
    <td width="50%"><img src="docs/screenshots/editor-texture.png" alt="The 2D texture view"></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/designs.png" alt="The Designs menu with 3D previews"></td>
  </tr>
</table>

## How to use

1. Download `PES-KitLab-<version>-portable.exe` from the [latest release](https://github.com/bacoinz/PES-KitLab/releases/latest) and put it in a folder you can write to. Your data goes in a `KitCreatorData` folder next to it.
2. Open it and point it to your game folder.
3. Pick a team, press **Criar kits** (or **Editar kit do jogo**) and design.
4. Press **Exportar alterações**. The app writes the kits to Sider's kit-server (`SiderAddons\content\kits`) and adds its own section at the end of `map.txt`.
5. Press **ABRIR JOGO**.

For competitions, open the **Competitions & Clubs** tab, pick a competition or a team and change what you want: each choice is applied to the game's Sider folders as you make it.

For adboards, open the **Adboards** tab, press **New adboard**, pick who it is for and press **Save to the game**.

### Optional: the asset packs (brands, graphics, patterns)

The portable exe starts with an empty library. The [v0.6.0 release](https://github.com/bacoinz/PES-KitLab/releases/tag/v0.6.0) has four optional zips with about 1,400 ready-to-use files: 792 brand logos, graphics and 1,393 patterns.

1. Download the `PES-KitLab-assets-*.zip` files you want from the [v0.6.0 release](https://github.com/bacoinz/PES-KitLab/releases/tag/v0.6.0). Each one works on its own.
2. Extract them into the folder where the exe is, so the `KitCreatorData` folder merges with yours. Nothing is overwritten.
3. Open PES KitLab. The files appear in the `Brands`, `Graphics` and `Patterns` folders of the library (Library tab, or Add layer → Pattern / Designs).

| Zip | Contents | Size |
|---|---|---|
| `assets-1-brands-graphics` | Brands and Graphics | 19 MB |
| `assets-2-patterns-teams` | Patterns / Teams | 502 MB |
| `assets-3-patterns-a` | Geometric, Abstract, Brands, Nature, Grunge | 452 MB |
| `assets-4-patterns-b` | The other pattern categories | 407 MB |

> [!IMPORTANT]
> Teams created by a **FL26 Mod Studio** pack generated with "Kits you can edit in the game" have no licensed kit, so Sider's `kits.lua` turns the kit-server off for them ("team is unlicensed"). Generate the pack without that option. PES KitLab shows a warning for these teams.

To go back to the original kits, use "Restore original" in the team's versions. It deletes only what PES KitLab created.

## Compatible Sider modules and livecpk

PES KitLab works with these modules of your `sider.ini`. Each feature needs only its own module.

| Lua module | Used for |
|---|---|
| `common\kits.lua` | Team kits and competition kits (kit-server) |
| `common\referee.lua` | Referee kits |
| `common\stadiums.lua` | Each team's stadium |
| `common\scoreboards.lua` | Each competition's scoreboard |
| `common\omb.lua` | Each competition's ball and the 3D ball viewer |
| `common\SleeveBadge.lua` | Each competition's sleeve badge |
| `Stadium_CornerFlag.lua` | The corner flags of the pack |
| `KitCreator_CornerFlag.lua` | Your corner flags (written and added to `sider.ini` by the app) |

| livecpk (`cpk.root`) | Used for |
|---|---|
| `.\livecpk\KitCreator` | What the app writes, such as adboards (added by the app) |
| Adboard packs (for example `.\livecpk\Adboard_FL26`) | Listed in the Adboards tab; not needed to create new adboards |
| `.\content\Stadium_CornerFlag` | The corner flag pack |

The other `cpk.root` entries are read too, so the app sees the game files as your game does.

## Build from source

You need Node 22+, Rust (stable, MSVC toolchain) and the Tauri 2 prerequisites for Windows (WebView2).

```bash
cd app-tauri
npm install
npx tsc --noEmit                      # typecheck
npm run test:rust                     # Rust tests (they read the real game, read-only)
npx tauri build --no-bundle  # exe in src-tauri/target/release/
npm run dist                          # bump the patch version and copy a portable exe to dist-portable/
```

## How it works

| Part | What it uses |
|---|---|
| App shell and game access | **Tauri 2 + Rust** (CPK / CRILAYLA, FTEX, FMDL, kit-server files) |
| Texture compositor | **WebGL2** (one pass per layer, masks, 16 blend modes), runs in about 5 ms per change |
| 3D view | **three.js** with GLB models exported from the Comet template |
| Interface | **React + TypeScript + Vite**, zustand |
| Texture encoding | **BC7 / DXT** with `intel_tex_2`, in parallel with `rayon` |

The 2D texture is the source of truth and the 3D view only wraps it, so what you see is what the game gets.

```
app-tauri/src-tauri/   Rust core: game files (cpk, tex, fmdl), teams, kit-server, export
app-tauri/src/         compositor/ (2D), three/ (3D), model/ (kit data, templates), ui/
app-tauri/scripts/     Blender script that exports the 3D models
app-tauri/public/      3D models, 2D template, logo
docs/                  Design notes and screenshots
```

## Credits

- 3D models exported from the **CometKITpreviewer** Blender template.
- Works with [Sider](https://github.com/juce/sider) and its kit-server by juce.
- Texture decoding by [`texture2ddecoder`](https://crates.io/crates/texture2ddecoder) and encoding by [`intel_tex_2`](https://crates.io/crates/intel_tex_2).
- PES KitLab is an independent fan tool, not affiliated with Konami or any club. Club names and crests shown in the screenshots belong to their owners.

If it saves you time, you can [buy me a coffee on Ko-fi](https://ko-fi.com/bacoinz).

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md). Free of charge, you can use it, change it and share your kits:
- for yourself, your community or your save files;
- for a school or a non-profit.

Selling the app, or selling access to it, is not allowed. For anything commercial, ask the author.
