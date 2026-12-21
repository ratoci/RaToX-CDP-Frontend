# Mixfile editor (maquette): design (approved 2026-12-20)

A shared editor for CDP mixfiles, used by every page that reads or writes one: the 16 SUBMIX mixfile processes, MULTIMIX CREATE and NEWMIX MULTICHAN. Pilot page: SUBMIX MIX.

The owner's brief (2026-12-15, 2026-12-20): a small DAW inside CDP, sophisticated but minimal, in the manner of the OpenMusic maquette. Sound blocks are placed freely in two dimensions. x is time. The y axis has switchable views (pan by default, then level, then free), and the same blocks are laid out again in each view. Blocks are not bound to tracks. The maquette area can be resized. The mixfile text stays faithful to CDP syntax and uses real file names.

Sources read: CDP8 `dev/submix/ap_mix.c` (usage and file format text), `dev/submix/mixshuf*.c`, `dev/cdp2k/tklib1.c` (`get_level`), `dev/standalone/newmix.c`, `dev/standalone/multimix.c`, `include/standalone.h`; Sound Loom `_gui/_qikedit.tcl` (its mixfile editor, QikEdit); the SUBMIX pages already on main. Facts marked *verified* were checked by running `submix`, `newmix` and `multimix` from npm cdp-wasm 0.7.0 in Node.

## 1. The 18 processes, by what they do with a mixfile

| Role | Processes | Input | Output |
|---|---|---|---|
| **Render** a mixfile to sound | SUBMIX MIX (pilot), NEWMIX MULTICHAN | mixfile + its sounds | WAV |
| **Inspect** a mixfile | SUBMIX TEST, GETLEVEL (3 modes), FILEFORMAT | mixfile (FILEFORMAT: none) | printed text, or a text file (GETLEVEL 2–3) |
| **Make** a mixfile from sounds | SUBMIX DUMMY (3 modes), ONGRID, ATSTEP, SYNC and SYNCATTACK (with a sound list), MULTIMIX CREATE (8 modes) | sound list (+ grid file, step, levels) | mixfile |
| **Change** a mixfile | SUBMIX ATTENUATE, PAN, SHUFFLE (7), SPACEWARP (8), TIMEWARP (16), SYNC and SYNCATTACK (with a mixfile), ADDTOMIX, MODEL | mixfile (+ sounds for ADDTOMIX, MODEL) | mixfile |

So the editor has two jobs: edit a mixfile by hand (MIX, NEWMIX MULTICHAN, and the input of every "change" page), and show a mixfile that CDP wrote (every "make" and "change" page), with a link to open it in SUBMIX MIX or NEWMIX MULTICHAN.

## 2. The two mixfile formats

**Standard mixfile** (SUBMIX). One line per sound entry:

```
name  time  chans  level                                   (mono or stereo, no pan)
name  time  1      level  pan                              (mono)
name  time  2      left_level  left_pan  right_level  right_pan   (stereo)
```

**Multichannel mixfile** (NEWMIX MULTICHAN, written by MULTIMIX CREATE, TANGENT, TRANSIT). A first line with the output channel count (up to 64), then one line per entry with routes `in:out level`, any number of them:

```
8
name  time  chans  1:1 1.0  1:8 0.5  ...
```

Behaviour that the editor must respect:

| Fact | Status |
|---|---|
| Lines need not be in time order. Blank lines are ignored. A line starting with `;` is a comment. | usage; verified |
| Level is a gain (`0.5`) or dB (`-3dB`). Both formats accept levels above 1. | verified |
| SUBMIX refuses a negative level (the whole mixfile is refused). | verified |
| Pan is a number; below −1 or above 1 means hard left or right and quieter. Pan can also be the words `L`, `C`, `R`: DUMMY and SYNC write them, MIX accepts them. | verified |
| SUBMIX accepts only mono and stereo sounds; a 4-channel sound refuses the whole mixfile. SUBMIX refuses a multichannel mixfile (TANGENT-002). | verified |
| Silence before the first entry is skipped: a mix whose first sound enters at 2 s starts at 2 s. | usage; verified |
| Only mono sounds without pan, or all panned hard to one side: the output is mono. Otherwise stereo. | usage; verified (hard left → mono) |
| A file name with a space refuses the whole mixfile (SUBMIX and NEWMIX). Bare names (`bell.wav`, no folder) work. | verified |
| All sounds must have the same sample rate. | usage |
| Processes that rewrite a mixfile (TIMEWARP, ATTENUATE, SPACEWARP tested) drop the comment lines, and their line numbers (`-s`/`-e` start and end line) count sound lines only. | verified |
| NEWMIX usage says levels are −1 to 1; the engine refuses any negative level and accepts levels above 1. | verified, proposed **NEWMIX-001** |

