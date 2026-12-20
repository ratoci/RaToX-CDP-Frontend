# Brief: the 15 SUBMIX mixfile pages

For ChatGPT. Written by Claude, 2026-12-20. Checked against `main` at bc90694 (PR 90, mixfile editor merged).

## Goal

Build a faithful page for each SUBMIX process that reads or writes a mixfile, using the shared mixfile editor (the maquette) that SUBMIX MIX already uses. Standard (stereo) mixfile format only.

All work goes on **one branch, `chatgpt/submix-mixfile-pages`, one pull request, one commit per batch** (batches below, in order). Do not merge.

## Read first

1. `AGENTS.md` (rules, tests, merging), `README.md` ("Adding a transformation").
2. `docs/proposals/mixfile-editor-design.md`: the approved design. Section 6 says what the editor does on each of these pages; section 2 lists the mixfile rules.
3. `library/cdp-lib/maquette.js` (the header comment lists the API), `library/defs/submixmix.js` (the pilot page), `library/tests/render/submixmix.js` (its scenarios: how a test loads sounds into the maquette and sets the mixfile text).
4. `library/defs/submix-common.js` (family helpers) and the 9 SUBMIX pages already on `main` (`library/Submix*.html`).
5. `docs/CDP-interface-modules.md`: the Named modules table (Text result with `openIn`, Printed result, Pan lane, Labelled sources), and the SUBMIX rows of the fault register.
6. CDP8 source: `dev/submix/ap_mix.c` (usage texts, `usage2`), `dev/submix/mixshuf0.c`, `mixshuf1.c`, `mixshuf2.c`, `syncatt.c`, `setupmix.c`, `mixprepro.c`; mode counts from `get_maxmode()` in `dev/cdp2k/tklib1.c`.

## Not in this brief

- MULTIMIX CREATE and NEWMIX MULTICHAN (multichannel mixfiles). Claude builds them in another thread; that work also changes `maquette.js` (the multichannel half). Keep your changes to `maquette.js` additive and in clearly separate functions so the two merge cleanly.
- SUBMIX MIX and the 8 plain SUBMIX pages already on `main`. Do not change their behaviour.

## The 15 processes

Mode counts from the source. Every one of these was run once in Node with cdp-wasm 0.7.0 on 2026-12-20 and works (the commands below are the ones tried).

| Batch | Page | Process | Modes | Input → output | Command tried |
|---|---|---|---|---|---|
| 2 | `SubmixTest` | TEST | – | mixfile → printed message | `submix test m.mix` → "MIX SYNTAX IS CORRECT." |
| 2 | `SubmixGetlevel` | GETLEVEL | 3 | mixfile → printed (1), text file (2, 3) | `submix getlevel 3 m.mix o.txt` |
| 2 | `SubmixFileformat` | FILEFORMAT | – | nothing → printed text | `submix fileformat` prints the format text and exits with −1 (usage-only exit): show the text, do not report it as an error |
| 3 | `SubmixDummy` | DUMMY | 3 (manual 2) | sounds → mixfile | `submix dummy 3 a.wav b.wav o.mix` |
| 3 | `SubmixOngrid` | ONGRID | – | sounds + grid file → mixfile | `submix ongrid a.wav b.wav o.mix grid.txt` |
| 3 | `SubmixAtstep` | ATSTEP | – | sounds + step → mixfile | `submix atstep a.wav b.wav o.mix 0.3` |
| 3 | `SubmixSync` | SYNC | 3 (manual 2) | sound list **or** mixfile → mixfile | `submix sync 1 list.txt o.mix`; `submix sync 3 m.mix o.mix` (mode 3 set every start to 0: confirm in the source what it syncs) |
| 3 | `SubmixSyncattack` | SYNCATTACK | – | sound list **or** mixfile → mixfile | `submix syncattack m.mix o.mix` (`-wDIV` 2/4/8/16/32, `-p`; a sound list may give two search times after a name) |
| 4 | `SubmixAttenuate` | ATTENUATE | – | mixfile → mixfile | `submix attenuate m.mix o.mix 0.5 -s2` |
| 4 | `SubmixPan` | PAN | – | mixfile + pan (number or breakpoint) → mixfile | `submix pan m.mix o.mix pan.brk` |
| 4 | `SubmixShuffle` | SHUFFLE | 7 | mixfile → mixfile | mode 7 refuses a new name with another channel count (correct) |
| 4 | `SubmixSpacewarp` | SPACEWARP | 8 | mixfile → mixfile | `submix spacewarp 3 m.mix o.mix -1 1`; `… 8 m.mix o.mix 2` |
| 4 | `SubmixTimewarp` | TIMEWARP | 16 | mixfile → mixfile | `submix timewarp 16 m.mix o.mix 1.2` |
| 5 | `SubmixAddtomix` | ADDTOMIX | – | mixfile + sounds → mixfile | `submix addtomix m.mix b.wav o.mix` (adds the sound at the mix end, level 1, pan C) |
| 5 | `SubmixModel` | MODEL | – | mixfile + sounds → mixfile | one replacement sound per mixfile line, same channel count |

