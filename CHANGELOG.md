# Changelog

All notable changes to PES KitLab. Newest first. Format based on [Keep a Changelog](https://keepachangelog.com/).

## [0.7.10] - 2026-12-23
### Added
- **Error report**: every red error message now has an **Error report** button. It opens a report (version, system, game, the error and the recent errors of the session) that can be copied, saved to a file, sent on the Discord or turned into a GitHub issue with one click. The issue link is cut to a length Windows can open; the full report is copied to the clipboard to paste.
- Crash report: if the app crashes, freezes or is killed, the next start opens the same report (with the panic and backtrace when there is one, and the session log) so it can be sent.
### Changed
- Error messages from the app (about 180: adboards, textures, packs, scoreboards, kitlab files, updates…) now show in the language chosen in Settings (English, Spanish, French, German, Italian).
- The app language now follows the operating system on first start (English when the system language is not available). The choice in Settings still overrides it.
### Fixed
- Adboards: saving no longer fails with "the model ... has no recognised boards" when a pack or an older copy of the model is of another kind: every copy of the model is tried in priority order, ending with the one inside the app. If the models inside the app cannot be unpacked, the error now says why.
- World mismatch pop-up no longer freezes or closes the app when there are hundreds of teams: kit thumbnails load one at a time and only when visible.

## [0.7.9] - 2026-12-21
### Fixed
- First start no longer freezes the PC: indexing the game's CPK packs (the first time a game folder is opened) held every pack's table in memory at once, several GB on a full game, and the computer became unresponsive. The tables are now read row by row and the packs are not kept open.
- Adboards: saving a new adboard no longer fails with "sem ficheiros XML" when the adboard pack is not installed. The four base models (loop, sides, rows, tiers) now come inside the app (the exe grows about 18 MB). The pack's own files are still used when installed.

## [0.7.8] - 2026-12-21
### Added
- Image and pattern layers on the shirt: new **Collar** chip in **Show on and mirrors** puts the image / pattern on the collar band too (size, rotation and offset work as on the shirt).
- Custom patterns: **Mode** now has **Pattern - Tile** (renamed from "Pattern (tile)"), **Repeat horizontally** (one row) and **Repeat vertically** (one column).

## [0.7.7] - 2026-12-20
### Changed
- **Recent Kits**: the kit picker now shows each main kit with its versions (V2, V3, Alt) beside it, like the editor tabs, and the two 3D views start on the main and alternative kits.
### Fixed
- English clubs (Arsenal, Chelsea, Man City…): after exporting a team, its kits (and any 4th kit you added) lost names and numbers in game. These clubs share league number sets (`EPL_*`) instead of having their own files, and the export did not look for them; it now copies the club's set into each kit.

## [0.7.6] - 2026-12-19
### Added
- Kit folders named `p1-alt` (also `p2-alt`, `g1-alt`…) are read and written like `p1x1`: they are an extra version of their kit (tab **Alt**), listed after the main kits and the numbered versions, and take the free third place when a team only has p1 and p2.

## [0.7.5] - 2026-12-19
### Added
- **Referee kits**: the referee kit folders you install in `content\referee` are found by looking at the folder each time, so new packs need no update of the app. Each one is filed in the league its name belongs to (by the ids of `map_competitions.txt`, by the start of the competition name, or by the country in its name). A regional league also shows the kits of its association's folder when its name does not start with it (the first division of AF Porto, "Hyundai Liga Pro", and the one of AF Lisboa, "1ª Divisão SABSEG", use the folders `AF Porto` / `AF Lisboa`). Folders that fit no competition are listed in a new category, **Others**.
- Referee kits › **General**: new **Game kits › Kits folder** choice assigns any folder of `content\referee` to a competition by hand (**Automatic** keeps looking by name and ids). It is saved in `referee_assign.json` in the app data.
- Competitions & Clubs: the header shows the Sider id after the game id ("ID 14 · ID Sider 22").
- Settings, General: **Preload thumbnails** with a country dropdown draws and caches the kit thumbnails of that country (with an x/y counter), so the Teams list shows them at once. It goes on in the background when you leave Settings. "Updates" is now always the last item of General.
- Teams sidebar: leagues named "<Name> - <series>" collapse under one entry, and the many regional leagues of the 5th and 6th divisions are grouped under **5th division** / **6th division**.

### Changed
- Recolouring an imported kit now replaces the chosen colour fully and keeps only the shading of the pixel, and two close tones (two greys) no longer blend into each other. More colours are detected per part, and the sleeves are recognised before the shorts and socks.

### Fixed
- Numbers tab, PC fonts: on kits whose original number or name file has glyphs that touch (or split in pieces), the glyph boxes were not found and the fixed grid was used, so the font came out huge with the bottom of the number cut, and name letters overlapped. The boxes are now fitted to the expected glyph count (touching glyphs split, fragments merged) before the grid is used.
- Competition names with spaces in `map_competitions.txt` are no longer read as a group called "Liga" or "AF".
- Competitions & Clubs: the league cups and play-offs of the world leagues are named after their league ("Taça da Liga · Hyundai Liga Pro", "… · Play-off de subida") and sit in its country instead of "Outras competições"; the league cups of the referee sets are named the same way instead of all being "Taça da Liga".
- Teams sidebar: a country with a single division now lists that division under it, and clubs of countries with no league of their own go to "Other teams" under their continent.
- Teams list: after importing a new world, some teams showed the kit of another team (e.g. UD Oliveirense with another club's kit). The cached thumbnail was reused when the new kit file had the same size and date as the old one; the file's path is now part of the check.

## [0.7.4] - 2026-12-18
### Fixed
- Competitions & Clubs: competition names (cups, super cups, national leagues, "UEFA/AFC… + name", "League (Country)") are now translated into English, Spanish, French, German and Italian; they stayed in Portuguese. Also fixed the French / German / Italian texture messages being shifted by one.

## [0.7.3] - 2026-12-16
### Changed
- Kits created in the app (not on top of a game kit) show **Default** instead of **Keep the game ones** for numbers and name, and use the app's own set, both in the preview and in the game. To use a team's numbers on them, pick **Files (FTEX) / from the game**.

## [0.7.2] - 2026-12-16
### Fixed
- A `.kitlab` now carries the numbers and name of kits set to **Keep the game ones** or **Recolour the game ones**, so they arrive on the importing side instead of the target team's ones. Export the file again to get them.
- Kit versions (V2, V3…) take the number textures of their own kit, not of the home kit.

## [0.7.1] - 2026-12-16
### Fixed
- Importing a `.kitlab` with a kit version (V2, V3…) no longer fails with "unknown kit slot".

## [0.7.0] - 2026-12-16
### Added
- **Corner Flags** tab: the flags of the `Stadium_CornerFlag` pack and your own, grouped by country and competition, with clubs listed by division. One card per club or competition with all its flags.
- **New flag**: choose Club or Competition, then which one. It starts in the club's main colour (white for competitions) with the emblem on.
- Flag editor in its own **Editor** tab, with **General options** and **Layers**: emblem (size, offset, rotation, outline), pole sleeve, stitching, fabric, creases, **Shape** (rectangular, square, two triangles), stripes, checks, shapes and crosses, **Waving** 3D preview and **Flat** view, pole and cap colours.
- A club flag shows in the club's home matches, in all competitions or only the chosen ones.
- **Competitions & Clubs**: a **Corner Flag** picker for each competition and each club. A club can use the competition's flag in that competition and its own everywhere else.
- In the flag editor, **General options**: **Copy a flag…** opens a picker with every flag's picture, and the flag's club can be changed there.
- Your flags are served by their own Sider module (`KitCreator_CornerFlag.lua`, `content\KitCreator_CornerFlag`); the pack is never changed.
### Fixed
- DXT3 textures with FTEX format code 3 (used by some flags) are now read.

## [0.6.169] - 2026-12-16
### Added
- **Competitions & Clubs**: a **3D** button next to the ball opens it in a viewer. Drag to turn it, or flick it to keep it spinning.

## [0.6.168] - 2026-12-16
### Changed
- The "Competitions" tab is now called "Competitions & Clubs".
- In a competition, the logo, sleeve badge, ball, generic adboard and scoreboard sections are always visible (no longer collapsible), with the scoreboard on its own row.

## [0.6.167] - 2026-12-16
### Changed
- The Editor tab is only in the menu while an editor is open: it appears next to Kits and stays until you close it with its X (with a confirmation if there are unsaved edits).
- Adboards now open in their own Editor tab, to the right of Adboards, so you can switch tabs and come back without losing the work. The "Close" button is now the same X as the kit editor's.
- The "Adboard" tab is now called "Adboards".
- Scoreboards editor (beta builds): same Editor tab and X.
### Removed
- The old Scoreboards screen.

## [0.6.166] - 2026-12-15
### Fixed
- Numbers and names drawn with a PC font on teams whose name texture is half size (1024x256) now come out right, also in the number set previews.
- Teams whose kit-server folder only has player kits now show the game's goalkeeper kits, and exporting the set keeps them. Projects saved before get them added when opened.
- Clubs added with Misc. Editor / MEGA EDITOR (`FLOTPE\<id>_<name>` folders) are listed under their country instead of a league called "FLOTPE".
- Development: the UI test runner only stops its own test build, never a copy of the app that is already open.

## [0.6.165] - 2026-12-14
### Changed
- New adboards no longer depend on the installed packs: the first time the Adboards tab opens, the app keeps a copy of the 4 models it builds from (`KitCreatorData\ab_models`, about 25 MB). Deleting those adboards takes nothing away.

## [0.6.164] - 2026-12-14
### Added
- **Delete adboard**: adboards installed by packs can now be deleted too (trash button on the card, or **Delete** in the editor), with their video, board models and match rules. It cannot be undone. Textures other adboards use are kept.
- Carpets: **Horizontal size** and **Vertical size** for each picture or text.
### Changed
- Adboards you create also show under their country, not only under **My adboards**, with a yellow border.
- Exporting an adboard PNG (templates, panels, carpets) opens the folder it was saved in.
- **Import .kitlab** moved from the top bar to the bottom of the Kits sidebar.

## [0.6.163] - 2026-12-14
### Changed
- Adboard preview: the grass is wider behind the goals, so the carpets lie on it with some margin, and both goals are drawn.
- The pitch preview grows with the window, and the adboards with it.

## [0.6.162] - 2026-12-14
### Added
- Carpets in the adboard editor: a *Carpets* category lists the carpets on the grass beside the goals, with the same layer tools as the adboard panels (pictures, text, colours, outline), PNG import and export, a *Transparent background* option and *Back to the original*.
- Empty carpet places can be filled with a new carpet, and the carpets are drawn on the pitch preview.
- Edited carpets are written to a texture folder of the app's own; the textures of the base pattern are not touched.

## [0.6.161] - 2026-12-14
### Changed
- The model of an installed video adboard can be changed, in case it was recognised wrongly; the choice is remembered.
- The central board can be switched on or off on every video model, installed adboards included.
- The 7-row and 3-row models are now named by their layout, with the 7-row one marked *(less common)*.

## [0.6.160] - 2026-12-14
### Added
- Video adboards: two more models, **Brasileirão** (7 rows, centre included, as in `bra_seriea` and `bra_serieb`) and **World Cup** (3 rows, centre at the bottom, as in `fifa_worldcup`), with their exact boards in the preview and in the PNG template.
- On the 6-panel model the central board can show the two unused bottom panels of the video, labelled **CENTRE SEPARATOR (OPTIONAL)** in the template.

## [0.6.159] - 2026-12-14
### Changed
- The adboard editor's preview plays the whole video instead of only its first 120 seconds.

## [0.6.158] - 2026-12-14
### Added
- A **Join the Discord** button in Settings, and thin separators that group the top tabs.
- **Adboard** tab: the LED adboards of the game and of installed packs, grouped by the country of the competition or home team, with a preview of each.
- **New adboard**: for a competition or a club, with or without a central board, as **Video**, **Static** or **Static with animations**.
- **Static** adboards, three arrangements: **Grouped** (each position of the touchline and goals is put in one of your groups), **Symmetric** (the touchline mirrors about the middle and both goals mirror each other) or **All different**, chosen in **General options**. In **Grouped**, clicking a position again takes it out of the group. Adding or deleting a panel makes the others on that side narrower or wider. Categories can be collapsed, every panel can be renamed, and optional separators follow the panel edges.
- Each panel has a background colour, pictures (file, link, library or Ctrl+V) and texts, as separate layers with preview, show/hide, colour, outline, size, position and rotation. Panels can be exported and imported one by one or as one general template.
- **Static with animations**: several pictures per panel, with one duration, slide direction and transition time for the whole adboard. Static and animated can be switched in **General options**.
- **Video** adboards: one video layer, two models (the same all round the stadium, or different touchline and goals), a PNG template at the exact size of the video, import and export.
- The Botafogo model is previewed and templated with its real boards (20 on the touchline plus the fixed central one, 12 plus 2 short ones behind each goal). The video preview sits over the pitch, both models can have a central board with its own video or picture, and on the Botafogo one it can also be removed. The corner boards behind each goal are now shown and filled (13 places per goal). Adboard cards show the competition or club logo and name, competitions first (divisions, then cups) and clubs below in their own section; the new-adboard list is ordered the same way, international competitions first. Play-offs now sit under their country. A **Remove selection outline** box hides the yellow outline on static adboards. Previews no longer pick up a line of the row below or blank while the video is scrubbed. In **Competitions**, a competition has a **Generic adboard** and each club an **Adboard** of its own for home games, which wins over the generic one; **Back to the competition's adboard** undoes it. Without ffmpeg, the Adboard tab offers to **download and install** it (about 114 MB, pinned official build, checked before use); **Settings → General** can reinstall or uninstall it. All beta texts and the PNG template labels are translated into the app's languages.
- Preview: the stadium from above, each side in a line at its real proportion, the video passing underneath (can be hidden) and a player.
- **Save to the game** writes to `livecpk\KitCreator` (packs are not changed). It needs the adboard pack (board models) and **Settings → General → ffmpeg.exe**.

Not included yet: preview backgrounds from in-game screenshots, and the carpet ads on the grass beside the goals.

## [0.6.157] - 2026-12-13
### Changed
- **Save 3D previews as PNG**: the previews now show the name, number (the editor's sample ones) and the competition badge. The .kitlab and the PNGs are saved together in a folder named after the team, created where you choose to save.

## [0.6.156] - 2026-12-13
### Added
- **Export .kitlab**: new **Save 3D previews as PNG** option. For each kit it saves 3 PNGs (shirt front `1_1`, shirt back `1_2`, whole kit `1_3`; kit 2 is `2_1`…; goalkeepers `g1_1`…) into a `<file> previews` folder next to the .kitlab. Kit versions are left out.

## [0.6.155] - 2026-12-13
### Added
- **PNG textures in Templates**: **Edit** opens a texture in the editor to add layers on top; **Save** keeps the layered version on the same card (the .png file is not changed). The ⋯ menu can now **Rename…**, **Export .png** and **Delete…**.
- Clicking a texture now selects it (green outline), as Ctrl+click does.

## [0.6.154] - 2026-12-12
### Changed
- **Third kit in game**: with no p3 in the app, a version kit (p1x1) is now the third one; the copy of your first kit is used only when there is none. Import the team again to apply it.

## [0.6.153] - 2026-12-12
### Fixed
- **Third kit in game**: a team the game has no third kit for now shows a copy of your first kit as the third one, never another team's or a generic one. The game always offers three, so the two-kit override of 0.6.150 and 0.6.152 was removed. Import the team again to apply it.

## [0.6.152] - 2026-12-12
### Fixed
- **Two kits in game**: a team with no third kit in the app shows only two player kits again. The `UniColor.bin` the app writes now has the same header as the game's own. No third kit is filled in. Import the team again and restart the game.

## [0.6.151] - 2026-12-12
### Fixed
- **Third kit in game**: a team with fewer than three player kits in the app gets the missing ones filled again (the team's original kit-server kit, else a copy of your first kit). The two-kit override of 0.6.150 did not work in game and was removed.

## [0.6.150] - 2026-12-12
### Added
- **Team menu (⋯) → Open folder in Sider**: opens the team's kit-server folder inside the game's Sider.

### Changed
- **Export to Sider** is now **Export Sider version** (it saves to a folder, not to the game).

## [0.6.149] - 2026-12-12
### Fixed
- **Import into game** with teams selected now imports all of them that have kits made in the app, even without new changes.
- **order.ini**: the main kits come first (p1, p2, p3, p4) and the versions after them (p1x1, p1x2, p2x1). Import the team again to apply it.

## [0.6.148] - 2026-12-12
### Added
- **Team filter → Created kits**: lists only the teams whose kits you made in the app. **Only with kits** is now **With kits**.

## [0.6.147] - 2026-12-12
### Fixed
- **Third kit in game**: a team with fewer than three player kits in the app no longer shows a random kit of the game as the third one. Missing slots keep the team's original Sider kit-server kit; if there is none and the game has no kit of its own there, a copy of your first kit is used. Export the team again to apply it.

## [0.6.146] - 2026-12-12
### Added
- **Export .kitlab → Export as template (no crest or sponsors)**: a tick in the export dialog that keeps only the design, the brand (chest, sleeves, shorts and socks) and the numbers / name with their `.ftex` file; the crest, sponsors and other sleeve badges stay out (the file name gets ` (template)`).
- **Editor → General, reorganised**: the sections no longer fold. **Starting point** comes first, with an **Origin** menu: **Made in the app** (layers from scratch), **Game kit** (edit the kit the team already has in the game), **Import external file…** (a kit texture, or one kit of a `.kitlab` file), **Copy from another kit in the app…** (search a team and pick one of its kits, made in the app or from the game, with 3D previews, or a template; optionally with its numbers and name) and **Copy from the same team…** (3D previews of the team's other kits, optionally with inverted colours). Under it sit **Save as template…** and a red **Start from scratch**, then the kit colours, the competition and **Copy to all kits**. **Share** has **Export .kitlab…** and **Export texture .png**, and the reference image comes last. The old templates and **Generate** sections are gone.
- **Save as template…** asks for the name and the **brand** (guessed from the kit's brand logo), so the template lands in its brand's row in Kits → Templates.
- **Kits → Templates** is now a single **Templates** item (no sub-items) that opens every row at once. The PNG kit textures of `KitCreatorData\templates` show there as their own rows, with 3D previews and **Open folder**. The **Fitted** and **Chest number** new-kit options moved to the **Default templates** row.
- Removed the **Templates** card from Settings and the **Shirt templates** / **Texture templates (PNG)** folders from the Library (all of it is in Kits → Templates now).
- **Kits → Templates**: a new **Templates** category in the Kits sidebar, under **Recent kits**. **Default templates** (the ones in Settings → Templates) come first, then one row per brand, each with the brand's logo and a large 3D gallery of its saved templates that scrolls sideways. Brands come from the library's `Brands` folder (`adidas.png`, `adidas_2.png`, `adidas_2026_3d.png`… are one brand). Each template has a brand tag (**Brand…** in its menu); templates saved before this get the brand of the brand logo they use. **Show brands without templates** lists every brand.
- **Create new template** on each brand row, in the Templates toolbar and next to **Select all** in the team list: it asks for the brand and a name and opens a new kit with that brand's logo in the editor.
- **.kitlab of templates**: **Export .kitlab…** on a brand row, in the Templates toolbar (every brand) or in a template's menu. Templates are picked in the export dialog. When you import such a file, the dialog offers **As templates** (keeping each template's name and brand, or a brand you pick) or **Into a team**.
- **.kitlab with several kits**: **Export .kitlab** opens a dialog to tick which kits of the team go into the file; they all end up in one `.kitlab` (images they share are stored once). Files from earlier versions (one kit) still open.
- **Import .kitlab** button in the top bar, next to **Open game**, and drag and drop: drop a `.kitlab` anywhere on the window. The dialog picks the team, which kits of the file to bring and the kit slot of each one, plus the crest / brand / sponsors options. The kits become a **new version** of the team (**Versions**, with its other kits), named as you choose; the game only changes when you activate it, and earlier imports stay there to edit or activate. The **Import .kitlab** items on the team cards and in the editor do the same, with that team already chosen.

### Changed
- **Previews are 3D**: the kit previews of the team cards, drafts, Recent kits, templates, PNG textures and Export .kitlab now show the shirt on the game's 3D model instead of the flat 2D texture.
- **General tab**: **Start kit from scratch** is now at the bottom of the sidebar, with a new **Delete this kit** button (red outline, trash icon) before it. The **Origin** dropdown is a normal dropdown as wide as the competition one. The thumbnail size slider starts a bit bigger by default.
- **Captain tab**: the armband shows in the 3D view while that tab is open, and goes back to what the **Armband** option says when you leave it.
- **Team cards**: while a kit's thumbnail loads, a spinner shows instead of the slot name (`p1`, `p2`…).
- **Brand list**: brands named after another one (`adidas_trefoil`, `adidas_yeezy`, `puma_neymar`…) now join the original brand (`adidas`, `puma`) in the brand pickers and in the Templates rows. Brand files with a version tag (`v2`, `v3`…, before or after the name, or glued to it like `nikev2`) count as the same brand too. Templates already tagged with such a name show under the original brand.
- **Template previews are cached**: the 3D thumbnails of the saved templates, the default templates and the PNG textures are kept in `KitCreatorData\thumbs`, so they show at once instead of being drawn again each time (a template is drawn again when it changes).
- **Select several templates**: Ctrl+click templates and PNG textures to select them (green outline, **N selected** button in the toolbar clears, Esc too); **⋯ → Brand…** on one of them sets the brand of all the selected ones.
- **Template ⋯ menu**: the menu on a template card is no longer cut off by the row (the page was clipping it).
- **PNG textures in Templates**: PNG kit textures no longer sit in a separate "PNG textures" category. Each has a **⋯ → Brand…** menu and shows in its brand's row (or in **No brand**). **Open folder** moved to the toolbar.
- **Kit versions in previews**: team cards and Recent kits no longer list the versions (`p1x1`, `p1x2`…) as separate kits. A kit that has versions shows a small **V** button at the bottom right of its preview; click it to show the versions next to it, click again to hide them.
- **Kit versions in the editor**: the kits with an `x` in their folder name (`p1x1`, `p1x2`, `p6x1`…) are versions of a kit. They sit right after their main kit as small **V2**, **V3**… tabs without a colour, and each main kit has a **+** at the end of its group that adds a new version with the whole kit copied into it. The kit order (and the order files written on export) now puts a version right after its main kit. **Equipment 5, 6, 7…** are now called **Kit 5, 6, 7…**.
- **Start-up waits for the 3D previews**: the start screen stays ("Preparing the 3D previews…") until the thumbnails of the Recent kits are ready, so that screen opens complete. The first start draws them (it can take a while with many drafts, at most two minutes); the next ones read them from the cache.
- **Thumbnail cache**: the 3D kit thumbnails of the team cards and of the drafts are kept in `KitCreatorData\thumbs` (256×288 WebP files, about 10 KB each), cropped to the shirt so it fills the kit square, so the next start shows them at once instead of drawing them again. A thumbnail is drawn again when its kit file, the game's CPK, the draft's save time or the collar changes.
- **Team cards with a draft**: the whole card has a yellow border (changes not imported yet) or a blue one (already in the game) instead of a yellow box around each kit, and the button is now **Edit** in the same colour. In **Recent kits** the borders stay as before (the selected card is green), the **Edit** button is green and sits to the right of the ↗ button, and the cards and kits are a little bigger.
- **Goalkeeper kits** show a glove in the bottom-left corner of their thumbnail. In **Recent kits** the team crest sits behind the two 3D viewers at 20% opacity. **Export .kitlab**, the "Different world" window and the thumbnail stored with each new exported version show the kits in 3D. The flat 2D thumbnails are gone: a spinner shows until the 3D one is ready (versions exported before keep their old thumbnail).
- **Team thumbnails are 3D**: the kit cards in Teams and the thumbnails saved with drafts (editor and Bulk) show the shirt on the game model, seen from the front, larger and brighter, instead of the flat collage. Drafts saved before are redrawn in 3D when their card shows (the draft file is not touched).

### Fixed
- **Chest number on game kits**: editing a kit taken from the game no longer turns on the chest number for club teams (it comes from the game's kit settings); it stays for national teams only.
- **Kit-server folders with missing kits**: a team folder whose `order.ini` / `gk_order.ini` starts with a BOM lost its first kit (p1, g1), a list entry like `p6x 1` (a space) lost the kit on disk named `p6x1`, and kit folders missing from the order files (`p1x1`, `p6x1`…) were not shown. All the kit folders of a team are now read (Sporting CP B went from 10 to 13 kits), in the cards and in the editor. Drafts made before keep the kits they had.
- **Large worlds (5000+ teams)**: the app no longer freezes at start-up. Teams load in parallel, and the start-up check of stored kits against the game's teams (and the "Different world" pop-up) uses a one-off name index instead of re-normalising every team name for every kit and folder.
- **.kitlab** files made with this version were refused on import as "made in a newer version of PES KitLab" (the check used an old kit format number).

### Scoreboards (beta build only, not in the public exe)
- **Scoreboards editor, undo / redo and history** like the kit editor (buttons, history panel, Ctrl+Z / Ctrl+Y), covering layer switches, options, background and image imports. Undoing an import puts the pack files back (last 20 imports).
- **Scoreboards editor, PNG download per layer and sub-layer**: only the pieces that layer draws, cropped to their content (downloading **Panel** gives the panel, not the whole sheet); importing puts each one back in its place.
- **Export PSD…**: the screen as shown, with one layer folder per app layer and each piece in its place. **Import PNGs / PSD…** reads it back and writes only the layers that changed. Pixels are the pack's own (without the tint the game applies); scaled pieces are resampled.
- **Clock** has two sub-layers: **Digits** and **Stoppage time**.
- **In-game extras** screen in the Scoreboards editor (and in the old tab's game scenarios): messages and notices (game speed, chat, tactic message, pause notice, co-op name plate), game plan and set pieces, quick and large substitutions, match introduction and player card, the three-button menu, and the English penalty scoreboard. There are no game screenshots for these, so their positions are approximate; the quick substitution and taker selection screens are mostly guides, because the game fills them in code.
- **New Scoreboards tab** (the previous one is now **Scoreboards (old)**): same layout as the Kits tab, with a tree of groups (My packs, International national teams, International clubs, countries with flags) and a grid of scoreboard packs. **Edit** opens an editor laid out like the kit editor: the game screens are tabs, every screen element is a layer with its sub-layers (cards, stoppage time, aggregate score, TV logo…) and the **Background** can be the game image or a solid colour.
- **Scoreboard animations**: switching a layer or sub-layer on or off plays the entrance or exit animation of the game, where the scene has one.
- **Layer images as PNGs**: **Download PNGs…** saves every pack image a layer can draw as a loose PNG (plus `manifest.json`), **Import PNGs…** puts the edited ones back (same size). The game's packs are never written: the first import makes your own copy (`KitCreator_<name>`).
- **Unused images…** lists the pack images none of the screens uses (list for the World Cup pack in `docs/scoreboard-imagens-nao-usadas.md`).
- **Scoreboards tab, game scenarios**: the team names and scores of the live scoreboard use the regular font weight, not bold.
- **Scoreboards tab, game scenarios, fourth pass**: the TV logo (ESPN) now shows on the live scoreboard (it hangs far to the right of the clock, outside the part of the scene that was drawn; the state of the **TV logo** group is set to it); the pause menu starts at its first button in every view (scroll with the bar to see the rest); the state choices of each layer have readable names ("Clock and stoppage time", "3 digits", "TV logo (ESPN)", "Number of buttons"…) instead of the game's technical ones.
- **Scoreboards tab, game scenarios, third pass**: the sample texts use the game's font (eFootball Sans, loaded from a copy in `public/fonts` or from the fonts installed on the PC) at the sizes measured on the video frames (rows 28.5 px, titles 43.5 px bold, scores 96 px bold, team names 36 px, plates 25.5 px, line-up header 51 px bold…); the pause menu buttons are always in the game's order (Choose Sides … Main Menu) with a horizontal scrollbar under the row to move along them (no longer a side slider); the guide outlines are left out of the scenarios; the line-up no longer shows the yellow-card marks. The font files are not committed.
- **Scoreboards tab, game scenarios, second pass**: the game plan and the game share one scenario (scoreboard, notices, tactic bubbles, player plates and radar over the game-plan screenshot); the pause menu button row has a **Move** slider and all eight buttons (up to Main Menu) with their labels and icons, aligned with the game; the end-of-game screen has its own five buttons (Highlights, Individual match data, Play Again, Select Team, Main Menu) and left-aligned player names; the line-up substitutes start at the screenshot's text edge; pause menu and results texts are lighter and sized like the game's, and the team titles of the results screen are no longer oversized. (The game keeps its font sizes in code, not in the scoreboard files, so they were matched against the screenshots.)
- **Scoreboards tab, game scenarios**: new **Game scenarios** mode with the in-match screens as the game shows them — Game (scoreboard plus the notice under it: card, goal, substitution, stats), Scoreboard after a goal, Entering the pitch (line-ups, referee card, kick-off card), Pause menu (one view per submenu), Penalties, Final result and Game plan. A screenshot of the game is the backdrop (switch it off or fade it) and the elements of the open pack are drawn over it at the position measured in the game, each one a layer you can switch on and off (notices one at a time, with the state choices of each scene). The TV logo is not part of the pack, and the referee card position is approximate. The screenshots are not committed to the repository.
- **Scoreboards tab, team-colour variants**: the scoreboard server (`scoreboards.lua`) plays a variant of a pack's files when the match matches it: `teams_color\<home colour>\<away colour>`, `lineup_color\<home colour>`, `contrast_names\<LightHome|DarkHome>_<LightAway|DarkAway>` (plus `contrast_color`, `contrast_names_teams` and `flag_teams`), each a mirror of `common\menu`; the colour of a team comes from the game's `team_colors.ini`. New **Variant** selector: lists the variants of a pack, opens them like a normal pack (the rest of the pack supplies the shared images in the preview), and on your own packs **New variant…** creates one from the open file and **Add to variant** copies more files into it.
- **Scoreboards tab, 8-bit masks**: **Replace texture…** now also works on 8-bit (A8) mask textures of your own packs: the mask takes the PNG's transparency, or its brightness when the PNG is fully opaque (export gives white with the mask as transparency, so it round-trips). Colour tools stay on 32-bit textures.
- **Scoreboards tab, drag to edit plates**: on a pack of your own, the selected plate is a box on the texture that you drag to move and pull by its corners or edges to resize (steps of 0.5 px, kept inside the texture). The x1/y1/x2/y2 fields follow the drag; **Apply** writes it, **Reset** undoes it.
- **Scoreboards tab, new and imported scoreboards**: **New…** creates your own scoreboard (`KitCreator_<name>`) as an editable copy of the open pack, and **Import folder…** / **Import .zip…** bring in a scoreboard made by someone else (the pack is found even inside an extra folder level; it must contain `common/menu/general/game2d.bin`). Imported and new packs can be picked in Competitions › Scoreboard.
- **Scoreboards tab, more screens**: sample texts for the game plan banners (plan and formation), game speed, penalty taker selection (header, players, positions, ratings) and the set-piece display.
- **Scoreboards tab, other screens**: the lineup's substitutes list is now left-aligned in cyan with the shirt number, the team name on its bar is dark, and the referee card shows sample names (referee, assistants, fourth official).
- **Scoreboards tab, results screen**: screens whose parts are labelled `frameIn…` / `frameOut…` (the results screen) now open at the end of their entrance animation instead of frame 0, so the stat table and the two crest boxes are on the stage. (The competition-logo slot of that screen is parked outside the stage in every state it has, so it is not filled: the competition logos of the other screens are images of the pack itself.)
- **Scoreboards tab, player photo slots**: the slots where the game shows a player's face (`playerImage`, `avatar`) show a neutral head-and-shoulders silhouette under the same switch. The game's data has no 2D player photos (the faces are 3D renders made in game), so real faces cannot be shown.
- **Scoreboards tab, sample crests**: the screens show the **crests of two teams of the game** (RSC Anderlecht and Aarhus GF when they exist, else the first two) in the boxes where the game puts the home and away crests (pause menu header, kick-off bar, match card, results, penalties, notices), with a **Sample crests and photos** switch. Slots the game fills are now stretched over the box of their guides, which also works for the pause menu icons.
- **Scoreboards tab, sample texts**: the screens can show **sample texts** where the game writes its own (team names, scores, the clock of the pause menu, the ten stat rows, the button labels, card / goal / substitution notices, lineups, penalty and results screens), over the boxes the file marks for them, with a **Sample text** switch. The same name gets the right text per screen ("AND" on the live bar, "RSC Anderlecht" in the pause menu). Only the instances that are visible get text, and a group and its field are counted once.
- **Scoreboards tab, pause menu icons**: the button plates of the complete pause screens now show their icons (side selection, help, game plan, replay, camera settings, system settings, team selection, main menu), in the order the game uses. Each icon comes from the pack's own `matchMenuIcon_*` file; a pack that lacks it (the game then uses its default one) borrows the same icon from another pack. A slot the game fills with its own image can now be filled by the renderer (the visible ones take the images in order).
- **Scoreboards tab, pause menu**: the pause menu pages are shown **complete**, composed like the game does it (the info panel with the title and the league logo, the page rows, and the row of button plates), under "Pause: team stats (full)", "attacking areas", "ball-winning areas", "player stats", "timeline" and "role control". Two fixes behind it: a placement that says "use colour" without colour data now resets the part to opaque white (that is how the game shows a part again after a fade-out), and the default state of button lists is the idle one with five choices.
- **Scoreboards tab, screen previews**: every pack is now shown as the game shows it. The files have readable names ("Scoreboard and in-game notices", "Walk-out, referee and lineups", "Pause menu", "Penalties", icons like "Icon: Replay") and each one lists its **screens** (in-game scoreboard, kick-off and goal bar, card notice, substitution, lineup, referee card, penalty scoreboard, results, the pause-menu pages and its button rows…), drawn from the pack's own files with the real positions: the scenes are Konami AP2 animation data (the format behind the scoreboards), read natively. The game switches the parts of a screen by frame label, so each animated part has a **state** selector (visible, entering, leaving, off…). The thin boxes are the guides of the texts and crests the game fills in; texts, animations and some solid panels are not drawn yet, so the preview is approximate. The old textures-and-plates view is under **Textures and plates**. Checked against all 10,147 scenes of the 3,387 files of the installed packs.
- **Scoreboards tab, editing** (on the `KitCreator_*` copies; the game's own packs stay read-only): pick a plate and change its **rectangle** (x1, y1, x2, y2 in texture pixels, with the box moving live over the texture), see its **main colours** and repaint any of them with a colour picker (the alpha is kept, so anti-aliased edges stay smooth), and edit the **vertices of a shape** (x and y, −1000 to 1000). Edits are written straight into the pack's `.bin` without moving anything else.
- **Scoreboards tab** (between Competitions and Library, first version): opens any scoreboard pack of the game and shows what is inside its `.bin` files (scoreboard, pause menu, lineups, results, licence textures): every texture with the **named plates** (UV rectangles such as `score-plateMain`, `player-plateLarge`, the score digits) drawn over it, and the shapes with their vertex count. **Create editable copy…** copies a pack to `content\scoreboards\KitCreator_<name>` (the game's own packs are never written) so it shows up in Competitions › Scoreboard; there, **Replace texture…** swaps a texture for a PNG of the same size and **Export texture…** saves it as PNG to edit elsewhere. Reads and rewrites the game's AFP files natively (WESYS, LZSS-compressed or stored textures, ARGB pixels, UV and shape tables) and was checked against all 3,387 files of the installed packs.
- **Scoreboards editor, live screen**: layer order is now **TV logo**, **Panel**, **Clock** and **Extras** (aggregate score, cards, card, goal, substitution and stats), followed by the competition emblem.
- **Tactics** moved inside each player (**Left** / **Right**), with **Tactic buttons**, **Arrows** and **Balloon**, plus a **Yellow card** sub-layer. They are drawn by the player plate itself, so they sit where each pack puts them (the separate tactic layers were misplaced).
- Result and referee screens have a background without the game's own panel or texts.
- Menu button and result statistic names turn dark or white depending on what is behind them.
- Layers and sub-layers whose images are empty or missing in a pack are no longer listed.
- Clock, score and aggregate sample texts turn dark or white depending on what is behind them.
- The **TV logo** list (PES / WE) was removed: they were the game's two logo variants and did nothing on most packs.
- **Scoreboards editor, live screen**: everything of the scoreboard now sits inside a collapsible **Scoreboard** layer: panel, clock, stoppage time, aggregate score, cards (home / away), competition emblem, TV logo and the card, goal, substitution and stats notices. Player plates and tactics are folders with **Left** and **Right**.
- Switching a layer or sub-layer plays the game's own animation by itself; the animation lists are gone (only digit counts, card counts and variants keep a list).
- New default background **Game without HUD**: the old capture had the scoreboard, TV logo, plates and radar painted into it, so switching them off seemed to do nothing. The original capture is still available.
- The scoreboard is drawn opaque (not in the game's see-through mode), with a sample clock (two digits of minutes by default) and dark scores.
- Referee card (**Walking onto the pitch**): the panel was not drawn and the texts did not line up with it. It now sits where the game puts it.
- Final result: the panel design was missing. The last image of every pack file lost its name, so it was never drawn; this also affects any other screen that used such an image.
- Card, goal, substitution and stats notices were invisible on most packs (the previous version only fitted packs that place them at the bottom of the screen). They now appear wherever each pack puts them.
- Switching a player plate on also brought back the tactic balloons.
- Aggregate score shows a sample result on packs that have art for it.
- Card, goal, substitution and stats notices never appeared (drawn outside the preview area).
- The screen jumped and flickered when switching layers; changes start sooner (the pack is read once and animation frames are drawn in parallel).
- TV logo and panel can be switched off separately, including packs that paint the logo into the panel image. A competition emblem painted into the panel image can only be removed by editing that PNG.

## [0.6.134] - 2026-12-07
### Added
- **Interface in French, German and Italian**: pick **Français**, **Deutsch** or **Italiano** in **Settings › General** (the app was already available in Portuguese, English and Spanish).
- **Sleeves › Design**: a band along the sleeve line (the shoulder seam with shoulders, the armhole without), with its colour and thickness, and **Hide on the chest** / **Hide on the back**.
- Layers: **Flip horizontally** and **Flip vertically** turn a pattern, picture or design over where it is; **Do not mirror on the back** (patterns and designs, which come out mirrored on the back of the shirt) keeps them the same way round as on the front.
- Guide presets: the **MAIN GUIDELINES** preset comes with the app; a padlock beside each preset in **View** locks its guides in place; guides from a preset are drawn in their own colour (green, **Settings › Preset guide colour**) and applying a preset keeps the guides added by hand; the tags of the built-in preset follow the app language.
- **Settings › Show guide tags** hides the name tags of the guides (texture and 3D).
- **Texture view, guide lines**: **View › Ruler** shows rulers; drag from the top or left ruler to create a guide, drag it to move it, drop it back on the ruler to delete it, right-click it to change its tag, delete it or choose where it shows (**Shirt**, **Sleeves**, **Shorts**, **Socks**, **Collar**, **Captain**, in 2D and 3D). A guide on one sock, shorts leg or sleeve is mirrored on the other one; on the sleeves it also shows at the same place on the long sleeves (and the other way round). **Shirt** is the body only. Guide changes are part of undo / redo and the history. **View › Hide in 3D** keeps them on the texture only. The toolbar shows / hides the guides; **View** also has **Save preset**, the saved guide presets and **Clear guides**. Guides are also drawn on the 3D preview (never into the kit texture). Their colour is set in **Settings**.
- **Texture view, name and numbers**: the sample name and numbers are now also previewed on the texture (not part of the exported kit).
- **Texture view, selection follows the open tab**: Shirt, Shorts and Socks pick only their own layers; **Logos** moves, resizes and rotates logos; **Numbers** moves and resizes the name and numbers; **Armband** moves and resizes the armband picture.
- **Shift while dragging** locks the movement to horizontal, vertical or 45° lines; the angle can be changed in **Settings** (**Shift angle**).
- **Keys 1 to 7** switch between the 3D camera views (can be changed in the keyboard shortcuts of **Settings**).

### Changed
- Text layers: **Outline** (with its colour, width and relief) sits right under **Colour** instead of inside the closed **Finish** group.
- The competition badge list of **Logos** is sorted A to Z.
- **Competitions** changes (logos, sleeve badges, balls, stadiums, scoreboards, team data and imported packs) are now saved in the app only. They are written into the game with **Import to game** in the **Competitions** tab, or in the **Teams** bar with **Include competitions** ticked.
- The competition badge preview is on the right sleeve by default, with each kit's positions for short and long sleeves, even with the sample name and numbers hidden.
- The texture toolbar moved to the top bar, with line icons; the debug brush and eraser were removed.
- **Custom pattern** layers: **Spacing** is now two sliders, **Horizontal spacing** and **Vertical spacing**. Existing kits look the same.
- **Side panels with designs** (collars, patterns, designs, templates, shirt model, fabric textures, numbers): after clicking one, the **arrow keys** move to the next and apply it. **Designs**, **Patterns** and saved templates now stay open after a click (close with **Esc** or ✕); when adding a layer, the following picks swap that new layer.
- Some collars moved to a better category; **Other collars** is now empty and hidden.
- **Collar categories** redone: **Round collar**, **V-neck collar**, **Square collar**, **Collar with flaps**, **Asymmetric collar**, **Slit collar**, **Buttoned collar**, **Laced collar** and **Other collars**. All game collars are now sorted (buttons win over the neckline shape). The collars themselves do not change.

### Fixed
- Left-leg shorts number: the side (X) slider and the drag handle moved the preview number the wrong way; it now follows the game (higher X = further back), measured on in-game ruler kits.
- Logo **Outline** is now a true round band around the logo, like Photoshop's outside stroke: no scalloped edges, double lines or gaps when it is thick.
- The shorts number **Left / right** slider stops at 28: in game, 29 and above wrap round or disappear (measured on ruler kits on both legs).
- The chest number preview is now placed as in the game, measured on national-team ruler kits: a higher **Height** moves it up (it moved down before) and the scale matches; the drag handle follows.
- The shorts number **Down / up** slider goes up to 27 (the game honours values above 15).
- Number sets whose textures are DXT1 (the Mod Studio league kits: Vizela, Leiria, Leixões, Lusitânia, Portimonense, Farense, Chaves…) are decoded with their 1-bit transparency, so the black rectangles around the digits are gone.
- Number set previews with dark digits (e.g. black numbers) are drawn on a light card instead of disappearing on the dark one.
- English clubs (Man United, Arsenal, Chelsea, Liverpool, Leeds, West Ham, Newcastle, Aston Villa, Man City and all other clubs using the league number sets) now show their numbers and names in **Game FTEX files**: the number files are read from each team's game record.
- **Game FTEX files** number sets: country chips group the list by country, sets with identical content are merged into one, and the search matches every team that shares a set.
- Names have a **Position** option: **Above number** or **Below number**; the **Arc** option is hidden when the name is below the number.
- The editor no longer goes blank when the **Sleeves** row is placed over a layer and every layer is then deleted.
- The arrow of an open subgroup in the layer settings (**Position and size**, **Mirrors**, **Finish**…) points down again.
- The editor no longer gets very slow when a layer slider is moved with a pattern, graphic, collar or number set grid open beside it: the grid read its files again on every step (about a thousand file reads in a two second drag).
- Stitching (sleeve seams, layers, cuffs, hems) no longer draws a dark line beside it, very visible at the largest scale: the shadow now only appears with **Relief** 1 or more.
- The app recovers when the graphics card resets (it stayed frozen until restarted): the preview is redrawn and a notice is shown. Saving no longer waits forever for the thumbnails when the graphics card is in trouble.
- **Competitions** no longer shows the old **no image** preview after leaving the tab and coming back to a competition whose badge, logo or other picture was just changed.
- Guides limited to **Shirt** (without **Sleeves**) no longer run over the sleeve caps at the sides of the shirt.
- A sleeve badge given to a competition that had none now shows at once in **Logos** (competition list and 3D preview).
- Left sleeve badge preview defaults now match the ones of the kit's config (X 0, Y 31).
- **Layer list colour**: changing the small colour of a collar layer now changes the layer (it did nothing after its colour had been set inside the layer).

## [0.6.113] - 2026-12-04
### Fixed
- **Saved kits moved their logos and changed the shorts number leg** when opened in 0.6.31 or later: kits saved by 0.5.13 to 0.6.47 went through all the old conversions again, shifting the crest, brand, back sponsors, sleeve badges and shorts and socks logos and swapping the number to the other leg. Kits are now only converted once. Kits already opened and saved with the wrong values keep them.
### Changed
- **Copy to all kits**, logos and sponsors: logos the other kits already have now take this kit's position, size and rotation (their colours only change with the colour box ticked). Missing ones are still added.
- Numbers tab, shorts number **Left / right** now goes from 0 to 31 (was 0 to 14), so the number can be lined up with the crest. The game's own kits already use values up to 20.

## [0.6.107] - 2026-12-04
### Added
- Shirt tab: **Choose the undershirt colour** to set the colour of the long-sleeve undershirt yourself.
- **Competitions tab** (between **Analyzer** and **Library**): every competition of the game with its teams, grouped by country, the international ones by confederation.
  - Per competition: **logo**, **sleeve badge**, **ball** and **scoreboard**, with previews and pickers grouped by country.
  - Per team: **stadium**, **crest**, full and 3-letter **name**, **coach** (search or create one with a photo), up to 3 **rivals**, **team colours** and **Kit colours…** for every kit.
  - Only KitCreator's own sections of the Sider maps and its own copies in `livecpk\KitCreator` are written. Game rows for the same competition are switched off with a `#KC-off ` prefix and come back with **Reset**.
  - **Export pack** / **Import pack** share the choices as a `.kcpack` file.
- **Referee kits**: one set per competition (the world files' leagues and cups included), listed under **Referees** in the Kits tab by category. Sets have five kits (Euro and AFC Champions League can add kits 6 to 9), show the kits the game already has, import any referee kit folder, and export to `content\referee` with their `preview.dds`.
- **Competition badge (preview only)** in the Logos tab: a drop-down picks which badge to preview (every national league and cup, plus the international competitions of the team's confederation); "Left sleeve" / "Right sleeve" switches reveal X and Y sliders (0 to 31), replacing the old "Position of the competition badge (Sider)" list, that write `LeftShort/LeftLong` and `RightShort/RightLong` X and Y to the kit's config.txt. Both sleeves start switched off (no badge in the preview) and only show it once their switch is on; the numbers are the game's (7, 14 and 21 across the arm, 12 to 20 down it), calibrated against in-game captures. The values are the same for both sleeves and for short and long sleeves, and the preview badge is a little bigger and now also shows on long sleeves.
- **Sleeve badge in the preview**: the badge of the kit's competition (or, when it has none, of the competition its team plays in) when it exists in the game's `SleeveBadge` folder, the 3D preview shows it on both sleeves where the kit's `RightShort`/`LeftShort` X and Y put it (calibrated on in-game captures: X runs round the arm with 14 in the middle, Y runs down from the shoulder with about 20 at the cuff). It is part of the name / number preview only, never of the exported texture. The left sleeve's X direction is still a best guess.
- **Copy from another game kit** (General tab → Starting point): search any team or referee set, pick one of its kits (p1, p2…) and its texture, with its collar and other settings, becomes the base of this kit. It reuses a model across competitions (referee sets) or between teams that share a kit and only change the sponsors (B teams). It replaces the Import referee kit / Import folder… section, which is gone.
- **Content-aware fill** for the parts removed from an imported kit, instead of a gradient between the edges: where the picture around a selection is made of straight stripes or hoops (even leaning or tapering ones) they are carried through the selection along their own slope, so they stay straight with no blobs; any other picture is rebuilt from patches of the pixels around it (PatchMatch, coarse to fine, like Photoshop's Content-Aware Fill). Selections that touch or overlap are filled as one. The result is the same every time and is kept between renders.
- **Manual selections to remove from an imported kit** (Logos tab → Remove from the imported kit): the fixed boxes are gone. "Select on the texture" switches to the 2D view with a message; draw as many freehand (lasso) selections as you want, each one is a part erased from the imported texture and is listed as a layer you can switch on, off or delete. Old kits keep what they erased (the fixed areas become selections). Kit format v14 (`base.cleanRects`, a selection can carry its lasso outline `pts`).

### Changed
- The **Teams** tab is now called **Kits**. Its sidebar is organised by continent (**International**, **Other teams**, **Referees**) with a flag for each country.
- **Readable competition names** in the competition picker of a kit, without duplicates.
- **Winter collar and shirt pattern** (Shirt tab): the winter collar (`WinterCollar`, the collar of the long-sleeve version) has its own picker, next to the collar one; it follows the normal collar until you change it. The shirt pattern (`ShirtPattern`, 0 to 6) is a plain selector: the game's effect of each value is not known, so it has no preview.
- **Competition kits**: a kit can be set to "Use only in" a competition (General tab → Competition, e.g. UCL). It is listed under a `[GROUP]` section of the team's `order.ini`, and KitCreator writes `compId, GROUP` lines in its own section at the end of `content\kits\map_comp.txt` (ids come from the Sider `SleeveBadge\map.txt` and `referee\map_competitions.txt`). Restoring the original team removes them; the first change backs the file up. Kit format v12 (`competition`).
- **Check kits** (Settings → Export): read-only check of the kit-server folders that `map.txt` points to: missing folders, slots without `config.txt`, missing texture files, values outside the `config.txt` ranges and `[GROUP]`s that `map_comp.txt` never names. Click a team to open it.
- **More `config.txt` keys in the editor**: short sleeves model (Normal / Kappa) on the Shirt tab, "Two digits" for the back number on the Numbers tab, and the competition badge position (0 to 31, right/left, short/long sleeves) on the Logos tab. The badge position has no 3D preview yet.
- **Three outfield kits per team**: opening a team always gives it three outfield kits (1st, 2nd and 3rd), even when the kit-server only has two. The game shows a team's third kit from another team when the kit-server has none to replace it, so exporting the third kit fixes it; if the game defines only two kits for the team, the extra one is ignored.
- **Internal**: UI scenarios for the referee kit sets (`referee`), Check kits (`doctor`), the competition picker (`competition`) and the new `config.txt` controls (`cfgkeys`: short sleeves model, shirt pattern, winter collar, two-digit back number, competition badge position). The runner now also guards `map_comp.txt`, `map_competitions.txt` and the `KitCreator_*` referee folders in the real game folder.
- **Internal**: `Editor.tsx` (2800 lines) split into `src/ui/editor/`: shared sub-components, constants and helpers, one component per tab (General, Shirt, Shorts, Socks, Captain, Logos, Numbers), plus the layer list, the layer editor, the recolour rows and the side panels (preview grids, graphics / patterns picker, saved templates); `Editor.tsx` is now about 950 lines. The tab and panel components are `memo`ized and get stable callbacks, so toggling 2D/3D no longer re-renders the open tab at all, and moving a slider re-renders it once. The live preview rendering (`useKitRender`) and the keyboard shortcuts (`useEditorShortcuts`) are hooks of their own, and the layer / logo right-click menus and the layer-set picker are components, so `Editor.tsx` is down to about 130 lines and only puts the pieces together. What is left was moved out too: the panel head, the stage bar and the preview are components (`PanelHead`, `StageBar`, `Viewport`), and the kit actions (save, copy between kits, colour swap, sponsors to other kits, number sets, .kitlab export), the open pickers, the menus, the stage and the colour fields are hooks (`useKitActions`, `usePickers`, `useOverlays`, `useStage`, `useColorCtx`, `usePreviewKit`, `useLayerDims`). The unreachable pencil (brush) tool of the 2D view was removed; old drawing layers still open and render. Test tooling: `KC_SAVE_DIR` makes every "save as" write into a folder without the dialog and `KC_PICK_FILE` makes every "open file" pick one file and `KC_PICK_FOLDER` every "pick a folder" (used by the automated UI runs only); `npm run test:rust` runs the Rust tests in their own build folder, because a plain `cargo test` rebuilt the app without its UI. The view preferences kept between sessions (sample name and number, fabric / stitching / mesh toggles, texture background, 3D light, view settings, tucked shirt, side panel width) live in one hook, `useViewPrefs`, which saves them itself. Unused code removed: the shape, texture and shorts-model flyouts and the "base design" side panel were never opened from anywhere. Only the open tab is rendered now, so the other tabs no longer cost anything while you drag a slider. Unused code removed. No visible change.

### Fixed
- Numbers tab, preview of the back name, back number and shorts number now matches the game (measured on ruler-grid kits): sizes are bigger, positions are right, name letters are narrower and spaced as in game, and low name heights put the name under the number as the game does.
- **Height** of the name and of the back number now moves them the way it says (it was inverted), and so does **Left / right** of the shorts number. Kit values are unchanged, so the game shows saved kits as before: check their positions in the preview.
- After editing a team, back numbers and names could disappear in game on all its kits, also with **Keep the game ones**: when the app had no numbers / name file to write, it left the entry empty in `config.txt`. It now keeps the original kit's entry or leaves it out, so the game uses its own. Teams already imported need to be imported again.
- Undershirt (long sleeves) turning white on kits based on an image or on a game kit: the colour is now taken from the sleeves of the texture, or kept from the original kit when it has one.
- Captain's armband: choosing a full kit texture as the armband image takes the armband area automatically again (the picture was being scaled down and sent to the crop window).
- Chest number textures of an original kit-server kit are kept when you import the team with the game's numbers.

### Removed
- Numbers tab, **Position** (above / below the number): it only changed the preview. Use the name **Height**.

## [0.6.10] - 2026-11-28
### Added
- **Collar categories**: the collar picker opens on one example per neckline (Square, Wide U, Deep square, V, Henley slit, Round with pointed fabric, Other collars); click a category to see its collars, "← Categories" goes back. The categories are a first pass sorted by eye.
- **Images as masks**: a picture layer can now be the mask of another layer (white where it is opaque; for an image without transparency, where it is light), like patterns and textures already could.
- **Reference image from the web**: the reference menu takes an image URL as well as a file. Its button moved to the bottom left of the viewer, next to a new **Light** menu (light, intensity, environment, background, moved out of the View menu).
- **View menu** now holds the sample **Name and number** (they used to float over the viewer).
- **Full kit camera view** as the first 3D view preset; new icons for the Sleeves, Collar and Full kit views.
- **Developer tools** (Settings → 2D, 3D and previews): in the camera menu, save the current 3D camera as any preset view, copy all views as JSON, or reset them.
- **Imported pictures are scaled down**: logos, sponsors, brands and crests are kept to at most 500 px on their longest side, other images and textures to 800 px (never enlarged). Kit textures imported as a base or into the Analyzer keep their full 2048 px layout.
- **New default 3D views** (all twelve camera presets), and the camera now jumps to where you are working: the **General** tab shows the full kit; the Cuffs row the sleeves view; the Sleeves row the shirt front; a layer goes to the view of its "Show on" zones (chest first, then back, then sleeves; a layer on the right sleeve only goes to the right side view).
- **Light intensity range**: 0 is now much darker (the old −50) and 100 is the old 75, so the slider covers dim to bright without the unused top end. Your saved value is converted, so the view looks the same as before until you move it.

### Fixed
- Added `-webkit-` prefixes for `user-select` and `backdrop-filter`, so the section headers, layer rows and floating viewer panels also work on older web views.
- **Open neck in 3D**: the game's collar models include a fan of triangles across the neck opening (it only carries one plain texel row of the back-collar strip, no design), which showed as a filled disc inside the collar. It is now left out, so the neck is open and the inner side of the collar band still shows. The 2D texture is unchanged; the small collar thumbnails in the picker still use the full model.
- **Shorts are one piece per leg in 3D**: the body and the leg-end piece are now one continuous surface on each leg, joined only down the middle as before. Their seam round the thigh no longer shows: the leg piece's top edge sits on the body's own rim vertices and its triangles are split to match them (no gap, crack or thin sliver, outside or when the camera looks up the leg), the normals are shared across the seam (no line in the shading), and the reshaping band that left a faint ridge is gone. The texture is not touched.
- Fonts installed only for the current user (for example Gotham) no longer default to the italic style: a font family loaded from files is now registered with all its faces (or none), so a lone italic face cannot become the regular one.
- Fonts installed only for the current user (for example Gotham) fall back to the default font in some cases; they are now loaded from their file when the web view does not find them. Typographic family names that the web view does not know are no longer listed.
- The 3D chest no longer shows a lighter rectangle under the collar: the collar's chest piece fills a hole in the shirt and each mesh had one-sided normals along that edge, so they now share one welded normal (also on the inside copies).
- The collar previews (picker and thumbnails) no longer show a vertical strip down the middle: the shirt and the collar piece now share one welded normal along their edge.
- The back of the kit was darker than the front in 3D: the key and fill lights followed the camera but the room's reflections did not. They turn with the camera now, so every side you look at is lit the same.
- The collapsed categories row in the Designs panel is no longer cut off: the categories wrap onto several lines.
- **Shorts, no more slits in 3D**: the thin slits along the back inseam (the shirt showed through) and round the thigh where the leg piece meets the body no longer appear. The inseam slit was shirt colour bleeding in through the texture filter at the back-centre seam, so the shorts texture now extends further past that edge (it stays inside the free area of the layout); the thigh slit was the subdivided body rim and the leg piece missing each other by a fraction of a millimetre, so the leg piece's top edge now sits exactly on the body's rim, tucked a hair under it.
- Input placeholders (for example the game folder field in Settings) are lighter, so they meet the WCAG AA contrast ratio (4.5:1).
- The reference-image and Light buttons no longer cover the whole 3D view (a blurred, dimmed viewer): their box is now only as big as the two buttons, bottom left.
- **Shirt hem is symmetric in 3D**: the game's shirt hangs with a hem that is not level (the front 2 cm higher than the back and tilted) and a black notch at each side seam where the front and the back skirt are separate meshes. The preview now levels the hem and closes the side vents across both meshes. The hem stitching on the back also sits the same 18 px from the hem as the front (it was 34 px), so the dashes line up round the side seam.

## [0.6.0] - 2026-11-28
First release of the 0.6 line. It rolls up everything since 0.5.0:

### Added
- **Analyzer** tab: turns any kit texture (PNG, FTEX or a kit read from the game) into editable layers, with zoom, rectangle / lasso selection, merge, undo / redo and a before / after view. Generated layers can be saved to the Library.
- **Shareable `.kitlab` files**: export a kit with everything it uses (layers, colours, fabrics, numbers, names, crest, brand, images) and import it on any team, choosing the target slot.
- **Pattern generator** (stripes, bands, halves and quarters, sash, 70s retro, Italian classic) and **Colour variants** (inverted, complementary, analogous, triad, darker) that fill free kit slots in one undoable step.
- **Reference image** with a floating window over the 3D and 2D views and an eyedropper that reads from it.
- **Recent Kits** home page: your last saved teams with a turning 3D preview.
- **Command palette (Ctrl+K)** and fully rebindable keyboard shortcuts.
- **Legibility check** for names and numbers (WCAG contrast).
- Revamped interface: new icons, darker palette, "View ▾" and "Export ▾" menus, a single "Add layer" menu, collapsible sections that remember their state.
- **Optional asset packs** on the release page: four independent zips (`PES-KitLab-assets-1-brands-graphics`, `-2-patterns-teams`, `-3-patterns-a`, `-4-patterns-b`, about 1.4 GB in total) with 792 brand logos, the graphics and 1,393 patterns. Extract them next to the exe and they merge into `KitCreatorData\library` without overwriting anything. The exe itself still starts with an empty library.

### Changed
- New logo (green rounded square, dark shirt and a white lab flask) and the Sora typeface for the "PES KitLab" wordmark.

## [0.5.67] - 2026-11-28
### Changed
- The flask in the logo is smaller, so it sits comfortably inside the shirt.

## [0.5.66] - 2026-11-28
### Changed
- New logo: green rounded square with a dark shirt and a white lab flask inside it (app icon, window icon and header).
- The "PES KitLab" wordmark now uses the Sora typeface (bold "PES Kit", regular green "Lab").

## [0.5.65] - 2026-11-28
### Changed
- The "Add layer" button now sits right below the last row of the layer list (under "Fabric and stitching"), not at the top.
- Drop-down menus open downwards and only flip upwards when they do not fit below the button.
- A dozen interface texts that were still missing in English and Spanish are now translated (view background names, armband and copy hints, Bulk generator buttons, Settings hints).
- "Show on" and mirror options of a layer are compact chips instead of switches.
- The "+ Sponsor…" / "+ Badge…" buttons of the Logos tab moved into the header of each block, so they can be used without opening it.
- All windows now close when you press on the dark background around them (a few used to need a full click).
### Removed
- "Use the shirt brand on everything" in the Logos tab: the Brand block's "Also on the shorts" / "Also on the socks" options already do the same and keep them in sync.

## [0.5.63] - 2026-11-28
UI/UX revamp, wrap-up.
### Changed
- Sleeves: the arm and neck sliders (eight of them) are grouped in a collapsible "Advanced: arm and neck" block, leaving Curve and Angle in view.
- Recent Kits: the 3D stage shows "Loading the kit…" while the kit loads, and the kit picker at the bottom right is a segmented control instead of green buttons.
- Pen and panel layers share the same Mask and Finish rows as the other layers (internal clean-up; no change in behaviour).
- Internal: duplicated style rules for the side panel, stage, side drawers and bulk rows were merged, and the camera buttons and name/number box no longer rely on `!important`.

## [0.5.62] - 2026-11-28
### Fixed
- Library: the "no PNG textures yet" message and the other empty-state messages use the full width instead of a narrow column, and the folder path is written with a single backslash.

## [0.5.61] - 2026-11-28
UI/UX revamp, step 8: Bulk generator, Library, Versions and Analyzer.
### Changed
- Bulk generator: one main button that follows the flow — "Generate N team(s)" first, then "Save N team(s)" as the main button with "Generate again" next to it. Import/Export CSV moved into a "⋯" menu.
- Bulk generator: the message after saving now says to *import* the teams to the game from the Teams screen (it used to say "export", which was the other button).
- Library: the layer set and template cards have Edit plus a "⋯" menu (Rename…, Delete… in red). The refresh buttons are icons with a label.
- Versions window: each version has Activate, Edit and a "⋯" menu (Rename…, Export .zip, Delete…), and a proper close icon.
- Analyzer: the selection tools and the keep/cut mode are now segmented controls with a sliding indicator instead of several green buttons.
### Fixed
- Bulk generator: it no longer says "Select teams…" while the selected teams are still loading; it shows "Loading the teams…".
- Library: empty folders, no search results and an empty PNG templates folder now explain what to do.
### Removed
- Analyzer: the duplicated Undo/Redo buttons and "Zoom 1×" in the left panel (the bar under the texture has them). The obsolete note about export settings in the Library.

## [0.5.60] - 2026-11-28
UI/UX revamp, step 7: the Teams screen.
### Changed
- The Teams toolbar now only has search, filter, card size, "Select all" and refresh. The actions that apply to selected teams moved to a bar at the bottom that slides up when something is selected (or when there are teams with changes to import): Import to the game, Export to Sider and Bulk generate (the main button). Before there were seven buttons in the toolbar, three of them coloured.
- "Launch game" moved to the top bar, next to the game chip, since it is not about the teams list.
- Each team card has one main button (Continue editing, or Create kits) plus a "⋯" menu with Export to Sider, Export .kitlab, Import .kitlab, Versions… and Start over… (in red, with confirmation).
- The first cards fade in one after another.
### Added
- Empty state ("No team matches the filters" with a Clear filters button) and a note when more than 400 teams match ("Showing 400 of N teams — refine the search").

## [0.5.59] - 2026-11-28
UI/UX revamp, step 6: the pickers (Designs, Patterns, saved templates, number sets…).
### Changed
- The search box comes first and is focused when the panel opens; Enter applies the first result.
- The category chips are a single row that scrolls sideways, and the selected one uses the app's green.
- "Open folder" and refresh moved into a "⋯" menu next to the search box.
- The panel header has a compact thumbnail-size slider and a proper close icon.
- Thumbnails show a loading shimmer instead of a spinner, the first ones fade in one after another, and cards lift slightly on hover; the selected card has a green ring.
- Searching with no results shows "No results for …" with a "Clear search" button.
- The Captain tab opens with its section expanded.

## [0.5.58] - 2026-11-28
UI/UX revamp, step 5: Logos, Numbers and Captain tabs.
### Changed
- The Logos tab is split into collapsible blocks that remember their state: Glow (3D) and "Remove from the imported kit" are closed by default; Club crest, Brand and Chest sponsors are open; Sleeve badges, Back sponsors, Shorts and Socks are closed.
- Each logo row now has a single "⋯" menu (Crop, Remove background, Remove) instead of the ✂, 🪄 and ✕ buttons.
- Numbers tab: the six buttons for choosing numbers and letters are now two menus, "Pick from the game" (Numbers + letters, Numbers only, Letters only) and "Import file" (Numbers, Letters, Shorts numbers), with a tick on what is already imported.
- Captain tab: split into "Colour and text" (open) and "Image and pattern".
- The green "Add layer" button no longer turns grey while its menu is open.

## [0.5.57] - 2026-11-28
UI/UX revamp, step 4: layers.
### Changed
- "Add layer" is now a single button above the layer list (it stays visible while scrolling) that opens a menu grouped into Patterns (Designs, Pattern, Custom pattern), Create (Pen, Text, Image/texture) and Organise (From the library, Group). It replaces the grid of eight buttons at the bottom.
- Each layer row shows the eye, colour, icon, name, mask handle, lock and a "⋯" button. Duplicate and delete moved into the "⋯" menu, which is the same menu as right-click (Copy, Paste, Duplicate, and a new red Delete). Duplicating a group now also duplicates its layers from this menu.
- The layer settings are grouped into collapsible blocks that remember their state: Position and size (open), Show on and mirrors, and Finish (blend mode, opacity, blur, stitching, embroidery, fabric, shine).
### Removed
- The "⧉" and "✕" buttons on every layer row.

## [0.5.56] - 2026-11-28
UI/UX revamp, step 3: category tabs with labels and a tidier Settings tab in the Editor.
### Changed
- The category tabs of the Editor sidebar now show a short label under each icon (General, Shirt, Shorts, Socks, Captain, Logos, Numbers) instead of icons only.
- The Editor's first tab ("Configurações") is organised in sections that open and close on their own and remember their state: Kit colours, Starting point, Templates, Generate (pattern generator and colour variants), Copy to all kits, Share (.kitlab), Reference image. Only Kit colours and Starting point are open by default.
- "Copy from" is now a single menu (design from another kit, or with inverted colours) instead of a row of buttons.
- "Full template" moved into Templates; pattern generator and colour variants share the Generate section.
- Buttons with a drop-down arrow have proper spacing between icon and text.

## [0.5.55] - 2026-11-28
UI/UX revamp, step 2: a much simpler Editor top bar.
### Changed
- The Editor top bar is now: 3D/Textura, **View ▾**, undo, redo, history, **Export ▾**, **⋯**, **Save**, close. Before there were about 12 loose buttons.
- **View ▾** holds the preview toggles (Long sleeves, Shirt tucked into the shorts, Armband, Hide shorts, Hide socks, and in Texture mode Mesh/Fabrics/Stitches) plus Light, Intensity, Environment and Background. It replaces the ⚙ menu, the light slider and the toggles that were spread over the bar and the camera.
- **Export ▾** holds Texture PNG, 3D view PNG and the .kitlab file (the 3D PNG used to be buried in the camera menu).
- **⋯** holds Discard changes and Delete this kit, away from the everyday buttons.
- The Save button briefly shows "✓ Saved" after saving.
- The camera menu now only has the extra views and the spin button (one level less).
- Undo, redo, history and close use line icons instead of text symbols.
### Removed
- Duplicated controls: "Show on 3D" in the Armband tab and the name/number preview fields in the Numbers tab (they are in View ▾ and at the bottom left of the 3D view).

## [0.5.54] - 2026-11-28
First step of the UI/UX revamp: foundations, a more modern look and smoother motion. No feature changes.
### Added
- In-app confirmation and name dialogs replace the browser's native `confirm`/`prompt` (same look as the rest of the app, translated, Enter/Esc work, destructive actions get a red button).
- Esc closes the top-most window (modals) everywhere.
- New line icons (undo, redo, history, close, more, copy, trash, crop, wand, refresh, play, upload, download, folder, star, hand, select, picker, fit, check, plus, swap, paste).
### Changed
- New darker palette with hairline borders and a softer, more consistent look; thin scrollbars.
- Smoother motion: a sliding indicator in the top navigation and in every segmented control (3D/Textura…), menus and pop-ups open from their trigger, windows fade and scale in, side panels slide in, sections reveal with a short fade, toasts slide up. Buttons give a small press feedback and have a clear keyboard focus ring.
- Switches (toggles) now use the app's green instead of red.
- Everything respects the system "reduce motion" setting.

## [0.5.53] - 2026-11-27
### Added
- Recent Kits: a new "↗" button next to "Continuar edição" opens the team's league in the teams list.
### Changed
- Recent Kits: the "Nome e número" option moved to the bottom left of the 3D stage.
- The app UI text can no longer be selected; only the text fields can.
### Fixed
- Saving a file without typing an extension (e.g. a screenshot PNG) now keeps the suggested extension.

## [0.5.52] - 2026-11-27
### Changed
- Saving the 3D view as PNG now crops the image to the visible kit instead of exporting the whole viewer with empty space around it.

## [0.5.51] - 2026-11-27
### Fixed
- 3D preview: the lights now follow the camera when you orbit the kit, so the back is no longer dark.

## [0.5.50] - 2026-11-27
### Fixed
- Bulk generator: the "Generate"/"Save" buttons no longer say "1 equipas"; they use "equipa(s)" like the rest of the app, and show a plain label when the count is 0.
- Colour swatches now have an accessible label (screen readers read the colour or layer name).

## [0.5.49] - 2026-11-27
### Fixed
- Recent Kits: the kits of each team are now in the right order (Home, Away, Third, ... then goalkeepers) in the thumbnails, the 3D view and the picker buttons.
### Added
- Recent Kits 3D: "Name and number" option (on by default), with editable sample name and number, shared with the Editor.

 - 2026-11-27
### Fixed
- "Also on the shoulders" now works on kits without "Sleeves with shoulders": a chest or back layer carries on over the shoulder seam onto the other side, inside the shoulder area that "Sleeves with shoulders" would cover (its default shape). Before, it only did anything when that option was on.
- With "Also on the shoulders" on, the layer offset goes further (up to 900) so the layer can be moved over the shoulder.

## [0.5.47] - 2026-11-27
### Fixed
- "Also on the shoulders" now carries a chest (or back) layer over the shoulder seam onto the other half of the shoulder strip, the same area "Sleeves with shoulders" covers, instead of stopping at the seam.

## [0.5.46] - 2026-11-27
### Changed
- Superseded by 0.5.47 (first attempt at the "Also on the shoulders" fix, no visible effect).

## [0.5.45] - 2026-11-27
### Changed
- Recent Kits: the 3D kits sit a little higher.

## [0.5.44] - 2026-11-27
### Fixed
- Recent Kits: the 3D kits no longer cut off the collar; they sit a little lower and smaller than in 0.5.43.

## [0.5.43] - 2026-11-27
### Changed
- Recent Kits: the 3D kits sit higher in the frame and are a little bigger.

## [0.5.42] - 2026-11-27
### Changed
- The app opens maximized.
- Recent Kits: the two 3D kits are bigger (they fill the page height), and dragging one turns both, up and down as well as sideways.

## [0.5.41] - 2026-11-27
### Added
- New home page "Recent Kits", fixed at the top of the sidebar above "Countries and leagues": the 12 teams you saved most recently in one column, with a 3D preview of the selected team's first two kits that turns slowly and never stops. Drag to turn both kits together (no zoom). The buttons at the bottom right switch kits: a click replaces the first preview, the next click the second. "Continue editing" opens the team in the editor.

## [0.5.40] - 2026-11-27
### Added
- Image layers (loose images, full-part "Fit" images, UV texture images and custom patterns) now have a "Mask" row: pick another layer to show the image only where that layer is, with "Invert". Dropping a layer's mask handle on an image layer works too.

## [0.5.39] - 2026-11-27
### Changed
- "Flap collar: Stripes" starts with strip start 1997, strip height 63, 1 stripe, thickness 3, spacing 6 and distance 8. "Flap collar: Centre stripe" and "Flap collar: Two stripes" are removed from the menu (kits that used them still draw).

## [0.5.38] - 2026-11-27
### Fixed
- Flap collar designs now paint the V strip under the flaps where it really is on the texture (the lowest rows of the collar strip, y ≈ 1980–2034, found with the debug brush) instead of the rows just below the fold. New options "Strip start (from the top)" and "Strip height" move and resize it.

## [0.5.37] - 2026-11-27
### Added
- Debug tools in the 2D texture view: a paint brush and an eraser (next to the zoom buttons), with colour, size, "Limpar" (clear) and "PNG" (save the painting as a transparent 2048 × 2048 PNG). The painting is drawn over the finished texture in both the 2D and the 3D view, so you can see where texels land on the model. It is never saved with the kit and never exported to the game.

## [0.5.36] - 2026-11-27
### Changed
- Flap collar designs are redone and all live in the single "Collar" group again. The V strip under the flaps is the outer face of the collar strip (below the fold), and the designs now run along it: "Flap collar: Plain", "Rim" (both edges, only next to the flaps, or only the bottom edge, with width), "Centre stripe" (thickness, position), "Two stripes" (thickness, spacing, position), "Stripes" (number, thickness, spacing, distance from the fold, alternate colour 2 / 3), "Vertical stripes" and "Ends in another colour". Every one has a "Strip height" option. Colour 1 is the base, colour 2 the stripes, colour 3 the alternate stripes.
- The "outside the flaps" designs of 0.5.35 (they painted the inside face of the collar) are gone from the menu; kits that used them draw as the matching flap design.

## [0.5.35] - 2026-11-27
### Added
- Collar designs for flap (polo) collars now come in two groups in Add layer → Designs: "Collar · inside the flaps" (the five designs renamed "Inside the flaps: …", painted on the lower half of the collar strip) and the new "Collar · outside the flaps" (painted on the upper half of the strip): Plain, Rim (both edges, only next to the flaps, or only the top edge, with width), Stripes (number, thickness, spacing, distance from the fold, alternate colour 2 / 3), Vertical stripes (thickness, spacing, offset, alternate colours) and Ends in another colour (width). Both groups work on any collar model, flaps or not.

## [0.5.34] - 2026-11-27
### Changed
- Flap collar designs ("Flap collar: …" under Collar) are now painted on the collar's own texture (the lower face of the collar strip, below the fold) instead of on the chest of the shirt. Their options are now the rim / line width, the gap, and the placket width. Collars with a V on the chest ("V overlay" etc.) are unchanged.

## [0.5.32] - 2026-11-26
### Added
- The "Different world" check now also lists teams that only have a draft (never exported) and whose ID no longer belongs to the same team, with the draft's kit thumbnails. Moving renames the draft to the new ID. Name suggestions ignore generic club words (SC, FC, Clube, Futebol…), so "Caldas SC" is no longer matched with "SC Freiburg".

## [0.5.31] - 2026-11-26
### Added
- The "Different world" check now also covers kit-server folders (for example FL26 Mod Studio packs in `content\kits`), not only the teams stored by the app. A folder whose team name does not get its kits from `map.txt` (map.txt gives them to another team, or the folder is not in map.txt at all, as with a team that was never exported) is listed with its 2D kits next to the target team's current kits. Moving writes an `id, folder` line in the KitCreator section of `map.txt` (the last line wins); nothing of the pack is touched. Folders of unused packs and teams you made with the app are skipped.

## [0.5.30] - 2026-11-26
### Added
- "Different world" check: when the game opens, every team stored in `KitCreatorData\teams` is compared with the game's team of the same ID. After a world update (new team IDs) the stored kits that no longer match are listed in a pop-up with 2D previews of the stored kits next to the current kits of the suggested team (matched by name, searchable), so you can pick the right team and move them. Moving renames the textures and configs, updates the saved versions and drafts, removes the kits from the old ID in the game and activates them on the new one. Teams can be swapped safely; targets that already hold kits of the app are refused.
- Settings → Game world → "Check team IDs" runs the check on demand; "Ignore these" in the pop-up stops it warning about those teams.

## [0.5.29] - 2026-11-26
### Changed
- Editing a game kit now loads the team's own collar model from the game's `UniformParameter.bin` (previously only teams with a kit-server config got it). Name and number positions of game-only teams are still the defaults.

## [0.5.28] - 2026-11-26
### Added
- Layers: new "Also on the shoulders" toggle under "Show on" (Chest / Back). With raglan shoulders on, a chest or back layer now can continue over the shoulders in its own frame, so shoulder details no longer need the Sleeves zone plus Mirror (which broke when moving the layer vertically).
- Layers on the sleeves: "Left sleeve only" and "Right sleeve only" toggles (default: both sleeves).
- Collar designs for flap (polo) collars: five chest-only designs for the V under the flaps (plain V, V with rim, V outline only, V with two lines, placket). They never touch the collar band, so a flap design and a V design can live in two separate layers.
### Changed
- Editing a game kit: the team's own kit-server settings (collar, shirt/shorts model, name and number sizes/positions, shorts-number leg) are loaded, and fabrics and stitching start switched off.
### Not done
- Teams that only exist in the game's own `UniformParameter.bin` (no kit-server config) still use default name/number positions; that binary format is not decoded yet.

## [0.5.27] - 2026-11-26
### Fixed
- "Copy from" no longer copies the printed badges, brands and sponsors of a game-kit base. When the source kit uses the game's own texture as its base, the crest, brand, sponsor and shorts/sleeves/socks marks printed into that texture are now erased on the copy (so hiding a logo really hides it), and the club crest comes back as a normal layer.

## [0.5.26] - 2026-11-26
### Fixed
- Exporting a 4th/5th (or later) player kit now tells you when the game itself has no such kit slot for that team. The Sider kit-server only applies kit N if the game defines kit N for the team and silently skips the rest (`org_cfg=nil` in sider.log), so those kits never showed up in game; the export message now explains it (the files were always written correctly).

## [0.5.25] - 2026-11-26
### Fixed
- Bulk editor: changing the kit slots (Home/Away/Third/GK), the templates, or the badge/brand/sponsor after generating no longer lets stale kits be saved. Already-generated teams go back to "to generate" and must be regenerated, so a deselected kit (e.g. the third) can no longer end up in the saved draft (issue #1).

## [0.5.24] - 2026-11-20
### Changed
- Settings tab: all cards now have the same size in an even grid; the Updates section moved inside General (below Auto-save), followed by Export, 2D/3D and previews, Templates and Support the project.

## [0.5.23] - 2026-11-20
### Changed
- Settings tab layout: cards now sit in an even grid, General is split into General, Export and Updates cards, each card has a title divider, and sub-sections are separated by lines with small accent headings. Long folder paths are truncated instead of stretching the card.

## [0.5.22] - 2026-11-20
### Added
- Updates: when the program opens it looks for a newer release on GitHub and, if there is one, shows a pop-up with the release notes and two buttons: "Download and replace" (downloads the new version into the same folder as the running program, closes it, deletes the old version and opens the new one) and "Later".
- Settings → General → Updates: "Check for updates" button and a "Check when the program opens" option.

## [0.5.21] - 2026-11-20
### Added
- Pen tool: box selection. Drag on the empty canvas with the Select tool to select several points (Shift / Ctrl add to the selection, Ctrl+A selects all); the selected points move together and Delete removes them all.
- Pen tool: "Simplify" button (strength Fine / Medium / Strong). It replaces many points by fewer ones that follow the same outline with smooth Bézier curves (real corners stay sharp), not a straight line. It works on the selected points, the selected shape, or the whole drawing.

### Changed
- Pen tool window: bigger canvas (up to 680 px, fitted to the window height), centred, with the toolbar in one row and no empty space on the side.

## [0.5.20] - 2026-11-20
### Added
- Library → "Saved layers": each set has an "Edit" button. It opens the set in the editor (3D model and 2D texture) as a sandbox kit, where its layers can be changed, hidden, reordered, converted to vector and edited with the pen, and new layers can be added. "Save" writes the changes back to the set (layers, base colours and preview); the X button goes back to the Library.

## [0.5.19] - 2026-11-20
### Changed
- Analyzer, layer list: parts and layers are now one list of boxed rows (each part, its colour layers and its details). Clicking a row only highlights it (on the texture and the before / after view); Ctrl or Shift + click selects several. The checkbox is what switches a row on or off, and that now really takes it out of the result.
- Analyzer: "Merge N selected" joins the selected layers and parts into the one clicked last: they take its colour (per part, so a colour merged in the shirt is not touched in the shorts). Merging a layer into a part absorbs it into the base colour; merging parts gives them the same colour.
- Analyzer: Undo / Redo buttons (left panel and under the texture) and Ctrl+Z / Ctrl+Shift+Z (Ctrl+Y too) step through every change of the review, repeatedly.
- Analyzer: the Rectangle and Lasso tools now add by default ("Keep only what is inside": several selections add up); "Take out what is inside" is the other option.

## [0.5.16] - 2026-11-20
### Changed
- Pen tool: the mouse wheel zooms around the cursor (up to 60×), and the canvas pans with the right or middle button or Alt + drag; the + / − buttons use the same zoom.
- Analyzer: zoom works as soon as a texture is loaded (before analysing too), with the mouse wheel around the cursor or the new + / − buttons and a "% / fit" button in the bar below the texture; panning also works without the Move tool (right button, Alt or Move).

### Fixed
- The "From the library" button was missing from the "Add layer" grid of the editor, so saved layer sets could not be inserted.

## [0.5.15] - 2026-11-20
### Added
- New "Analyzer" tab (between "Bulk generator" and "Library"). The texture analyser moved out of the editor into its own screen with a large texture view (wheel zoom, drag to pan). The source is a PNG / FTEX file or a kit read straight from the game (pick team and kit). Open a team to apply the result to one of its kits (or a free slot).
- Selection tools on the texture after the analysis: "Colour" (click a colour or a detail to take it out or put it back), "Rectangle" and "Lasso" with "Take out what is inside" / "Keep only what is inside" (red / green outlines), plus "Undo selection" and "Reset all". The before / after slider now reflects every choice at once (colours, merges, parts, details and selections), with the "Difference map" and the mean difference computed from what you chose.
- "Generated layers" list in the Analyzer: tick the layers you want and "Save N layer(s)" puts them in the user library (KitCreatorData\layers).
- Library → "Saved layers": preview, rename, delete. In the editor, Add layer → "From the library" inserts a saved set into the open kit (optionally with its base colours).
- The camera buttons of the viewer have a new "Reference window" button (3D and 2D): it shows / hides the floating reference window without losing the image; with no image loaded it asks for one.

### Changed
- Origin tab order: Kit colours, Origin, Pattern generator, Colour variants, Full template, Copy to all kits, Reference image. The "Analyze texture" section was removed from the editor (it is the Analyzer tab now).

## [0.5.14] - 2026-11-20
### Added
- Team cards (Teams screen) have "Import .kitlab": pick a file, the team opens in the editor (its saved work, or new kits) and the import dialog follows, with the usual choices for crest, brand and sponsors.
- Team cards with saved work also have "Export .kitlab": it asks which of the team's kits (only when there are several) and writes the file with the crest, brand and images.

## [0.5.13] - 2026-11-20
### Added
- Texture analyser, phase B (vectors): the review screen has a new "Shapes" section. "Recognise stripes, bands and halves of the shirt" (on by default) turns regular vertical stripes, horizontal bands and a right-half into the kit's own pattern layers (count, stripe width, gap and offset read from the texture, checked on the back of the shirt too), which are much easier to edit than free shapes. "Convert the other colours into vector shapes" turns the remaining colour masks into closed Bézier shapes; the tolerance (Fine 1 px, Normal 2 px, Loose 4 px) sets how closely the curves follow the edges.
- Vectorizer in the app core: it traces the mask edges, drops specks and tiny holes, keeps sharp corners as corners, fits cubic Béziers elsewhere (straight edges stay straight lines) and uses holes correctly (even-odd fill). A shirt-sized mask takes a few milliseconds.
- Layer panel: an "Image/texture" layer that came from the analyser (a colour mask) now has a "Convert to vector" button; it replaces the mask by vector shapes and opens them in the pen editor. The pen editor shows holes of such shapes correctly.

### Changed
- Kit format version 11: vector layers can be in texture space (the kit's own layout, in px) instead of the unit box, so shapes taken from a texture keep their exact place. Older kits and files open unchanged; a file made with this version is refused by older versions of the app with a message.

## [0.5.12] - 2026-11-20
### Added
- Colour variants (Origin tab → "Colour variants"): proposals of the current kit in other colours (Inverted, Complementary, Analogous (+/−), Triad A/B, Darker), shown as a grid of previews. The kit's three main colours are swapped everywhere they are used (colour slots, layers, collar, cuffs, gradients and outlines), so edges stay clean and nothing is repainted pixel by pixel.
- Variants are checked with the legibility check: the name and numbers of recolourable prints get the nearest colour that reads well, and a variant that would read worse than the current kit is left out (a checkbox shows them anyway). "More variants" tries other hue turns.
- "Create N variant(s)" puts the selected ones into the free kit slots of the same kind (players p1-p12, goalkeepers g1-g4) in one undoable step; it warns when there are fewer free slots than variants, and when there are none.

### Changed
- The legibility check measures recolourable prints with the colour set in the Numbers tab instead of the colour of the loaded glyphs.

## [0.5.11] - 2026-11-20
### Added
- Texture analyser (Origin tab → "Analyse texture"): opens a kit texture (a PNG or FTEX file, the game's kit for the current slot, or the base texture imported in the kit) and splits it into editable layers. The app core smooths the fabric grain and compression noise with an edge-preserving filter, finds the flat colours (the number of colours is automatic or chosen, with a sensitivity slider), and makes one colour mask per colour and kit part (shirt, sleeves, shorts, socks). Each mask becomes an image layer painted in one colour, so it can be recoloured, hidden and reordered; the main colour of each part becomes its base colour.
- Crests, sponsors, gradients and painted shadows are not flat colours: they are cut out of the original into one "Details" layer per part.
- Review screen before anything changes: the original against the result with a sliding curtain, a difference map and the mean difference per pixel, the colours found (merge similar colours, drop the ones you do not want), and per part: use it or leave it alone, keep or drop its details. The result goes into the current kit or a free slot and can be undone.
- Limits shown in the review: shadows, folds, gradients and photographic textures stay as an image, and designs that cross seams are split by kit part.

## [0.5.10] - 2026-11-20
### Added
- Pattern generator (Origin tab → "Pattern generator", for kits that are not a full imported texture): pick a style (Vertical stripes, Horizontal bands, Halves and quarters, Diagonal sash, 70s retro, Classic Italian), the three colours and optionally the number and width of the stripes, bands or collar panel, see a preview, and press "Generate". The kit gets normal, editable layers (patterns, panels, sleeve / shorts / socks designs, collar and cuffs), not a flat image, and the step can be undone.
- "Surprise me" tries another variant of the same style; the same seed always gives the same kit.

## [0.5.9] - 2026-11-20
### Added
- Reference image (Origin tab → "Reference image"): load a photo or screenshot of a real kit to copy from (button, paste with Ctrl+V, or drop it over the viewer). It only lives in this session: it is never part of the kit, the undo history, the exported texture or the 3D view.
- Floating reference window over the viewer (3D and 2D), in the bottom-right corner above the camera buttons by default. Drag the title bar to move it, the top-left corner to resize it (Shift keeps the shape), use the mouse wheel to zoom around the cursor, drag the image to move it and double click to fit. It can be minimised, closed (the image stays loaded) and reset to its default place; its position and size are remembered.
- The reference can also be shown over or under the kit on the 2D texture view, with opacity, size, position and rotation. The eyedropper reads colours from the reference window (the droplet button in its title bar, or the eyedropper tool) and from the 2D view including the reference.
- New command "Show / hide the reference window" (assignable in Settings -> Keyboard shortcuts).

## [0.5.8] - 2026-11-20
### Added
- Numbers tab: a "Legibility" check. It measures the contrast (WCAG ratio, minimum 3:1) between the back number, the name, the chest number and the shorts number and the kit right under them, so stripes, patterns and fabrics count (the worst 5% of the pixels are left out as noise). With an outline, the outline colour is measured. It is only a warning and never blocks anything.
- When a part is hard to read, a "Use #rrggbb" button picks the closest kit colour (or white / black) that passes and applies it. For the game's own baked-in numbers the tab suggests switching to "Recolour the game's".

## [0.5.7] - 2026-11-20
### Added
- Shareable kit files (`.kitlab`). Origin → Share → "Export .kitlab…" saves the current kit with everything it uses (layers, colours, fabrics, numbers and names, sponsors, the crest, the brand and all the images) in one file; "Import .kitlab…" puts a file into a kit slot of the open team. The crest and the brand are always exported, also for kits that come from the game.
- The import dialog shows a preview of the kit, lets you pick the target slot (free slots first, or replace one) and asks whether to use the crest, the brand and the sponsors from the file or the team's own ones (position, size and colours always come from the file). It also warns about fonts that are not installed on this PC.
- Files are checked before they are opened: only the kit and its PNG / JPG / WebP images are accepted, with size limits, and nothing in the file is ever run. Files made by older versions open through the normal kit migrations; files made by a newer version are refused with a message. Imported images get new ids, so nothing already in the team is overwritten.
- The first export shows a reminder that official logos and brands may be copyrighted.

### Fixed
- Saving a kit as a template (Origin → "Save as template…") now also keeps the image of the captain's armband.

## [0.5.6] - 2026-11-20
### Added
- Keyboard shortcuts. In the editor, with a layer selected: arrow keys move it 1 px (Shift: 10 px), `[` and `]` move it down / up the layer list, Del deletes, Ctrl+D duplicates, H hides / shows, L locks / unlocks, + and - resize, R rotates 15°. They do nothing while you type in a field, and a locked layer is not moved or deleted.
- Ctrl+Shift+Left / Right switch between the editor tabs (it wraps around); Alt+1 … Alt+7 jump straight to a tab; Ctrl+Tab still switches between the 3D view and the 2D texture.
- Command palette (Ctrl+K): search and run any command. "?" shows a sheet with every shortcut.
- Ctrl+Enter in the Bulk generator runs "Generate teams".
- Settings → "Keyboard shortcuts": every shortcut can be changed (click it, press the new combination; Esc cancels, Backspace removes it), with a search box, a warning when a combination is already used (you can swap them) and "Reset" / "Reset all". F5, Ctrl+R, Ctrl+P and Ctrl+F belong to the web view and are blocked.

### Changed
- Undo / Redo (Ctrl+Z / Ctrl+Y) and Ctrl+Tab now go through the same shortcut system, so they can also be changed in Settings, and Ctrl+Z / Ctrl+Y no longer interfere with text areas and drop-downs.

## [0.5.5] - 2026-11-20
### Added
- Captain's armband: an "Image/texture" option. Modes: fill the whole band, loose image (aspect kept, with Size / Position X / Position Y), or "Full texture (only the armband)" which takes just the armband area from a full kit texture (picked automatically for square images).
- Every font installed on the PC can now be chosen in all text fields (text layers, armband, numbers and names), with a search box in the font picker.
- The font list updates by itself: a font installed while the app is open appears within a few seconds or as soon as the window gets focus.

## [0.5.4] - 2026-11-20
### Added
- Up to 12 team kits and 4 goalkeeper kits per team (the "Add kit" list, the game/kit-server reader and the export now cover p1-p12 and g1-g4, in numeric order).
- In the Teams grid every kit of a team is shown in the same card space; the kit row scrolls sideways (mouse wheel works too) to reach the ones that do not fit.

### Changed
- The "Image" layer is now called "Image/texture".
- A full kit texture (square image) imported into an Image/texture layer now only brings in the part of the current tab: Shirt (front, back, short and long sleeves, collar), Shorts or Socks. Picking a square image switches the layer to the "Full texture (only this tab's part)" mode automatically.
- New kits start with plain, single-colour socks instead of a template pattern on the socks.

### Fixed
- Colour detection on existing kits ("Kit colours" / recolouring) is more accurate: it now uses a colour histogram on sharp (non-blurred) pixels and reports only colours that really cover area, so blends of two colours (for example purple from a blue and red kit) no longer appear.

## [0.5.3] - 2026-11-20
### Added
- "Buy me a coffee on Ko-fi" button (https://ko-fi.com/bacoinz) on the start screen and in a new "Support the project" card in Settings.

## [0.5.2] - 2026-11-19
### Added
- Captain's armband: a "Font size" slider for the armband text.

### Fixed
- Text layers on the shorts now appear on one leg only; "Mirror" (centre) puts the mirrored copy on the other leg.
- The mirrored copy of shorts text keeps its letters reading normally instead of being flipped.

## [0.5.1] - 2026-11-19
### Fixed
- A layer with its own fabric no longer gets the kit's base fabric on top: the kit fabric now skips every layer, group, collar, cuff, logo or shorts / socks design that has a fabric of its own (one or the other), on the shirt and the shorts.
- Stitching on a layer with a mask no longer darkens the whole kit: when the mask left nothing to stitch in a zone (for example a mask that only covers the front), an empty stitch image was read as opaque black and laid over that whole zone.

## [0.5.0] - 2026-11-19
### Changed
- New start screen: the logo and name with a small version next to them. On the first run it shows the "Choose game folder…" button and the folder field; on later runs it shows a loading spinner with the current loading step in small text underneath.
- Small footer with the GitHub repository, an "Other projects" link (https://bacoinz.github.io/) and the credits, at the bottom of the start screen and of Settings.

## [0.4.23] - 2026-11-19
### Changed
- Shorts stitching defaults (hem, fly and back): dashed topstitch, centred, intensity 40, scale 20, relief 5.
- Kits that had a shorts design inside Base now get it as a normal layer on the shorts (same drawing, stitching and fabric), so it stays editable.
- Imported kits: fabric and stitching can also be changed on the shorts (hem, fly / back seam, kit fabric) and the socks (fabric).

## [0.4.22] - 2026-11-19
### Changed
- 3D speed without losing quality: the kit texture is now drawn straight inside the 3D view's own WebGL context (copying the 2048² texture between contexts took ~40 ms on every change); the half-size draft while dragging is gone. Moving a slider on the AVS kits went from ~65 ms to ~15–25 ms per change.
- Compositor: logos and small parts are drawn only over their own area; the picture before the layer being changed is kept and reused; painted canvases (stitching, fabrics, designs) are no longer thrown away on every render; fabric on plain layers is masked on the GPU; stitching keeps its last shape while a slider moves and is traced again when it stops.
- Hem stitching (shirt and shorts) and the fly / back seam are drawn as real thread lines: thin, following the stitch size (also at the minimum), with the light edge only when relief is on.
- Collar: the inside is always the exact mirror of the outside (every collar design); "Sides" / "Colour 2 goes to" options removed.

## [0.4.21] - 2026-11-19
### Changed
- Editor speed: while a slider (or any quick run of changes) is moving, the texture is drawn at 1024 px (about 3× faster on a kit with many layers) and a full-size render follows when you stop.
- Collar: the whole design of the outside is reflected above the fold (same colours, mirrored), leaving the top of the strip free for the inside of the shirt.
- Sponsors / brands, text and images on the socks take the sock base fabric (in 2D and 3D).
### Fixed
- The shorts fly / back seam was not showing; it is now a single thin dashed line.

## [0.4.20] - 2026-11-19
### Changed
- Editor speed: the 3D relief map, the sock relief map and the shininess map are only built when something needs them, and wait until you stop moving a slider (0.7 s).
- Fabric, stitching and embroidery remember their last values when switched off and on again. Changing a layer's design keeps its fabric, stitching, embroidery and relief.
- All stitching starts at strength 30, size 45, relief 0 (cuffs centred). The fly / back seam is a single thin dashed line.
- The kit's hem stitching is only the bottom hem of the shirt (not the cuffs).
- Cuffs start with the fine rib fabric at size 70, angle 90, strength 40 (also cuff layers); sock base fabric starts at size 110, angle 0, strength 10, mix 20; fabric on sock layers at size 100, angle 0, strength 25.
- New kits start with shininess on for name and numbers (90) and for emblems, brands and sponsors (general 75, "Same in all" off); a logo without its own value follows the general one; sponsors on the socks start with shininess off.
- Collar: the design of the outside (below the fold) is reflected above it, leaving a free space at the top for the inside of the shirt (no collar colour or fabric there).
- First tab: the "3D preview" area was removed.

## [0.4.19] - 2026-11-19
### Changed
- Shorts: the hem and fly / back stitching options are inside the Base row again (no separate row); both start switched on (also in kits saved with 0.4.18).
- Shorts hem stitching sits a little inside the leg end; the fly and back stitching follows the notch edge of one leg only (the other leg meets it there), so it is no longer doubled.
- Sock fabric starts at strength 10, mix 50. Its relief in 3D only covers the sock base, not the sock layers or logos.

## [0.4.18] - 2026-11-19
### Added
- Socks: the sock texture is now a real fabric on the sock base (on by default: fine rib, size 110, strength 20, mix 85), shown on the 2D texture too; it also drives the sock relief in 3D. Socks have no base design any more, only colour, with "One colour per sock" (a second base colour).
- New sock design layers start with the fine stretchy rib (size 100, angle 0, strength 15).
- Shorts: locked "Shorts stitching" row with Hem and Middle (fly and back seam) stitching (new kits: double stitch on both); the hem stitch of the kit no longer touches the shorts. The base is only the colour (shorts model picker removed).
- Fabric and stitching switches in the texture view: "Show fabrics" (all fabrics) and "Show stitching" (all stitching and relief), both on by default.
- Kit fabric: "Also on the shorts" switch (the socks have their own fabric).
### Changed
- "Mirror to the other side of the sock" now adds a mirrored copy on the opposite side of each sock.
- Text placement "Back of collar" is now "Collar"; picking it starts at Y offset −54, size 30.
### Fixed
- Collar faces are back as they were: the outside is below the fold, the inside above it. The collar colour covers the outside; the inside is the shirt's primary colour.
- "Fabrics in 3D" only hid some stitching; it now hides every fabric and no stitching.

## [0.4.17] - 2026-11-19
### Added
- More than one sponsor on the socks ("+ Sponsor on the socks": both socks, left or right).
- Text layers: "Vertical text" (letters stacked one under the other).
- Image / text layers on the socks: "Mirror between the socks" puts the right sock's copy on the opposite side of the leg.
- Shorts and socks base designs have Stitching and Fabric.
- Logos tab → "Same in all": every logo starts with shininess on; each logo has its own slider and can be switched off.
### Fixed
- The sock texture (stretchy rib) was not applied to the socks in the 3D preview; it is now, and stronger.
- Collar colour only covers the outer face (above the fold); the inner face is the shirt's primary colour.

## [0.4.16] - 2026-11-19
### Added
- Fabric and stitching of the whole kit are drop-downs (no more library): "Fabric" (same types as layers; new kits start with fine knit, size 48, strength 31, soft light) and "Hem stitch" (new kits: double stitch, strength 50, size 45, relief 10). Kits saved before keep neither.
- Fabric and stitching can be put on base designs; they only affect the design's elements, not its base colour.
- Sock texture in the 3D preview: size, strength and mix (with the kit's grain), type = fine stretchy rib.
- Text on the back of the collar wraps round the collar band (what leaves one end comes in at the other).
### Changed
- Layers and logos with their own shininess are not covered by the kit's fabric (one or the other); a layer with shininess ignores its own fabric.
- Layer options: outline, stitching, embroidery, fabric and shininess now come after blend mode, opacity and blur.
- Fixed rows start in the order Sleeves, Collar model, Base, Fabric and stitching (top to bottom).
- Cuffs start with stitching (strength 31, size 45, relief 11) and the fine rib fabric at angle −90; sleeves no longer start with stitching.
- Relief is tighter (less blur, smaller shadow).
### Fixed
- Collar faces: the outer face of the collar is above the fold and the inner one below it (measured on the collar model), so "Outside only / Inside only" and the text on the back of the collar now land on the right face.

## [0.4.15] - 2026-11-19
### Added
- Layer masks now also apply to the layer's stitching, fabric and relief (they follow the masked shape).
- "Relief" also lays a small soft drop shadow round the layer.
- Fabric can be set on a group (it covers everything the group draws); collar layers can have stitching.
- Origin tab → 3D preview: "Sock texture" (stretchy knit / same as the rest of the kit; 3D only) replaces the shirt in/out option, which stays in the 3D panel.
### Changed
- New collar designs and cuffs start with the fine stretchy rib fabric (scale 77, angle 0, strength 25); fabric on sleeve-only layers starts at scale 77, angle −90, strength 25.
- New collar layers and new kits start with stitching (strength 31, scale 45, relief line, relief 11), also on the sleeves.
- The inside of the shirt (everything past the collar band) is filled with the shirt's primary colour instead of the collar colour.

## [0.4.14] - 2026-11-19
### Added
- "Relief" option on stitching and on outlines (logo outline, text outline, design outline): the fabric around the seam / outline stands out in the 3D preview (3D only, not in the texture).
- Sleeves with shoulders: new "Angle" slider (how sharp the seam's corner is); the old "Angle" is now "Curve". New sleeves start from the preferred default points.
### Changed
- Texture view: the "3D mesh" button now draws the 3D model's real mesh (UV wireframe) over the texture.
- Stitching on every layer is a drop-down ("None" / stitch type) like Fabric; its options sit in their own sub-section. Embroidery and fabric options also sit in a sub-section.
- Embroidery list order: chain, cross, satin, tatami; defaults scale 70, angle 45, strength 49.
- Sleeve point sliders no longer say "point" (Arm X / Y, Neck (Front) X / Y, Neck (Back) X / Y).
- Own shininess says "Same as the shirt fabric" when off.

## [0.4.13] - 2026-11-18
### Added
- Texture view: "3D mesh" button (shows / hides the model's outlines over the texture) and "Fabrics in 3D" button (shows / hides the fabric textures in the preview) replace the "Long sleeve" button there.
- Sleeves with shoulders: separate back neck point; sliders "Arm point X / Y", "Neck point (Front) X / Y", "Neck point (Back) X / Y".
- "Embroidery" texture (satin, tatami, cross stitch, chain stitch; size, angle, strength) on every emblem, brand, sponsor, image layer and text layer.
- "Fabric" option on layers (knit, mesh, piqué, rib, fine rib, collar / cuff elastic, jacquard, honeycomb, twill) with size, angle and strength; collar layers and cuffs can limit it to chosen colours.
- Socks have a stretchier knit relief in the 3D preview (3D only, not in the texture).
### Changed
- Sleeves with shoulders: "Bend" is now called "Angle".

## [0.4.12] - 2026-11-18
### Fixed
- Free image layers set to show on "Sleeves" now appear on the sleeves (they were only drawn on the front and back); with "Short sleeves only" they stay off the long ones.
### Changed
- Sleeves → "Sleeves with shoulders": "Bend" is now the angle between the seam's two ends (neck point and armpit point), in degrees; kits saved with the old pixel value keep their look.
- "Neck point" is now "Neck point X" and "Lower the neck point" is "Neck point Y".

## [0.4.11] - 2026-11-17
### Changed
- After exporting kits, the destination folder opens (the club's folder for one team, the export folder for several).

## [0.4.10] - 2026-11-17
### Added
- Settings → General: default folder for kit export, with an "Always ask" checkbox (when ticked, the folder is chosen each time and the saved one is disabled).
### Changed
- Export always creates a folder named after the club first (also for a single team).

## [0.4.9] - 2026-11-17
### Added
- New "Export" button (header, for the selected teams, and on each team card) that saves the kits in the Sider kit-server layout (`p1/`, `g1/`…, `order.ini`, `gk_order.ini`) to a folder you choose; with several teams, one sub-folder per club.
### Changed
- The old "Export changes" / "Export" buttons are now "Import into the game" / "Import" (they write to the game).

## [0.4.8] - 2026-11-17
### Changed
- Collars are now drawn symmetrically around the fold line (the collar is a folded strip), on both the outside and the inside face.
- New "Sides" option: outside and inside / outside only / inside only.
- Default collar measurements fit the visible ±40 px; rims are centred on the fold like in PES Master.
- Saved kits using the old `edge` rim position are converted to `fold`.

## [0.4.7] - 2026-11-16
### Fixed
- Collar orientation: the design is painted on the visible part below the fold; the collar line colour paints the collar again.
- Default stripe and rim sizes adjusted to the larger band.

## [0.4.6] - 2026-11-16
### Added
- Collar designs have options: rim (where, width, distance), stripes (count, width, gap, distance, colour 2 or alternate 2/3), two/three bands, front/back, V (depth, opening, rim) and placket.
### Changed
- Shorter collar menu: variants such as outer rim, inner rim, double rim, 3/4 stripes and the three front widths became options.

## [0.4.5] - 2026-11-16
### Fixed
- One-colour patterns and graphics on the sleeves now also show on the shoulders when "Sleeves with shoulders" is on.

## [0.4.4] - 2026-11-16
### Added
- Sponsor rotation, left/right and up/down ±600; several shorts sponsors with placement: centre (front/back), left leg, right leg, both legs.
- Mirror toggle for the shorts side stripes.
### Fixed
- The shoulder area belongs to the sleeves for every layer (cache fixed).
- Shorts side stripes no longer mirror offset/rotation on the right leg.
- Shorts number side matches Sider (0 = left, 1 = right); old kits are migrated (KitDesign v6).
- Exported name/number settings now match the editor defaults; shorts numbers reuse the back numbers.
- Name comes before Number in the Numbers tab.

## [0.4.3] - 2026-11-15
### Added
- "Sleeves" can be used as a mask.
### Changed
- Layers that cover only the sleeves follow the "Sleeves with shoulders" setting; the raglan is drawn under the layers by default.
- The default "Classic plain" template has no stripe over the sleeves.

## [0.4.2] - 2026-11-15
### Added
- Groups have their own placement: offset, size, rotation, blend mode and shine applied to every member.
- "Group colours": swap one colour across the whole group.

## [0.4.1] - 2026-11-15
### Added
- Shape outlines with their own colour and thickness; cuff stripe width, gap and distance.
- Layer panel reorganised into logical groups; − / + buttons repeat when held.
### Changed
- Pattern tiles are built at their final size (sharper); the shoulder zone reaches the middle of the neck.
### Fixed
- The layer list no longer jumps when dragging old items.

## [0.4.0] - 2026-11-15
### Added
- Layers on the sleeves cover the shoulders; colours with transparency; rebalanced 3D lights.
- Several sponsors on the shorts; "add to the other kits" on every sponsor/badge; right-click menu on logos; "copy to all kits" only adds what is missing.
- Captain's armband "apply to all kits".
- Auto-save (off / 2 / 5 / 10 / 15 min) and a history panel for undo (up to 300 steps).
- Warning for teams whose pack has no licensed kits (FL26 Mod Studio "editable kits"): Sider's kit-server disables their kits.
### Fixed
- Dragging next to the fixed Sleeves/base rows; collars paint both colours; recolouring shorts numbers.

## [0.3.9] - 2026-11-15
### Fixed
- Eyedropper reads the screen pixel through Rust (the browser EyeDropper does not work in WebView2), including over the 3D view.

## [0.3.8] - 2026-11-15
### Added
- PNG texture templates (full 2048² kits) in the library and in the editor, used as the kit base.

## [0.3.7] - 2026-11-15
### Added
- Saved shirt templates in the Library: preview, edit, rename, delete.
### Changed
- Dragging the shorts/socks base up only moves its design in front.

## [0.3.6] - 2026-11-15
### Fixed
- Shoulder panel with three stripes runs continuously to the cuff (short and long sleeves); long horizontal stripes.

## [0.3.5] - 2026-11-14
### Fixed
- Each sleeve has one continuous design around the arm; rotation and mirroring on sleeves.

## [0.3.4] - 2026-11-14
### Added
- Shorts/socks base can be dragged between layers.
### Fixed
- Rotation on sleeves is mirrored between arms; patterns on shorts/socks keep their proportions; thinner sock-cuff stripes.

## [0.3.3] - 2026-11-14
### Added
- Layers on the sleeves continue the shirt; copy/paste/duplicate layers (right-click); named shirt templates.
### Fixed
- Out-of-memory on the pattern grid.

## [0.3.2] - 2026-11-14
### Fixed
- V-stripes use the full shirt width for depth.

## [0.3.1] - 2026-11-14
### Added
- V-stripes and multi-colour bands; background remover in the logo cropper.
### Fixed
- Size and rotation of shapes and pen from the middle of the layer.

## [0.3.0] - 2026-11-14
### Changed
- New name **PES KitLab**, new icon, Inter font.
- Collar designs are now layers; sleeves reworked; settings reorganised; "Reset to defaults" replaces "Random".

## [0.2.41] - 2026-11-14
### Changed
- Short sleeve zone measured on the model; long sleeve aligned; sleeves with/without shoulders (curve and stitching); coloured preview grids; 12 new collars.

## [0.2.40] - 2026-11-14
### Added
- Single "Designs" menu (base designs, shapes, panels, cuffs, collars, graphics) with 3D previews; library folders in English.

## [0.2.39] - 2026-11-14
### Added
- Armband parallel to the sleeve hem; movable Sleeves row with mask; mask button by dragging; stitching on cuffs; shine on logos and numbers.

## [0.2.38] - 2026-11-14
### Added
- Long sleeves in the right place; armband glued to the sleeve; centred stitching and group stitching; layer lock.

## [0.2.37] - 2026-11-14
### Added
- Aligned side seam; per-layer stitching; new logo and number positions; "New kit" defaults per type; colour swapper; shirt tucked in; fabric on shorts/socks.

## [0.2.36] - 2026-11-14
### Fixed
- Long sleeves, armband, shoulders, panels, socks, pen, group masks, rotation.

## [0.2.35 to 0.2.30] - 2026-11-13
### Added
- English and Spanish interface (0.2.35); Settings tab (0.2.34); icon tabs and camera menu (0.2.33); single side panel with 3D previews (0.2.32); panels, cuffs and hems as graphics (0.2.31).
### Fixed
- Open side vents of the in-game shirt closed (0.2.30).

## [0.2.29 to 0.2.24] - 2026-11-13
### Changed
- 3D view uses the game's own shirt, sleeves and collar; tucked-in shirt; shorts without cuts; collars without artefacts, 14 designs and a short model list.

## [0.2.23 to 0.2.15] - 2026-11-12/13
### Added
- Pattern and graphics libraries by category (0.2.22); light/ambient menu (0.2.21); Logos and Numbers tabs (0.2.20); vector pen (0.2.19); full text tool (0.2.18); 26 base designs (0.2.17); common layer fields (0.2.16); layer list and PES-Master-style colour picker (0.2.15).

## [0.2.14 to 0.2.2] - 2026-11-12
### Added
- 20 new multi-layer templates; 16 blend modes, mirror and blur; panels as layers; layer groups; custom pattern and free drawing; 3D shine; export size 512–4096; extra cameras, auto-rotate and 3D snapshot; monochrome logo tool.
- Models re-exported with welded seams (no tears), 2D template = `KIT Template.png`.

## [0.2.0] - 2026-11-11
### Changed
- Rewritten in Tauri 2 + Rust with a WebGL2 compositor and Comet 3D models.

## [0.1.x] - 2026-11-07
- First version (Electron): editor, bulk generation, export, versions.
