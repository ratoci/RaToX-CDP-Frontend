# Brief: the CDP programs that neither manual documents (19 pages)

For ChatGPT, working locally. Written by Claude, 2026-12-22, on `main` at 47c1e8a.

## Goal

One faithful page for each program below. All 16 programs are in cdp-wasm 0.7.0. Claude ran every command in the "Command tried" tables on 2026-12-22; the results and faults noted here come from those runs and from the CDP8 source.

You build and test the pages in this folder. Claude collects the files, reviews them, tests them again, updates the shared documentation and publishes. **You do not use git to write anything.**

## Working rules

1. **No git writes.** No commit, branch, checkout, stash, pull, push, reset or clean, and no pull request. Reading (`git status`, `git diff`, `git log`) is fine. The folder is already on the right branch.
2. **New files only.** You may create these files and no others:
   - `library/<Page>.html`
   - `library/defs/<key>.js`, plus family helpers `library/defs/misc-common.js` or `library/defs/spectrum-text-common.js` if several pages share code
   - `library/tests/render/<key>.js`
   - `library/tests/report-<key>.json`, if the test runner writes one
   - `archive/working-papers/notes/undocumented-programs-notes.md` (progress and notes, see rule 5)
3. **Do not edit any existing file.** That includes `cdp-lib.js`, `cdp-lib.css`, `core.js`, `legal.js`, `maquette.js`, `texture.js`, `render.js`, `run.js`, `index.html`, `serve.py`, `README.md`, `AGENTS.md`, `docs/CDP-interface-modules.md`, `docs/Interface-module-map.*`, `library/DOC-LINT.md` and every existing page and definition. Another thread is changing the shared code at the same time. If a page needs a shared change, apply the stop rule.
4. **One program at a time, in the order below.** Build, test, write the notes entry, then start the next one. If the session stops, the finished pages stay usable.
5. **Progress file.** Keep `archive/working-papers/notes/undocumented-programs-notes.md` up to date after every page: status (done / left out), modes and flags, tests run with the last lines of the output, faults (ID, one line, source file and line), interface modules used, what the owner should try by hand, and links to other pages that would help (rule 7). At the start of a session, read it and continue after the last finished page.
6. **Stop rule.** If a page cannot be built without editing an existing file, or a program does not behave as this brief says, leave that page out, write the command and CDP's message in the notes, and go on. Remove a half-built page's HTML file so that it does not appear in the index. Never weaken or skip a test to get a pass.
7. **No "Open in …" buttons.** The owner's rule is that such a button must carry everything the next page needs, sounds included. The shared code for that is being built now. Offer downloads, and list the useful links in the notes.

## Already prepared for you

- `library/cdp-lib/engines/<program>.js` for all 16 programs (from cdp-wasm 0.7.0). Do not rebuild them.
- `library/cdp-lib/manual/<key>.js` for all 19 pages: the program's own usage text. Load it with `manualLabel: 'CDP usage text'`, as `defs/chirikov.js` does.
- `node_modules` with cdp-wasm 0.7.0 and Playwright.
- The CDP8 source in `cdp-wasm/CDP8/dev/` in this folder. Read only.

## Read first

`AGENTS.md`; `README.md` ("Adding a transformation"); `docs/CDP-interface-modules.md` ("Named modules" and "Using a module in a definition"); the header of `library/tests/render.js`. Model pages: `defs/chirikov.js` (undocumented program, no input, sound or text by mode), `defs/logistic.js` (several numbered text files), the SPECNU pages with `defs/specnu-plain.js` and `defs/spectral-common.js` (analysis files), `defs/chorder.js` and `defs/fmdcode.js` (M-C TOOLKIT).

Where AGENTS.md asks you to commit, open a pull request, or update the catalogue, the map or the lint report, this brief replaces it: Claude does those steps from your notes.

## Rules for every page

