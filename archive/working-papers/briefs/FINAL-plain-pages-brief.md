# Brief: the remaining faithful pages (end of phase 1)

For ChatGPT. Written by Claude, 2026-12-18.

## Goal

Build plain faithful pages for every CDP process that still has no page, except the ones Claude keeps (below). The owner wants this phase finished with as little hand-holding as possible: work through the batches in order, one pull request per batch, and keep going unless a stop rule below applies.

Checked against `main` at c6baf53 (434 pages).

## Not in this brief (Claude keeps these)

- The mixfile editor and every process waiting for it: the 16 mixfile SUBMIX processes, MULTIMIX CREATE, NEWMIX MULTICHAN.
- TEXTURE (8 processes) and TEXMCHAN.
- SYSUTILS: no more pages planned.
- Anything already on `main`. Before each batch, check `library/*.html` (`<meta name="cdp-family">`) and skip a process that already has a page.

## Rules that apply to every batch

Read first: `AGENTS.md`, `README.md` ("Adding a transformation"), `docs/CDP-interface-modules.md` (Named modules), and the earlier briefs this one builds on: `archive/working-papers/briefs/SPECTRAL-next-families-brief.md` (spectral pages) and `archive/working-papers/briefs/MULTICHANNEL-plain-reuse-brief.md` (multichannel pages, model pages, tests, git). Their rules apply here unless this brief says otherwise.

1. **No shared code.** Do not change `cdp-lib.js`, `cdp-lib.css`, `engines/core.js`, `legal.js`, `render.js`, the test runners, `serve.py` or `index.html`. Use the existing interface modules as they are. Family helpers go in a family file under `library/defs/` that only that family's pages load.
2. **Stop rule.** If a page cannot be built without a shared-code change, or its program is not in the cdp-wasm version our pages use, leave that page out, finish the rest of the batch, and write in the PR description what is missing and why. Do not invent a workaround.
3. **Source wins.** Arguments, ranges, defaults and modes come from the program's source in CDP8 (`get_maxmode()` in `dev/cdp2k/tklib1.c` for mode counts; the program's own `.c` file for ranges). Where the manual or usage text differs, follow the source and record a fault ID (`<FAMILY>-001` …) in the page's notes and in the register in `docs/CDP-interface-modules.md`.
4. **Labels.** Native name or flag and accepted range beside every control (AGENTS.md "Page conventions"). Time-varying only where the source reads a breakpoint file. Common settings in the usual place. Say "timepoint", not "line".
5. **Data files.** Every page that writes a data file shows its exact text before Render and accepts a pasted file (Data files panel).
6. **Outputs.** Multichannel output: add `{use: 'multichannelMonitor'}`. Several output files: Result file set with "Download all as ZIP". Analysis output: the existing analysis result (Listen where the page loads `engines/pvoc.js`). Printed output: printed result.
7. **Families.** CDP's own family names, unchanged (`REPITCH`, `SPECNU`, `M-C TOOLKIT` …). Page names CamelCase, process name only.
8. **Tests.** A scenario file `library/tests/render/<key>.js` per page: one scenario per mode, a curve where the process has one, a `problem` scenario per `check` message. `git fetch`, then `node library/tests/run.js`: it must pick the **pages** tier and end with `All passed.` If it picks **full**, you touched a shared file: undo that.
9. **Git.** Each batch starts from the latest `main` on its own branch `chatgpt/<batch>`. Never stack batches, never merge, rebase or force-push. Push and open a PR; if github.com is unreachable, stop after the commit and tell the owner to publish the branch from GitHub Desktop. Claude reviews and merges.
10. **PR description.** Pages and modes, faults found (ID, one line, source file), pages left out and why, the last lines of `run.js`, what the owner should try by hand, and a short list of interface ideas (not built).

## Part 1: plain processes

Build these in order. Each line is one PR.

