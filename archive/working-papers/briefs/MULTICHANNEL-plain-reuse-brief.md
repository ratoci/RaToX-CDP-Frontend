# Brief: plain MULTICHANNEL pages and M-C TOOLKIT (faithful pages)

For ChatGPT. Written by Claude, 2026-12-15.

## Goal

Faithful pages for the MULTICHANNEL processes that need no new interface, plus the plain M-C TOOLKIT utilities. The sorting comes from the design overview (`/mnt/project-files/multichannel/remaining-design-overview.md`; the person can give you a copy): "plain" = standard page + the shared multichannel monitor; "reuse" = existing modules with small, process-specific additions.

The processes with their own design are **not** in this brief. Claude is building CRYSTAL in parallel.

## Do not touch shared code

Do not change `cdp-lib.js`, `cdp-lib.css`, `engines/core.js`, `legal.js`, `render.js`, the test runners, `serve.py` or `index.html`. Claude's CRYSTAL work changes shared code at the same time, and two branches editing it would conflict.

- Use the existing interface modules as they are (Fixed number, Integer, Choice, Boolean, Type 1 curve, File or auxiliary table, Labelled sources, Ordered source bank, Source regions, Result player, Multichannel monitor, Result file set).
- Small process-specific helpers go in the definition, or in a family file `library/defs/mchan-plain-common.js` that only these pages load (as `defs/spectral-common.js` and `defs/submix-common.js` do). Do not edit `defs/mchanpan.js`.
- If a page cannot be built without a change to a shared file or to an existing module, **stop on that page**, leave it out of the PR, and write in the PR description what change it needs and why. The person decides.
- New pages appear in the index through `serve.py`'s page list (`<meta name="cdp-family">`); you do not edit `index.html`.

## Processes, in this order, one pull request per batch

Families are CDP's own: MULTICHANNEL and M-C TOOLKIT stay separate (`<meta name="cdp-family" content="MULTICHANNEL">` or `"M-C TOOLKIT"`). Do not merge or rename families. Page names in CamelCase.

### Batch 1: `chatgpt/mchan-plain` — MULTICHANNEL, 5 pages

| Page | CDP command | Notes |
|---|---|---|
| `Mton` | `mton mton infile outfile outchans` | Mono in, N identical channels out. Find the `outchans` range in `mton.c`. |
| `Mchstereo` | `mchstereo mchstereo infil1 [infil2 ..] outfile ochandata ochans pregain [-s]` | Several **stereo** inputs (Labelled sources with `more`, stereo check). `ochandata` = one output channel per input, written as the native text file; one Integer per input row is enough. `ochans` 2–16, `pregain` 0–1, `-s` Boolean. Check in the source whether `ochandata` is a file or inline numbers. |
| `StransMulti` | `strans multi 1–4 ...` | Like MODIFY SPEED (`defs/speed.js`) but for multichannel input. Mode 1 speed, mode 2 semitones (both time-varying, `-o` = breakpoint times read as output times), mode 3 accel/goaltime/`-s`starttime, mode 4 vibfrq/vibdepth (time-varying). Reuse the SPEED page's curve setup; keep SPEED-002 in mind (times on the same sample frame). |
| `Mchanrev` | `mchanrev mchanrev infile outfile gain roll_off size count outchans centre spread` | The usage text lists the arguments in a different order than it describes them: take the **argument order and defaults from `mchanrev.c`**, not from the usage text, and record it. `centre` 1–N (fractional; below 1 lies between N and 1), `spread` fractional. Plain number fields are enough; no ring editor in this task. |
| `Flutter` | `flutter flutter inf outf chanseq freq depth gain [-r]` | Multichannel input. `chanseq` = text file, one chanset per line, channels of the input file; File or auxiliary table (plain text) with a `check` that mirrors CDP's reader (channel numbers within the input's channel count). `freq` and `depth` (0–16) time-varying, `gain` 0–1, `-r` Boolean. |

### Batch 2: `chatgpt/mchan-reuse` — MULTICHANNEL, 5 pages