- **Source wins.** Take ranges, defaults and flag types from the program's `.c` file. In `set_param_data` / `set_vflgs` strings, `i` and `d` are fixed values and `I` and `D` accept a breakpoint file. Offer a curve only for `I` and `D`.
- Native name or flag and accepted range beside every control. Say "timepoint", not "line". Curve shapes are Step / Linear / Curved. Labels use general terms.
- **Family tag.** `<meta name="cdp-family" content="MISC">` for all pages except Abfdcode and Copysfx, which are `M-C TOOLKIT` (the programs call themselves CDP MCTOOLS). MISC is the word CDP8's `docs/r8groups.txt` uses for programs in no group. The index lists it under "Outside the CDP manuals" without any change.
- **Data files.** Show the exact text before Render and accept a pasted or loaded file (Data files panel).
- **Outputs.** Several files: list, preview and "Download all as ZIP". Text: Text result. Analysis: the Analysis file result with Listen and WAV download (load `engines/pvoc.js`). Multichannel: add `{use: 'multichannelMonitor'}`.
- **Engine notes** on every page, with the facts below that apply. Fault IDs are `<PROGRAM>-001` and need a source reference and, where possible, a run that shows the fault.
- `check()` explains CDP's refusals before Render.
- Reuse existing interface modules. Do not design new graphic editors in this batch. A small read-only plot inside a definition is allowed. Put larger ideas in the notes.

## The pages, in order

### 1. Iterfof (ITERFOF) · `dev/new/iterfof.c` · 4 modes

Repeats a mono sound packet along a pitch line. The owner's first priority.

| Command tried | Result |
|---|---|
| `iterfof iterfof 1 p.wav o.wav line.txt 3` (also modes 2, 3, 4) | sound |
| `iterfof iterfof 3 p.wav o.wav 60 3` | sound; the line may be one number |
| `iterfof iterfof 4 p.wav o.wav line.txt 3 -p0.5 -a0.3 -r0.2 -v3 -V6 -d0.1 -D0.5 -g0.5 -G1 -F0.05 -f0.05 -S0.1 -P2 -i1 -s7` | sound |

- `linedata`: modes 1–2 are semitones, −24 to 12; modes 3–4 are MIDI, 24 to 96. Modes 1 and 3 interpolate between timepoints (Type 1 curve). Modes 2 and 4 step (Monophonic roll, the existing v5 editor). Offer both editors on the lane, with the roll as default in modes 2 and 4.
- Flags `p a t T E r v V d D` in all modes. Flags `g G F f S P i` only in modes 2 and 4 (0-based mode in the source: `EVEN(dz->mode)`). `-s` seed in all modes. All are time-varying except `-E`, `-P` and `-s`.
- The usage text prints `[-depmin]`; the flag is `-d`.
- `outduration` starts at the source duration. The input must be mono (CDP refuses stereo).
- Modes 1–2 treat the input as one wavelength. Use the Source cycle picker if it fits without shared changes.
- "Line portion parameters set as time-varying, but only one note is being generated" is a CDP refusal: mirror it in `check()`.

### 2. Strands (STRANDS) · `dev/science/strands.c` · 3 modes

| Command tried | Result |
|---|---|
| `strands strands 1 out 3 2 3 100 36 84 3 0 0 0 0 0 0 5` | `out0.txt` … `out5.txt` (bands × threads files) |
| `strands strands 2 o.wav` + same values, with and without `-s` | sound in **`o0.wav`**, not `o.wav`; `-s` gives 2 bands one after the other |
| `strands strands 3 out th.txt 3 2 100 36 84 3 0 0 0 0 0 0 5 -f1` | 15 files: pitch, then the two control sets |

- No input sound. Values: `dur`, `bands` 1–16, `threads` 2–100, `tstep` 1–500 ms, `bot` and `top` 0–127 MIDI, then the time-varying `twist` 0–10, `rand` 0–1, `scat` 0–1, `vamp` 0–1, `vmin` and `vmax` 0–4, `turb` 0–2; `seed` 0–256. Flags `-g` 0–12, `-m` 1–24 (default 12), `-f` −1, 0 or 1; `-s` in mode 2 only.
- Mode 3 reads the thread count of each band from a text file, one count per band, 2–100.
- Checks to mirror: bottom below top; the pitch range of a band against `-m` and `-g`; turbulence above 0 needs twist above 0 at that time (and see the laminar-flow rules in the usage text for twist curves).
- Modes 1 and 3: draw all pitch lines read-only on one pitch axis after Render, coloured by band, and offer the files as a ZIP. Label the files pitch / control set 1 / control set 2.