Facts found during the check, to verify and record:

- **Names on the command line.** CDP writes a sound's name into the output mixfile exactly as it was given on the command line or in the sound list (`/a.wav` stays `/a.wav`). Stage the sounds under their CDP names (the maquette already does this) and pass **bare names** (`a.wav`), so the written mixfile carries the real names and opens in SUBMIX MIX.
- **SPACEWARP usage text** lists `1-2 … Q` and `4-6 … Q1 Q2` but describes mode 3 with Q1–Q2 too; mode 3 accepted `-1 1`. Follow the source; if the usage is wrong, record a fault ID.
- **MODEL error message**: refusing a mono sound for a stereo line, CDP said "channel count in line 19 of mixfile" for line 3. In `ap_mix.c` (~line 1881) `m` is the index into the word store, not a line number. Confirm and record as **SUBMIX-012** (message fault). Next free ID after that: SUBMIX-013.
- Rewriting processes drop comment lines (so a muted `;` line disappears) and count `-s`/`-e` in sound lines only (see the design note, section 2).

## Batch 1: maquette options (`maquette.js` only)

Add, as options that keep SUBMIX MIX exactly as it is (its report must not change):

1. **`role`**: `'edit'` (default, today's behaviour), `'list'` (sounds only: the sound table becomes an ordered list, drag to reorder, no mixfile; the module supplies the names in order for the command line), `'none'` (no input; FILEFORMAT does not need the module at all, so this may be unnecessary).
2. **`lines: true`**: selecting blocks sets the page's start and end line fields (`-s`, `-e`), counted as CDP counts them (sound lines only, comments and blank lines skipped). Show the selected range on the maquette.
3. **Output layer**: after Render, a page whose output is a mixfile gives the written text to the module (`showOutput(text)`). The module draws the output blocks over the input blocks, faint input underneath, with a thin line from each input block to its new place (match lines by order). Below it: the output text, read-only, **Save mixfile**, **Download mixfile + sounds (ZIP)**, and **Open in SUBMIX MIX**. A make page (no input mixfile) shows the output blocks alone.
4. **Open in SUBMIX MIX**: use `CDP.handoff.send('SubmixMix.html', {key: 'submixmix', file: 'mixfile', text, name, from})`. On SUBMIX MIX the module takes it with a `loadText(file, text)` hook (the page shell already calls `loadText` on every module for a handed file). The sounds are not handed over: SUBMIX MIX lists them as missing until they are loaded (existing behaviour); the message under the maquette says so.
5. **Lines CDP dropped**: on a rewriting page, list the comment and muted lines of the input that the output no longer has.

Add the new options to the module's header comment and to `docs/CDP-interface-modules.md` (Named modules row and "Using a module in a definition" row). No change to `cdp-lib.js`. If something cannot be done without changing `cdp-lib.js`, stop and say what in the PR description (AGENTS.md rule: shared changes wait for review).

## Batches 2–5: the pages

Model page: `defs/submixmix.js`. Same header, breadcrumb (`S.paths`), family `SUBMIX`, CamelCase file names as in the table above. Per page:

- **Inspect (batch 2).** TEST and GETLEVEL: the maquette in edit role (a mixfile to load or write), Run gives CDP's printed text (Printed result module). GETLEVEL modes 2–3 also write a text file: show it (Text result) and mark each clipping time it lists on the maquette time axis, in red. `-s`/`-e` are times (seconds) here, not lines. FILEFORMAT: no input; the printed format text, and a link to SUBMIX MIX.
- **Make (batch 3).** DUMMY, ONGRID, ATSTEP: the sound list (role `'list'`). ONGRID: the grid file in the Data files panel, plus the grid times drawn as markers on the time axis (the `x` prefix marks a used time; names may follow a time: keep them in the text). ATSTEP: step as a number with its range from the source. SYNC and SYNCATTACK: a Choice "Input: sound list / mixfile"; the sound list is a text file of names (written by the page from the ordered list; SYNCATTACK allows two times per name, edit those in the list). Output: the output layer, Open in SUBMIX MIX.
- **Change (batch 4).** ATTENUATE, PAN, SHUFFLE, SPACEWARP, TIMEWARP: the input mixfile in the maquette (edit role) with `lines: true` where the process has `-s`/`-e`. Output: the output layer. Extras: PAN's pan value is a Type 1 curve (Pan lane module, −1 to 1 and beyond as the source allows); draw the curve in the Pan view as well if it fits without new shared code. SPACEWARP: Q1–Q2 as a band in the Pan view; mode 8's Q is a line number, chosen by clicking a block. SHUFFLE mode 7: the new name is a loaded sound (pick from the sound table); `-x` as a switch. TIMEWARP: Q per mode with the source's ranges.
- **Add and replace (batch 5).** ADDTOMIX: input mixfile in the maquette, the added sounds as an ordered list. MODEL: input mixfile, then one replacement sound per mixfile line in order, shown beside each line in the line table; check the channel counts before Render. Output: the output layer.

Every page:

- Native names and ranges beside every control (AGENTS.md "Page conventions"). Modes, ranges and flags from the source; where usage text and source differ, follow the source and record a fault ID.
- An **Engine notes** panel: the facts above that apply, plus anything you find. Do not invent faults: a fault ID needs a source reference and, where possible, a run that shows it.
- Use the maquette's `problem()` and the page's `check()` so that CDP's refusals (negative level, mono sound for a stereo line, missing sound, name with a space) are explained before Render.
- `transformCommand` as in `submixmix.js` where needed, so staged sound paths that are not command arguments are dropped.

## Batch 6: housekeeping

1. **Engine notes on two pages from PR 86.** PR 86's review found two new pages without an Engine notes panel; the doc lint now lists `SubmixMergemany` and `Specgrids` among them (also seven REPITCH pages: `RepitchAnalenv`, `RepitchInsertsil`, `RepitchInsertzeros`, `RepitchInterp`, `RepitchNoisetosil`, `RepitchPchtotext`, `RepitchPitchtosil`). Add an Engine notes panel to `SubmixMergemany` and `Specgrids` with what the source shows (input rules, refusals, output format). For the REPITCH pages, add notes only where there is something true to say; otherwise leave them.
2. `docs/CDP-interface-modules.md`: new fault IDs in the register; the maquette row lists the new pages. Interface module map (`docs/Interface-module-map.md` and `.html`): the new pages under the maquette.
3. `README.md` page count. Check that the 15 pages appear under SUBMIX in the master index (`localhost:8000`).
4. `node library/tools/doc-lint.js` and commit `library/DOC-LINT.md`.

## Tests

- A scenario file `library/tests/render/<key>.js` per page, modelled on `submixmix.js` (`prepareInputs` loads the sounds through `#mqSounds` and sets the mixfile text). The test sounds are in `library/tests/wav/` (`mono-a.wav`, `mono-b.wav`, `stereo.wav`).
- One scenario per mode; one per flag; one `problem` scenario per `check` message. For pages that write a mixfile, compare the page's output text with a direct cdp-wasm run of the same command (the runner's text-result comparison; `textOutput: '/out.mix'` names the file, see the header of `library/tests/render.js`), and check that the output parses with `CDP.mixfile.parse` and writes back unchanged (round trip).
- Setup in a fresh clone: `npm install`, then `npx playwright install chromium`.
- `git fetch`, then `node library/tests/run.js`. It must pick the **pages** tier (maquette.js belongs to the mixfile pages) and end with `All passed.` If it picks **full**, you changed a shared file: undo that. SubmixMix must keep its committed report unchanged.

## Git

1. `git checkout main && git pull`, then `git checkout -b chatgpt/submix-mixfile-pages`.
2. One commit per batch, message `SUBMIX mixfile pages, batch N: <what>`. Do not squash, rebase or force-push.
3. After each batch: `git push -u origin chatgpt/submix-mixfile-pages`. After the first push, open the pull request into `main` (title "SUBMIX mixfile pages (15) with the maquette", marked as draft until the last batch). If the push fails because github.com cannot be reached, stop and tell the owner; they publish the branch from GitHub Desktop.
4. Never push to `main`, never merge. Claude reviews and merges.

## PR description

Pages and modes; the new maquette options; faults found (ID, one line, source file); anything left out and why; the last lines of `run.js` (tier, page count, time, result); what the owner should try by hand; a short list of interface ideas not built.

## Stop rules

- A page that needs a change to `cdp-lib.js` or another shared file: leave it out, finish the rest, explain in the PR.
- A process that does not run in cdp-wasm 0.7.0 the way this brief says: leave it out, explain, include the command and CDP's message.