| # | Branch | Family | Processes | Notes |
|---|---|---|---|---|
| 1 | `chatgpt/repitch-batch1` | REPITCH | ANALENV, BRKTOPI, CUT (3 modes), FIX, INSERTSIL (2), INSERTZEROS (2), INTERP (2), NOISETOSIL, PCHTOTEXT, PITCHTOSIL | This is the batch lost to a disconnect on 2026-12-10. Reuse `defs/repitch-common.js` and the Pitch file source module, as in the 16 REPITCH pages on `main`. PCHTOTEXT: text result. BRKTOPI: text in, binary pitch file out. |
| 2 | `chatgpt/spectral-specnu` | SPECNU | FRACTAL SPECTRUM, SPECNU CLEAN, MATRIX (4), SPECNU RAND, SPECNU REMOVE (2), SPECNU SLICE (5), SPECGRIDS, SPECULATE, SPECNU SQUEEZE, SPECNU SUBTRACT | Skip any already on `main`. `archive/working-papers/design-notes/spectral-interface-evaluation.md` ("SPECNU") says which existing module fits each one. SLICE, SPECGRIDS, SPECULATE write several files: Result file set. REMOVE and SLICE mode 4 read pitch data: Pitch file source. |
| 3 | `chatgpt/pvoc-pvx` | PVOC | PVOCEX2, ANA2PVX | Model: `PvocAnal`, `PvocSynth`. Check first that both programs are in our cdp-wasm build; if not, stop on that page (rule 2). |
| 4 | `chatgpt/submix-plain` | SUBMIX | FADERS, INBETWEEN, INBETWEEN2, MERGEMANY | Model: `SubmixMerge`, `SubmixCrossfade`, family file `defs/submix-common.js`. If a process reads or writes a mixfile, stop on it (it waits for the mixfile editor). |
| 5 | `chatgpt/mctoolkit-abf` | M-C TOOLKIT | ABFPAN, ABFPAN2, FMDCODE | Plain number fields, curves and choices; no speaker view (that needs shared-code options and comes later). FMDCODE: its decoder layouts as a Choice with each layout's channel count and order in the label or help text. Usage text: `archive/working-papers/briefs/spatial-usage-reference.md`. |

## Part 2: processes that were planned as own designs

The owner decided earlier that these get their own interface, designed one process at a time. For this phase the owner may instead choose a **plain faithful page now** and the designed interface later, added on top of the same page. **Build Part 2 only if the owner's prompt says so**, and only the items the prompt names.

If you build them:

- Plain controls only: Fixed number, Integer, Choice, Boolean, Type 1 curve, File or auxiliary table. No new drawing module, no ring or spiral editor.
- Keep each native parameter as its own named state key, so the later designed interface can sit on top without a preset change.
- Add one line to the page intro: "Plain faithful page. A dedicated interface for this process is planned."
- Usage text and arguments: `archive/working-papers/briefs/spatial-usage-reference.md`; design notes for later (do not build them): `/mnt/project-files/multichannel/remaining-design-overview.md` (the owner can give you a copy).

| # | Branch | Family | Processes | Notes |
|---|---|---|---|---|
| 6 | `chatgpt/mchan-plain-own` | MULTICHANNEL | CASCADE, CRUMBLE, FRACTURE, SPIN QUAD, SPIN STEREO, TANGENT ONEFILE, TANGENT TWOFILES, TANGENT LIST (and TANGENT SEQUENCE if the source has it) | Shared helpers in a family file. TANGENT LIST/SEQUENCE: ordered sources with Labelled sources. |
| 7 | `chatgpt/mchan-modes` | MULTICHANNEL | MCHANPAN modes 2–10, MCHZIG mode 1, FRAME SHIFT modes 1–2 | These extend existing pages: `defs/mchanpan.js`, `defs/mchzig.js`, `defs/frameshift.js`. Additive only: enable the modes that are shown as "later"; the existing modes, their controls and their test reports must stay identical. MCHANPAN modes 2–10 use plain controls and the existing Spatial timepoint editor only where a mode reads the same time/position data as mode 1. MCHANPAN mode 8 writes no file (Sound Loom-only step): leave it disabled with that note. |
| 8 | `chatgpt/spectral-specfnu` | SPECFNU | SPECFNU, all 23 modes, one page with a mode chooser | Modes and flags from `dev/science/specfnu.c`. Show only the flags each mode accepts. Mode 21 prints data: printed result. Pitch-field arguments (#HS, #HF, #THF, #SCALE, #ELACS): text data file with a `check` that mirrors CDP's reader. The formant view in `archive/working-papers/design-notes/spectral-interface-evaluation.md` is the later design; do not build it. |

## After the last batch

Write one short summary for the owner: which processes now have pages, which were left out and why, and the fault IDs found. Claude then recounts against `/mnt/project-files/groucho/CDP-complete-process-list.md`.