### 3. Refocus (REFOCUS) · `dev/science/refocus.c` · 5 modes

| Command tried | Result |
|---|---|
| `refocus refocus 1 out 10 3 2 1 0 -o1 -e9 -s3` (modes 1–5) | `out0.txt` … `out2.txt`, one envelope per band |
| the same without `-e` | refused: "Refocus offset is beyond start of refocus end." |

- **REFOCUS-001:** the usage text shows `-e` as optional, but its default is 0 and CDP then refuses. Always send `-e`, with the output duration as the page's default.
- `dur`, `bandcnt` 2–900, `focratio` 1–64, `tstep` 0.01–3600 and `trand` 0–1 (these last three time-varying), `-o`, `-e`, `-n` −1, 0 or 1, `-s` 0–256.
- Offset below duration, end no later than duration, offset before end.
- Show all envelopes read-only, stacked with one row per band. ZIP download.

### 4. Unknot (UNKNOT) · `dev/science/unknot.c` · 3 modes

| Command tried | Result |
|---|---|
| `unknot unknot 1 a.txt b.txt o.txt 0 2 2 2 2 2 0 1 1` (also mode 2) | text of `time MIDI level position` |
| the same with `cb.txt` (`1 2`) in place of the first 0, and with `-m0.01 -c1 -e -t` | text; `-t` adds titles as `;` comments |
| `unknot unknot 3 a.txt b.txt` and `… -c2` | prints the step count, no file |

- Two or more pattern files, each with `time MIDI level position`: time starts at 0 and does not decrease; MIDI 0–127 (0 = silent file); level above 0 up to 1; position 0–8.
- Mode 3 takes no parameters after the files, only `-m` and `-c`. Passing the others is refused.
- Repeats 0–256 (`r_unknots` from 1), `spacetyp` 0–5, `cha` and `chb` 0–8, `-m` up to 0.1, `-c` 1–16.
- Patterns: an ordered list of text files, each editable as text. Show the output read-only as events in time against MIDI pitch, with position as a second view if simple. No event editor in this batch.

### 5–6. HfpermHfchords and HfpermHfchords2 (HFPERM) · `dev/hfperm/`, ranges in `dev/cdp2k/tklib1.c` lines 5811–5830 · 4 modes each

| Command tried | Result |
|---|---|
| `hfperm hfchords 1 n.txt o.wav 44100 0.5 0.1 0.3 2 0 0 11 0 0` | one sound |
| `… 2 n.txt o.wav 44100 0.5 0.1 2 0 0 11 0 0` | `o0.wav`, `o1.wav`, `o2.wav` |
| `… 3 n.txt o.txt 2 0 0 11 0 0` and `… 4 …` | text: note names, MIDI values |
| `hfperm hfchords2` 1–4: the same without the four range values | the same outputs |

- Notes: Chord input, writing the MIDI text file. `sr` 16000–96000, note 0.04–10 s, gaps 0.02–10 s, `minset` 1–48, notes 0–11, octaves −4 to 4, sort 0–4, flags `-m -s -a -o`.
- The number of chords grows very fast with the number of notes. Show an estimate and warn before a very long render.
- **Leave out DELPERM and DELPERM2.** Both stop with "This program is currently malfunctioning" (`dev/hfperm/hfperm.c` line 1865, a deliberate exit). Say so in the Engine notes of both pages.

### 7. Frfractal (FRFRACTAL) · `dev/standnew/frfractal.c` · no modes

`frfractal fractal i.wav o.wav 4` works for mono and stereo.

