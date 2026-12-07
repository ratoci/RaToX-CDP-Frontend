# Brief: next SPECTRAL families (basic faithful pages)

For ChatGPT. Written by Claude, 2026-12-06.

## Goal

Plain, faithful basic pages for the remaining simple SPECTRAL families. Richer interfaces come later, one process at a time, after the person has tried the basic pages. Do not design new interface modules unless a process cannot run without one.

Claude builds STRETCH (STRETCH SPECTRUM, STRETCH TIME, SPECTSTR, STRETCHA) in parallel. Do not build those.

## Families, in this order, one pull request per family

| # | Family (CDP chapter) | Processes | Branch |
|---|---|---|---|
| 1 | SPEC | ANALJOIN JOIN, SPEC BARE, SPEC CLEAN, SPEC CUT, SPEC GAIN, SPEC GATE, SPEC GRAB, SPEC MAGNIFY | `chatgpt/spectral-spec` |
| 2 | STRANGE | GLIS, INVERT, SHIFT, WAVER | `chatgpt/spectral-strange` |
| 3 | PITCHINFO | CONVERT, HEAR, INFO, SEE, ZEROS | `chatgpt/spectral-pitchinfo` |
| 4 | FORMANTS | GET, GETSEE, PUT, SEE, SPECENV, VOCODE | `chatgpt/spectral-formants` |
| 5 | ONEFORM | GET, PUT, COMBINE | `chatgpt/spectral-oneform` |
| 6 | PITCH | ALTHARMS, CHORD, CHORDF, OCTMOVE, PICK, SPECTUNE, TRANSP, TUNE, TUNEVARY | `chatgpt/spectral-pitch` |
| 7 | COMBINE | CROSS, DIFF, INTERLEAVE, MAKE, MAKE2, MAX, MEAN, SPECROSS PARTIALS, SPECSPHINX, SPECTWIN, SUM | `chatgpt/spectral-combine` |
| 8 | MORPH | BRIDGE, GLIDE, MORPH, NEWMORPH, NEWMORPH2 | `chatgpt/spectral-morph` |

The process list and mode counts are in `/mnt/project-files/groucho/CDP-complete-process-list.md` (Part 2); the person can give you a copy. Use CDP's own chapter as the family (`<meta name="cdp-family">`). Do not merge or rename families.

Not in this brief (later, with their own design): REPITCH (26 processes, pitch-data editing), SPECFNU (23 modes), SPECNU.

## Where to start