Sound Loom's QikEdit is the historical precedent: a list of mixfile lines, with time and level tools, a time grid, Max sample, and **mute by turning a line into a comment** (`;` in front). This design keeps that last idea (section 4.4).

## 3. The page: layout

```
┌ SUBMIX MIX ─ submix mix ───────────────────────────────────────────────────────┐
│ Sounds  [+ Load sounds]                     View: (•) Pan  ( ) Level  ( ) Free   │
│  bell_a.wav  1 ch 2.31 s                    Show: [Waveform ▾]  Snap: [Grid 0.1 s]│
│  drone.wav   2 ch 9.80 s                                                         │
│  ? kick.wav  missing                        ┌──────────────────────────────────┐ │
│                                          L  │  ▒▒bell_a▒▒      ▓▓drone L▓▓▓▓▓▓▓ │ │
│                                             │        ▒▒bell_a▒▒                │ │
│                                          C  │┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄│ │
│                                             │   ░░kick░░                       │ │
│                                          R  │                  ▓▓drone R▓▓▓▓▓▓▓ │ │
│                                             └──────────────────────────────────┘ │
│                                             0 s     2 s     4 s     6 s     8 s  │
│                                             ════════ drag grip: maquette height ═│
│ Selected: drone.wav at 2.00 s · L level 0.8 pan −0.9 · R level 0.8 pan 0.9       │
│ Mixfile (CDP text)  [Save mixfile] [Download mixfile + sounds (ZIP)]  [Test] [Get level]│
│  bell_a.wav 0.00 1 1.0 -0.80 …                                                   │
│ Common settings: Start (-s) End (-e) Attenuation (-g) Alternative algorithm (-a) │
│ [Render]  result player with playback cursor on the maquette                     │
└──────────────────────────────────────────────────────────────────────────────────┘
```