- `layers` 2–100, `-s` splice 2–50 ms (default 15). The usage text calls the program `fractal`; the command is `frfractal`.
- A 2-second sound with 4 layers gave about 32 seconds. Read the source for how the length grows, show the predicted length, and ask for confirmation in the page (not with a browser dialog) or refuse before a render that would exhaust memory. If you cannot predict the length exactly, say it is an estimate.
- This is not DISTORT FRACTAL WAVE, which already has a page.

### 8–10. SpectrumFixed, SpectrumFormat, SpectrumLines (SPECTRUM) · `dev/new/spectrum.c`

| Command tried | Result |
|---|---|
| `spectrum format o.txt d.txt 1024 44100` (a graph with a pair every 5 Hz) | text with 513 pairs |
| `spectrum fixed o.ana d.txt 1024 44100 2 -h4 -b0.5` with that text | analysis file |
| `spectrum fixed` with raw pairs | refused: "Data count … should be just 2 more than analysis-points parameter" |
| `spectrum lines 1 o.ana d.txt 1024 44100 2 4 -6 0 5000 0 10000 0.9 1 1` | analysis file |
| `spectrum lines 2 o.txt d.txt 44100 2 0 5000 0 10000 1 1` | filter text |

- FIXED reads exactly points ÷ 2 + 1 pairs. Its data field accepts either FORMAT output or a plain graph. For a plain graph the page runs `spectrum format` first, with the same points and sample rate, and then `spectrum fixed`. Show both commands and the converted text. The user must not have to go through another page.
- A graph with few points gives a short FORMAT output (5 pairs in, 6 out), which FIXED refuses. Find the rule in the source and explain it in `check()`; do not resample the user's data without saying so.
- **SPECTRUM-001:** LINES mode 2 needs the sample rate after the data file. The usage text omits it, and CDP then reads the duration as the sample rate.
- **SPECTRUM-002, leave out SPECTRUM VARYING:** `specvary()` in the source is empty (`return(FINISHED);`), so CDP writes an analysis file with no windows. Record this in the Engine notes of SpectrumFixed.
- FORMAT also has an undocumented `-a` flag; read what it does before you label it. Sample rates are 44100, 48000, 88200 or 96000. Points are a power of two; the source refuses values too large for `.ana`.
- A synth render of one FIXED result clipped (peak 3.05). Offer the gain control `-a` and let the user see the clipping message.

### 11. Spacedesign (SPACEDESIGN) · `dev/standalone/spacedesign.c` · STOM, MTOS, ROTATE

| Command tried | Result |
|---|---|
| `spacedesign stom /o 1 3 0`, `spacedesign mtos /o 1 3 0` | `o1.txt`, `o2.txt` |
| `spacedesign rotate /o 1 6 0 0 e.txt 0.9 1 0.15 1.5 0.1 1 1 2` | `o1.txt`, `o2.txt`, `o3.txt` |

- **SPACEDESIGN-001:** the exit codes are reversed. Success returns 1, a refusal returns 0 and prints `ERROR:`. Use `successCode` (see `cdp-lib.js`) and treat `ERROR:` in the output, or missing files, as failure.
- Ranges are in the source from line 130: positions −1 to 1, linger above 0 and below 1, depth from 1, lead 0–1, attenuation above 0 and below 10, warp 1–20. `width` may be a number or a file. Edge times are an increasing list that starts after the start time.
- No input sound. Say what each output file controls (read it from the source) and draw them read-only.

### 12. Specanal (SPECANAL) · `dev/science/specanal.c` · 10 modes

| Command tried | Result |
|---|---|
| `specanal specanal 1 i.wav o.ana 1024 3` | analysis file |
| `… 2 i.wav out.txt 1024 3` (also 3, 4, 5; mode 6 with a peak count of 4) | `out_1.txt` … `out_690.txt` for 2 s of sound |
| `… 7 i.wav o.txt 1024 3`; `… 8 … 6` (also with `-m -d`); `… 9 … 100`; `… 10 … 6 100` | one text file |