1. Pull `main`. **If PR 47 (PVOC, SPECINFO, BLUR, FOCUS, HILITE) is merged**, branch from `main`. If it is not merged yet, branch from `origin/claude/project-thread-j6cmja` (PR 47's branch): the spectral support in `cdp-lib.js` and `defs/spectral-common.js` is only there.
2. Start each family from the latest `main` (or the latest PR 47 commit). Do not stack one family's branch on another family's branch. Before a follow-up commit, update the branch from its base first. (PRs 42–46 conflicted because they were stacked on old commits.)
3. Read `AGENTS.md`, `README.md`, `docs/CDP-interface-modules.md` (Named modules), then this brief.

## How a basic spectral page is built

Copy the pattern of the PR 47 pages, for example `FocusExag.html` + `defs/focusexag.js`, `HiliteTrace` (modes), `SpecinfoChannel` (printed result), `BlurShuffle` (text data file).

- Page: `library/<Name>.html` loads `core.js`, the engine side module(s), `manual/<key>.js`, `legal.js`, `cdp-lib.js`, `defs/spectral-common.js`, `defs/<key>.js`. Page names in CamelCase (`SpecGain`, `StrangeShift`, `PitchinfoZeros`).
- Definition: `SPECTRAL.process(FAMILY, key, program, argv0, {...})` with `S.number` (fixed value), `S.integer`, `S.curve` (time-varying), `S.toggle` (flag), `S.modes(...)`, `S.textFile(...)`, `...S.result(title)` for an analysis-file output.
- Fixed or time-varying: follow `dev/cdp2k/parstruct.c` (`d`/`i` = fixed, `D`/`I` = may be a breakpoint file). Use `S.curve` only for `D`/`I`.
- Modes: `get_maxmode()` in CDP8 `dev/cdp2k/tklib1.c`. Ranges and defaults: `set_param_ranges` / default values in `tklib1.c`, plus the program's own checks in its `ap_*.c` (for example `check_viability_...`). Where the manual and source differ, follow the source and add a note with a fault ID.
- Checks the engine makes after parsing (incompatible values): copy them into `check: (state, ctx) => message`, with the CDP message quoted. `ctx.source` is the parsed analysis (`bins`, `rate`, `frames`, `frameRate`). Example: `defs/stretchspectrum.js` on Claude's STRETCH branch.
- No output file (CDP prints the answer): `outputPath: () => ''`, put `'@out'` first in `argv`, and use `printedResult` + `textResult` modules (see `defs/specinfochannel.js`).
- Text output file: `textResult: true` and a `textResult` module.
- No input at all (a calculator): `input: 'none'` and call `CDP.process` directly (see `defs/stretcha.js` on Claude's branch).
- A process-specific module defined in a definition cannot use cdp-lib's internal `el()`; use `document.createElement`.
- Engines: the npm `cdp-wasm` 0.7.0 side modules, written as `library/cdp-lib/engines/<program>.js` (base64; see `library/tools/build-engines.md`). All programs of these families are in 0.7.0 (`spec`, `analjoin`, `strange`, `pitchinfo`, `formants`, `specenv`, `oneform`, `pitch`, `spectune`, `tunevary`, `combine`, `specross`, `specsphinx`, `spectwin`, `morph`, `newmorph`). Check that the sha256 of the decoded wasm equals the npm file.
- Manual: extract the entry from the CDP manual chapter on the Mac (`/Users/ratox/cdpr8/docs/html/<chapter>.htm`, e.g. `cspecedi.htm`, `cstrange.htm`, `cptchinf.htm`, `cformant.htm`, `coneform.htm`, `cpitch.htm`, `ccombine.htm`, `cmorph.htm`) with `python3 library/tools/manual-group.py <chapter.htm> key=ANCHOR ...`.

### Inputs other than one analysis file

- **Two or more analysis files** (COMBINE, MORPH, FORMANTS VOCODE, SPECENV, SPECSPHINX, SPECTWIN, SPECROSS): check whether an existing module takes a second analysis file. If none does, the first PR that needs it adds one reusable interface module to `cdp-lib.js` (for example "Analysis sources", modelled on `labelledSources`), documented in the Named modules table and the module map. That PR runs the full test tier. Keep it small.
- **Pitch files, formant files, transposition files** (PITCHINFO, FORMANTS PUT, ONEFORM, COMBINE MAKE/MAKE2): accept the binary file CDP writes (from REPITCH GETPITCH, FORMANTS GET, ONEFORM GET). If no page writes it yet, the test scenario makes it with a direct cdp-wasm run, as `analysisSource` does for `.ana`. Say in the page's intro which process makes the input.
- A process with a text data file (tuning lists, chord lists): `S.textFile(...)` with a `check` that mirrors CDP's reader, and the Data files panel.

## Faithfulness and faults

- Every parameter shows its native name or flag and its accepted range in the label (AGENTS.md "Page conventions").
- CDP faults: an entry in the page's notes with an ID per family (`SPEC-001`, `STRANGE-001`, `PITCHINFO-001`, `FORMANTS-001`, `ONEFORM-001`, `PITCH-001`, `COMBINE-001`, `MORPH-001` …) and a line in the register in `docs/CDP-interface-modules.md`. Do not work around a fault by changing a good control; see AGENTS.md.
- Keep the analysis container of the input (BLUR-002 is applied by `S.result`).

## Tests

- Add `library/tests/render/<key>.js` for every page: one scenario per mode at least, a time-varying curve where the process has one, and one `problem` scenario for each `check` message.
- Options you will need: `analysisSource: {flags: ['-c128']}`, `analysisResult: true` (analysis output), `binaryModes: [..]` (analysis output only in some modes), `textStdout: true` (printed result), `generator: true` (no input), `random: true` only when the process seeds from the clock.
- Run `git fetch`, then `node library/tests/run.js` (automatic tier: these pages in full, a smoke test of every other page). Paste its last lines into the PR description. Never loosen a scenario to pass.
- `node library/tools/doc-lint.js` after label changes.

## Pull request

- One PR per family, title "SPECTRAL <FAMILY>: <n> faithful pages". Push only your own branch. Never merge.
- In the description: the pages, modes per page, faults found (ID + one line + source file), anything you left out and why, the `run.js` result.
- If your terminal cannot reach github.com, stop after the commit and tell the person: they publish the branch from GitHub Desktop.
- Then report creative interface ideas for the family separately (a short list in the PR description, not built).