Three parts, one model: the **maquette** (full width), the **tables of lines and sounds** (below it), the **mixfile text** (below). Every edit in one part shows at once in the other two. (Built: the pool first sat left of the maquette; after the owner's hand test, 2026-12-20, it moved below so names have room and the maquette gets the full width.)

## 4. The maquette

### 4.1 Blocks

- One block per mixfile line. x = entry time, width = the sound's length.
- A stereo line is one block made of **two strips**, one per channel, because a stereo line has a level and a pan for each channel. In the pan view the two strips sit at their own pans and are joined by a thin bar; dragging the block moves both, dragging one strip moves that channel only.
- A multichannel line (NEWMIX) is one block with one strip per route (see 4.3).
- Block content, chosen for the whole maquette: **none**, **waveform** (default) or **spectrum** (a small spectrogram computed in the page, display only, computed once per sound and only when that view is chosen).
- Name, level and pan are written on the block when it is wide enough; otherwise in the status line under the maquette.
- A line whose sound is not loaded yet is drawn hatched, with its length unknown (marked with an open end). The text can still be edited and saved; Render waits until every sound is loaded.

### 4.2 The y views

The same blocks, laid out again. The view changes only where the blocks are drawn, never the mixfile.

| View | y axis | What a vertical drag changes |
|---|---|---|
| **Pan** (default, standard mixfiles) | left at top, centre, right at bottom. The bands beyond hard left and hard right are shaded and labelled "hard left, quieter" (pan below −1, above 1). `L`, `C`, `R` words are drawn at −1, 0, 1. | pan |
| **Level** | level in dB, 0 dB line marked, range −60 dB to +12 dB, zoomable | level |
| **Free** | no meaning for CDP: the owner places blocks where they like (groups, sections, layers) | nothing in the mixfile |
| **Space** (default, multichannel mixfiles) | output channels 1…N from top to bottom, as the speakers are numbered | routes (4.3) |

A horizontal drag always changes the entry time. Shift locks the drag to one axis.

Free positions are not CDP data. They are stored with the page state (preset), not in the mixfile (question 1).

### 4.3 Multichannel lines (NEWMIX MULTICHAN)

A multichannel line can send each input channel to any number of outputs. In the Space view each route is a strip at its output channel's row, joined to the other strips of the same block. Selecting a block opens the shared **Speaker layout view** (from MCHANPAN) beside the maquette: click a speaker to add or remove a route for the chosen input channel, drag on the speaker to set its level. The route list stays editable as numbers.

### 4.4 Editing

- **Add**: drag sounds from the pool, or drop WAV files from the Finder directly onto the maquette at the drop point (a new line: level 1, pan where dropped).
- **Move**: drag. **Duplicate**: Option-drag (a new line). **Delete**: Backspace.
- **Mute**: M, or the block's menu. A muted line is written with `;` in front, as Sound Loom does: it stays in the saved mixfile and CDP ignores it (question 2). Muted blocks are drawn faint.
- **Select**: click, Shift-click, or drag a rectangle in an empty part. A selection moves, mutes or changes level together.
- **Exact values**: double-click a block for its line inspector: time, each level (gain or dB, kept as written), each pan, or the routes. Native names and ranges beside each field, as on every page.
- **Snap**: time grid (seconds, or beats at a tempo, as Sound Loom's MM), snap to other blocks' starts and ends, pan snap to L/C/R. Each switch independent; all off by default.
- **Undo / redo** for every edit, text edits included.
- **Zoom**: wheel or trackpad pinch for time, a time range bar under the axis; the Level view also zooms vertically.
- **Resize**: a drag grip under the maquette sets its height (same look as the curve graph grip, but its own size, kept in the page state); an **Expand** button fills the browser window, Esc returns.

### 4.5 Listening

All mix audio comes from CDP: Render runs `submix mix` (or `newmix multichan`) and the result plays in the Result player, with a playback cursor over the maquette. **Play from here**: click the time axis with Option, the page renders with `-s` from that time (CDP's own test option; the status says so). Clicking a sound in the pool plays that sound alone, unprocessed. There is no live mixing in the browser: a preview that is not CDP's mix would mislead.

### 4.6 What the page shows of CDP's rules

- The part before the first entry is shaded, labelled "CDP skips this silence".
- The expected output channel count (mono, stereo, or N) is shown above the maquette, from the rule in section 2.
- **Get level** runs `submix getlevel 1` (and mode 2 on request) and marks the clipping places on the time axis in red. The suggested gain can be put into Attenuation (`-g`) with one click.
- **Test** runs `submix test` and shows its message. The page's own parser also marks a faulty line in red in the text and on the maquette before any render.

## 5. The mixfile text: CDP text is the source

- The page keeps the mixfile as lines. A block edit rewrites only its own line; the other lines keep their exact text (number format, dB or gain, `L`/`C`/`R`, spacing, comments). Loading a mixfile and saving it without change gives the same bytes.
- The text panel is editable. A text edit is parsed again and the blocks follow; a line the parser cannot read stays as text, marked, and is not drawn.
- **Real file names**: each loaded sound gets its CDP name, the file name with spaces and characters CDP cannot read replaced by `_`, a repeated name getting `-2` (the rule already used on the TANGENT pages). The page stages each sound under that bare name, so the mixfile that CDP reads, and the one you save, carry the real names. No `/in1.wav` aliases.
- Loading an existing mixfile: its names are listed in the pool as missing; loading several WAVs (or a folder) matches them by name.
- Downloads: **Save mixfile** (the text as shown), **Download mixfile + sounds (ZIP)** (with a README giving the command), and the rendered WAV.

## 6. The other pages

Each page uses the same editor; only its parameters and its role differ.

| Page | What the editor does |
|---|---|
| NEWMIX MULTICHAN | As SUBMIX MIX, with the Space view, routes and the speaker layout; output channel count edited at the top. |
| TEST, GETLEVEL | Edit or load a mixfile; Run shows CDP's message. GETLEVEL 2–3 marks the clipping times on the maquette and offers the text file. |
| FILEFORMAT | No input. Shows CDP's printed format text, with a link to SUBMIX MIX. |
| DUMMY, ONGRID, ATSTEP, SYNC, SYNCATTACK (sound list), MULTIMIX CREATE | Sounds in an ordered list (drag to reorder). Render = CDP writes the mixfile; the maquette shows it, read-only, with **Open in SUBMIX MIX** (or NEWMIX MULTICHAN). ONGRID: the grid times are edited as markers on the time axis. ATSTEP, MULTIMIX 3 and 7: the step is drawn between entries. |
| ATTENUATE, PAN, SHUFFLE, SPACEWARP, TIMEWARP, SYNC, SYNCATTACK (mixfile) | The input mixfile is edited in the maquette. Start and end line (`-s`, `-e`) are set by selecting blocks (counted as CDP counts them: sound lines only). After Render, CDP's output is drawn over the input as a second layer, with a thin line from each old block to its new place, and the output opens in SUBMIX MIX. PAN: the pan curve is drawn in the Pan view itself. SPACEWARP: the Q1–Q2 range is a band in the Pan view. Comments and muted lines that CDP drops are listed. |
| ADDTOMIX, MODEL | Input mixfile in the maquette, the added or replacement sounds in the pool. Output as above. |

## 7. Code structure

- **`CDP.mixfile`**: parse and write both formats, line by line, keeping the original text of every line. Used by the editor and by the tests. A round-trip test runs it on every mixfile CDP writes in the scenarios (DUMMY, SYNC, MULTIMIX, TIMEWARP …) and on the TANGENT and TRANSIT mixfiles.
- **`CDP.modules.maquette`**: the interface module (pool, maquette, views, text panel, speaker layout for multichannel). Options: `format` (standard or multichannel), `role` (edit, show, transform), `views`, `lines` (whether start and end line selection is offered).
- Both live in a new file `library/cdp-lib/maquette.js`, loaded only by the mixfile pages after `cdp-lib.js` (question 3). The other 470 pages load nothing new and keep their reports; the test runner picks the `pages` tier for the mixfile pages.
- The module supplies `inputFiles()` (sounds under their CDP names plus the mixfile), the same hook the TANGENT and TRANSIT pages already use, so `cdp-lib.js` needs no change.
- Catalogue and interface module map updated in the build PR.

## 8. Build order

1. **Claude**: `CDP.mixfile` with its round-trip tests, the maquette module, the SUBMIX MIX page and its scenarios (renders compared with a direct cdp-wasm run of the same mixfile).
2. **Claude**: NEWMIX MULTICHAN (Space view, routes, speaker layout), because it fixes the multichannel half of the module.
3. **Brief for ChatGPT**: the other 16 pages, which only configure the module (section 6). Claude reviews and merges.

(question 4)

## 9. Engine notes found so far

- **NEWMIX-001** (verified, documentation and engine): usage says levels are −1 to 1; the engine refuses any negative level ("not of correct type") and accepts levels above 1. The page allows 0 and above.
- Behaviour, recorded on the pages without a fault ID: silence before the first entry is skipped; SUBMIX refuses negative levels; rewriting processes drop comment lines and count only sound lines.
- The next SUBMIX fault ID is SUBMIX-011.

## 10. Questions for the owner

1. **Free view positions**: keep them in the page state (preset), not in the mixfile? *Recommended: yes.* The mixfile stays clean CDP text. The alternative, a comment line per block, would be lost whenever a CDP process rewrites the file.
2. **Mute**: write a muted line with `;` in front, as Sound Loom does, so it stays in the saved mixfile and CDP ignores it? *Recommended: yes.*
3. **Where the code lives**: a separate file `maquette.js`, loaded only by the mixfile pages, instead of adding it to `cdp-lib.js`? *Recommended: yes.* It keeps the other pages untouched and the tests short. This is a small exception to the rule that shared modules go in `cdp-lib.js`; AGENTS.md would say so.
4. **Who builds what**: Claude builds SUBMIX MIX and NEWMIX MULTICHAN, then writes the ChatGPT brief for the other 16? *Recommended: yes.*

## 11. Owner decisions (2026-12-20)

Yes to all four recommendations:

1. Free view positions are kept in the page state (preset), not in the mixfile.
2. A muted line is written with `;` in front.
3. The editor code lives in `library/cdp-lib/maquette.js`, loaded only by the mixfile pages.
4. Claude builds SUBMIX MIX and NEWMIX MULTICHAN, then writes the ChatGPT brief for the other 16 pages.

## 12. Found while building the pilot (SUBMIX MIX)

- **SUBMIX-011** (verified, engine fault, `setupmix.c` `check_right_pan`): in a stereo line, the right channel's pan word `C` is read as 0.5, not centre. `1 L 1 C` renders the same as `1 L 1 0.5`. The maquette draws it at 0.5 and the inspector flags it.
- Pan words are read by their first letter only (`Left` = `L`). dB levels are clamped to ±96 dB.
- File names: leading digits, `(`, `)`, `-` work; a name without an extension or with a non-ASCII letter refuses the whole mixfile. The page's CDP names keep letters, digits and `_ . ( ) + -`.
- The pilot's Get level runs mode 1 only; clipping marks (modes 2–3) come with the GETLEVEL page.

## 13. NEWMIX MULTICHAN (built 2026-12-20)

- Page `NewmixMultichan.html` (family MULTICHANNEL), the same module with `format: 'multichannel'` and the mixfile staged as `/mixfile.mmx`.
- Space view by default: one strip per route at its output channel; a vertical drag of a strip changes that route's output. An **Output channels** field rewrites the first line; lines that then route beyond the count are marked as errors (undo restores).
- The speaker layout is a small ring of its own beside the line inspector, not MCHANPAN's path editor (which edits pan paths, not routes): choose an input channel, click a speaker to add or remove that route, drag up or down on a routed speaker to change its level (0.25 dB per pixel). Other inputs' routes show as small dots. The inspector has Add route and Remove (a line keeps at least one route).
- **Between speakers** (owner's hand test): CDP routes whole input channels to whole output channels (`newmix.c` stores integer in:out pairs), so a place between speakers is not a CDP value. Clicking or dragging on the ring between two speakers replaces the chosen input's routes with two routes at an equal-power split (cos / sin of the fraction × 90°; within 3 % of a speaker, one route at 1.0). Undo restores the old routes.
- Layout (owner's hand test): the speaker ring (380 px column, a little larger than before, dB labels kept inside) sits in one row with the lines and sounds tables, under the line inspector.
- No Test or Get level: both are SUBMIX programs, which refuse multichannel mixfiles. newmix has none.
- See §14 for MULTIMIX CREATE.
- Verified with cdp-wasm 0.7.0: unrouted input channels are left out; routes to one output add up; `-g0` gives silence; output 32-bit float; leading silence skipped; a route without a level (the manual's own example line) refuses the mixfile.

## 14. MULTIMIX CREATE (built 2026-12-20)

- Page `MultimixCreate.html` (MULTICHANNEL), the module with `role: 'create'`. The sounds table is the ordered list CDP receives: ↑ ↓ reorder, + uses a sound once more (modes 6 and 7 may repeat a file), ✕ removes it.
- Render runs CDP's two commands, as the TANGENT pages do: `multimix create <mode> <sounds…> /out.mmx [params]`, then `newmix multichan /out.mmx /out.wav`. The sounds go to CDP by their CDP names, so the mixfile names them as the ZIP does.
- The maquette shows the mixfile CDP wrote, read-only (select and look; no drag, keys, speaker edits or text edits). **Open in NEWMIX MULTICHAN** hands the mixfile and its sounds to that page in a new tab (IndexedDB; sounds are too large for localStorage), ready to edit and render.
- Engine `engines/multimix.js` added: `multimix.wasm` from npm cdp-wasm 0.7.0, unchanged.