- Mono input. `chs` a multiple of 4, `ovlp` 1–4, `fbands` 1–12, `pkcnt` 1–128, `tstep` from 5 ms to half the duration, `-b` and `-t` 0–127, `-g` 0–0.5.
- **SPECANAL-001:** mode 10 refuses `-D`, although the usage text lists it (`set_vflgs(… "d",2 …)`, line 640). Offer `-d` only, after a check in the source and by a run.
- Modes 2–6: a window slider with a read-only plot of the chosen window, the text of that window, and the ZIP. Do not build hundreds of rows. Limit what is kept in memory, and test with the 2-second fixture.

### 13. Specav (SPECAV) · `dev/science/specav.c` · 3 modes

`specav specav 1 a.ana o.txt 0.1 0.4`, `… 2 a.ana b.ana o.txt 0.1 0.4` and `… 3 a.ana out -g8` (87 files `out_1.txt` …) work.

- Input: analysis files; accept WAV too with the existing `CDP.analysisSource.wav`. Mode 2 takes two or more analyses of the same type. Plot the spectrum read-only. Mode 3 uses the window slider of Specanal (put it in the shared helper file).

### 14–16. Cubicspline, Notchinvert, Peakiso · `dev/science/`

`cubicspline d.txt o.txt 1024 44100 [-s]`, `notchinvert d.txt o.txt 44100 [0.1]` and `peakiso d.txt o.txt 44100 [0.1]` work.

- These programs have no process name: the arguments follow the program name directly. `minnotch` is a plain last value, not a flag.
- Input: `frequency amplitude` pairs, amplitude 0–1, frequency 0 to half the sample rate. CDP refuses amplitude above 1 with the row number. CUBICSPLINE prints "SMOOTHED DATA CLIPPED" many times; show it once with a count.
- Plot input and output spectra on one read-only graph.

### 17. Specvu (SPECVU) · `dev/new/specvu.c` · 2 modes

`specvu specvu 1 a.ana o.txt 10` and `specvu specvu 2 a.ana o.txt` work. Mode 2 writes four numbers: minimum and maximum frequency, minimum and maximum amplitude. Label them on the page. Accept WAV as in Specav.

### 18. Abfdcode (ABFDCODE) · `dev/externals/mctools/abfdcode2.cpp`

`abfdcode [-x] b.wav o.wav` works with a 4-channel B-format file from `abfpan`. The input must have 3 or 4 channels. The program says that FMDCODE replaces it: say so in the intro. Quad output with the Multichannel monitor.

### 19. Copysfx (COPYSFX) · `dev/externals/mctools/copysf.c`

`copysfx -s3 i.wav o.wav` and `copysfx -t2 stereo.wav o.wav` work. Options `-d`, `-h`, `-s` 1–4 and `-t` 0–9. Check the channel count each `-t` type needs before Render. The program prints an older version number than its usage text; no action needed.

## Tests

- One scenario file per page: at least one scenario per mode, one that uses the flags, one with a curve where the program accepts one, and one `problem` scenario per `check` message. Compare with the direct cdp-wasm run, as the existing render tests do. Use the seed, never `random: true`, where the program has a seed. Check first that a fixed seed gives the same output twice.
- Fixtures: `library/tests/wav/`. Make a short packet for ITERFOF, or a B-format file for ABFDCODE, inside the scenario file or its setup.
- After each page run only that page: `node library/tests/run.js --pages Iterfof`. It must end with `All passed.`
- **Do not run the full suite and do not use `--full`.** After the last page, run all the new pages together once: `node library/tests/run.js --pages Iterfof,Strands,…` Claude runs the wider test.
- Do not run `--save-reports` for existing pages. Do not run `doc-lint.js`: it rewrites an existing file.
- Before you finish, run `git status --short`. It must list only new files that rule 2 allows. If an existing file shows as changed, undo your own edit by hand and say so in the notes.

## At the end

Finish `archive/working-papers/notes/undocumented-programs-notes.md` with: the pages done, the pages left out and why, the fault list, the last lines of the final test run, the output of `git status --short`, and the hand tests you suggest. Then tell the owner that the work is ready for Claude to collect.