| Page | CDP command | Notes |
|---|---|---|
| `Mchiter` | `mchiter iter 1|2 ...` | Mode 1 `outduration`, mode 2 `repetitions`. Options `-d -r -p -a -f -g -s` in their CDP order; seed in Common settings as `Random seed`. The engine side module `engines/mchiter.js` already exists (loaded by Iterate): check that it contains the `mchiter` program before adding anything. |
| `Mchshred` | `mchshred shred 1|2 ...` | Mode 1 mono in + `outchans`; mode 2 multichannel in, no `outchans`. `scatter` 0–K where K = duration / chunklen: copy that check into `check:` with CDP's message. Random from the clock: tests use `random: true`. |
| `Mchzig` | `mchzig zag 2 infile outfile timefile outchans [-ssplicelen] [-a]` | **Mode 2 only.** Mode 1 is an own-design process: show it in the mode chooser, disabled, labelled "later" (as MCHANPAN does with its later modes). `timefile` = list of source times; use the Source regions module only if it can write a plain list of times without a change; otherwise a File or auxiliary table with a `check`: each step > 3 × splicelen (CDP's rule), and `-a` needs 5 or more `outchans`. |
| `FrameShift` | `frame shift 3–8 ...` | **Modes 3–8 only.** Modes 1–2 (snake rotation) are own design: disabled, "later". Mode 3 `reorient` (a list of all input channels, each once: check it), mode 4 `mirrorplane` (whole or .5 values, N.5 = between N and 1), mode 5 `-b`, mode 6 `swapA swapB`, mode 7 `chaninfo` (one channel or a file of channels) + time-varying `gain`, mode 8 `-b` (BEAST numbering). Check in `frame.c` whether mode 3's list is inline or a file. |
| `Panorama` | `panorama panorama 1|2 infile infile2 [...] outmixfile ...` | Several **mono** inputs (more than one). Mode 1 `lspk_cnt lspk_aw` (190–360); mode 2 `lspk_positions` text file (3–16 angles, 0–360 clockwise from front). `sounds_aw` ≤ `lspk_aw`, `sounds_ao` only when `sounds_aw` < `lspk_aw`, `config` must divide the number of inputs, `-r` rand 0–1, `-p`, `-q`. Copy these as `check:` rules. **Output is a mixfile**: show its text with `textResult` and offer the download. Do not render the mix; that waits for the mixfile editor. Say so in the page intro. |

### Batch 3: `chatgpt/mctoolkit-plain` — M-C TOOLKIT, 8 pages

Do this batch only if all eight programs are in cdp-wasm 0.7.0 and each can be run as a plain page. Leave out any that cannot, and say why.

| Page | CDP command | Notes |
|---|---|---|
| `Channelx` | `channelx [-oBASENAME] infile chan_no [...]` | One output per chosen channel: Result file set. One Boolean per input channel. |
| `Chorder` | `chorder infile outfile orderstring` | First pass: text field for `orderstring` with a `check` (letters a–z within the input channel count, `0` = silent, at most 26). The drag-tile editor is a later idea; do not build it. |
| `Chxformat` | `chxformat [-m | [[-t] [-gGUID] [-sMASK]] filename` | CDP changes the input file in place: the page works on its staged copy and offers the changed copy as the result. `-m` and `-t` print a report (printed result). Say in the page that the file on disk is never changed. |
| `Interlx` | `interlx [-tN] outfile infile1 infile2 [...]` | Ordered list of inputs; a "silent channel" entry writes `0` (not for infile1). `-t` as a Choice with CDP's 10 formats and their channel-count rules as `check`. |
| `Njoin` | `njoin [-sSECS | -SSECS] [-cCUEFILE] [-x] filelist.txt [outfile]` | Ordered list written as `filelist.txt`. Without outfile CDP only prints a report: offer that as a Choice. `-c` cue file = second text result. |
| `Nmix` | `nmix [-d] [-f] [-oOFFSET] infile1 infile2 outfile` | Two inputs with the same channel count (check). |
| `Rmsinfo` | `rmsinfo [-n] infile [startpos [endpos]]` | Printed result. |
| `Sfprops` | `sfprops [-c | -d | -r] infile` | Printed result; the three flags as one Choice (none = full report). |

### Not in this brief

- Own design, each approved by the person first: CRYSTAL (Claude is building it), BROWNIAN, FRACTURE, CRUMBLE, CASCADE, SPIN, TANGENT (all forms), TRANSIT (all forms), FRAME SHIFT modes 1–2, MCHZIG mode 1. TRANSIT and TANGENT LIST/SEQUENCE share their arguments with the own-design forms, so they wait for those designs.
- TEXMCHAN: designed together with TEXTURE, at the end.
- MULTIMIX CREATE, NEWMIX MULTICHAN: wait for the mixfile editor.
- M-C TOOLKIT FMDCODE, ABFPAN, ABFPAN2: they reuse the speaker view, which needs shared-code options. Later.

## How a page is built

- Read `AGENTS.md`, `README.md` ("Adding a transformation"), `docs/CDP-interface-modules.md` (Named modules), then this brief and `archive/working-papers/briefs/spatial-usage-reference.md` (the usage text of every process above).
- Model pages: `Mchanpan` (multichannel output, `multichannelMonitor`), `SubmixMerge` / `SubmixInterleave` (several inputs with Labelled sources), `Speed` (STRANS curves), `SpecinfoChannel` (printed result), `BlurShuffle` (text data file), `HousekeepExtract` (several output files).
- Every page with a multichannel output adds `modules: [{use: 'multichannelMonitor'}]`. The downloaded WAV is always CDP's native output.
- Arguments, ranges and defaults: the program's own source in CDP8 (`dev/standalone/<program>.c`, `dev/new/panorama.c`, `dev/externals/mctools/*.c`). Where the usage text and the source differ, follow the source and add a fault ID.
- Every parameter shows its native name or flag and its accepted range in the label (AGENTS.md "Page conventions"). Time-varying only where the source reads a breakpoint file.
- Checks the engine makes after parsing go into `check: (state, ctx) => message`, with CDP's message quoted.
- Pages with a data file show its exact text before Render and accept a pasted file (Data files panel).
- Engines: the npm `cdp-wasm` 0.7.0 side modules, written as `library/cdp-lib/engines/<program>.js` (see `library/tools/build-engines.md`). Check that the sha256 of the decoded wasm equals the npm file. If a program is not in 0.7.0, stop on that page and tell the person.
- Manual: the CDP manual entry from the Mac (`/Users/ratox/cdpr8/docs/html/`, the multichannel and M-C toolkit chapters) with `python3 library/tools/manual-group.py`. If a process has no manual entry, use its usage text and say so in the page.
- Input channel counts: reject a wrong count with a clear message before Render (mono for MTON, MCHSHRED 1, PANORAMA; stereo for MCHSTEREO; multichannel where CDP requires it).

## Faithfulness and faults

- CDP faults: an entry in the page's notes with an ID per process (`MTON-001`, `MCHSTEREO-001`, `STRANSMULTI-001`, `MCHANREV-001`, `FLUTTER-001`, `MCHITER-001`, `MCHSHRED-001`, `MCHZIG-001`, `FRAME-001`, `PANORAMA-001`, and for the toolkit `CHORDER-001` …) and a line in the register in `docs/CDP-interface-modules.md`. Do not hide a fault by changing a good control (AGENTS.md).
- A usage text that contradicts the source counts as a fault to record (MCHANREV argument order is a likely first one).

## Tests

- Add `library/tests/render/<key>.js` for every page: one scenario per enabled mode, a time-varying curve where the process has one, a multichannel output check (channel count) where relevant, and one `problem` scenario for each `check` message. Processes that seed from the clock use `random: true`; with a seed option, test with a fixed seed.
- Run `git fetch`, then `node library/tests/run.js`. Because no shared file changes, it should pick the **pages** tier (these pages in full, a smoke test of every other page). If it picks **full**, you changed a shared file: undo that. Paste the last lines into the PR description. Never loosen a scenario.
- `node library/tools/doc-lint.js` after label changes.

## Git and pull requests

- For each batch: `git checkout main`, `git pull`, `git checkout -b <branch>`. Start every batch from the latest `main`; never stack one batch on another.
- Commit only on that branch. Never merge, rebase or force-push. Push with `git push -u origin <branch>` and open a PR. If your terminal cannot reach github.com, stop after the commit and tell the person: they publish the branch from GitHub Desktop.
- PR title: "MULTICHANNEL: <n> plain pages (batch 1)", "MULTICHANNEL: <n> pages (batch 2)", "M-C TOOLKIT: <n> plain pages".
- PR description: pages and modes, faults found (ID + one line + source file), pages left out and why, any shared-code change that would be needed (not made), the `run.js` result, and what the person should try by hand.
- Then a short separate list of interface ideas for these processes (not built). Known ideas from the overview: ring pickers for MCHSTEREO, MCHANREV and FLUTTER; old-to-new arrows on the ring for FRAME SHIFT 3–8; a channel × time result grid for MCHITER and MCHSHRED; letter tiles for CHORDER.

## Language

Say "timepoint", not "line". Plain labels with CDP's names beside them. No marketing tone.
