# cdp-lib pilots: Loop, Pulser, Pulser Multi, Sequence2

Status 2026-11-26. All 36 editor pages (31 EXTEND editors, RTX EnvSpeak, RTX IterlineF, RTX Ceracu and RTX Ceracu 2) are rebuilt as thin pages on `cdp-lib/cdp-lib.js` and checked against the original single-file editors. The two RTX Ceracu pages run their own JavaScript engine, not CDP (see the end of this file).

## How the check works

`node tests/equiv.js <Page> --render` (scenarios in `tests/scenarios/`). For each scenario it:
1. builds a preset on the original page through the original's own preset functions,
2. loads that preset into the new page (so old presets are proven to load),
3. compares the CDP argument list, the table/breakpoint files and the validation message,
4. renders both in the WASM engine and compares the output audio (fmt and data chunks, PEAK values; CDP's PEAK timestamp is ignored),
5. compares every visible control per mode: id, min, max, default value and label.

## Results

| Page | Scenarios | Commands and tables | Audio | Controls |
|---|---|---|---|---|
| Loop | 9 | identical | identical (1 case not repeatable, see below) | same limits and defaults; labels changed |
| Pulser | 10 | identical | identical | same |
| Pulser Multi | 10 | identical | identical | same |
| Sequence2 | 10 | identical | identical | same |
| Motor | 15 | identical | identical | same |
| Madrid | 10 | identical | identical | same |
| Iterline | 11 | identical | identical | same |
| IterlineF | 13 | identical | identical | same |
| EnvSpeak | 17 | identical | identical (1 case not repeatable: rand) | same in all 25 modes |
| RTX EnvSpeak | 9 | identical, and the same RTX job (runs, syllable map, coded input, cut list) | identical | same in all 8 modes |
| RTX IterlineF | 13 | identical | identical (so the 25 generated MODIFY SPEED files are identical too) | same |

Reports: `tests/report-<page>.json`.

## Differences from the originals (for approval)

1. Field labels now show the CDP name, flag and range, e.g. `Step scatter (-s scat, 0 ms to source duration)`. Loop had short labels (`Step scatter (ms)`); Pulser already used this form.
2. Recurring settings (duration, channels, gain, splice, seed) sit in a "Common settings" block below the process fields. Loop: Splice moved there. Pulser: Random seed moved there.
3. Titles are upper case everywhere (`LOOP`, `SEQUENCE2`). The originals mixed `Loop`, `Sequence2` and `PULSER`.
4. The header shows the command line (`extend loop`, `extend sequence2`) on every page.
5. Page titles end in `· CDP Toolbox`.

## Engine note found during the pilots

- EXTEND LOOP `-s` (step scatter) uses unseeded random values: two renders of the same settings differ. Both editors produce the same command. To record in ENGINE_FAULTS for the faithful Loop page.

## Library structure added for Sequence2

- `CDP.score(def)`: the score editor (ordered source bank with stable slot ids and SHA-256 matching, output time × MIDI pitch plane, palette, duration handle, event table, score TXT import/export, span dialog, audition). Sequence (single source, semitone axis) is the next candidate for this module.
- `buildShell` accepts a custom layout, so score editors share the header, presets, manual, render section, render log and footer with the other pages.

## Test setup note

Pages are served at `http://localhost:8765` inside Playwright. Sequence2 needs a secure context for `crypto.subtle` (WAV hashing); `localhost` counts as secure, an arbitrary host name does not.

## Family D notes (2026-11-26)

- RTX pages now share the library. `defs/envspeak-rtx.js` holds the RTX EnvSpeak render job (one ENVSPEAK run per set of values, stitched at CDP's own joins); the library worker runs it as a named custom job. RTX IterlineF uses `transpositionSet` with `generate: true`, which builds the set through `CDP.batch` and the modify engine.
- The library worker accepts three jobs: one CDP run, a batch of runs (with progress), or a custom job added by a definition (`def.workerCode`).
- IterlineF had lost its Engine notes panel in the first migration. Restored, shared with RTX IterlineF (which adds its own first item).
- Found, not changed: in a cut-list mode, a very short second syllable (cuts at 0.30 and 0.31 s) passes the ENVSPEAK-003 check. CDP renders it. RTX EnvSpeak fails on it with "Could not find the join before syllable 2", in the original page and the new one alike. The check loop measures the first interval from 0 to the second cut, so the first two syllables are never measured separately. To review in the documentation pass.
- Both RTX pages keep the processId of their CDP page, so presets move between the CDP and RTX page.

## Families C, B, A and the standalone pages (2026-11-26)

Every page below gives identical CDP commands, identical table files and identical rendered audio in every scenario, and old presets load into the new page. Reports: `tests/report-<page>.json`.

| Group | Pages |
|---|---|
| C | Drunk, Stutter, Shrink |
| B | Doublets, Iterate, Hover2, DVDWind, Ceracu |
| A | Scramble, Bounce, Baktobak, Freeze, SFEcho |
| Standalone | Hover, ZigZag, Repetitions, Sequence, Repeater, Tesselate, Scrub, Shifter, Rotor, Sorter |

Older single-file pages use other preset formats. Each definition has an `importPreset` converter, so their presets load unchanged.

### Accepted differences (all follow the approved conventions)

- Error messages for a field or lane out of range now start with the long label, e.g. `Initial gap (startgap, 0.04–10 s) requires …` instead of `Initial gap (s) requires …`. The limits in the message are the same.
- Where the original only disabled Render, the new page also says why (`Place at least two markers to render.`).
- Preset name defaults are upper case (`DVDWIND`).
- Choice controls store the option index in the preset (Shifter focus order `0/1/2` instead of `forward/zig/rnd`); old presets are converted on load.
- Scrub: the library marker shading. Tesselate: download file name in the library form.
- Rotor, Sorter: the timeline duration control has a library id, so the control check lists it as new.
- Labels: `Seed` is now `Random seed` on every page (EnvSpeak, Freeze, Iterate, Scramble, ZigZag), to match the other nine pages.

### Engine notes found during the migration

- SHIFTER: with transit 0 and boost above 0, CDP can write non-finite samples even when dur does not end exactly on a focus change (zigzag, dur 7, cycdur 1, linger 2, boost 2.5). The original's tail check does not catch this case; both pages fail alike with "Non-finite sample in WAV". To add to the Shifter engine notes after review.
- Some scenarios are not repeatable inside CDP (unseeded random, e.g. LOOP -s, SCRUB). For those the command is compared, not the audio.

### Library additions for these pages

- `def.sourceless(mode)`: a mode that renders from its own sources (SHIFTER mode 2, one source per stream).
- Field options `optionValues` (the state holds the listed value, SHIFTER subdiv), `omitWhen` (flag left out, ROTOR `-d` at 0), `blank` (CDP default, flag left out, ZIGZAG splice), `value(state, ctx)`.
- Curve editor: several pitch lanes with Monophonic roll (ROTOR minp and maxp), `rollStyle: 'frame-step'`, `setMeta` and `mapValues` (SORTER esiz in s or Hz), `def.curveDomain` (breakpoints densified in the period domain), `lane()` and `rows()` for modules.
- A second timeline: `CDP.timelineSection(def, prefix)` and `CDP.curveEditor(..., prefix)` give a page a second set of curves with its own clock (SORTER output spacing).
- `def.fixedMode`, `def.sourceBound`, `def.fitMessage`, `def.fitDesc`, `def.tableNumber`, `def.css`, `'@module:<id>[:<part>]'` argv tokens that may return several tokens, module hooks `idleStatus`, `noSourceProblem`, `earlyProblem`, `rendered`, `downloadBase`, `inputFiles`.
- Harness: `scenarios.old` for pages without `preset()`/`command()`, `sc.clickAll` (press a button on both pages), `sc.edit` (change the preset directly), `sc.automation.set`, `EQUIV_NEWPAGE=<path>` to test a single-file build.

## Tools

- `python3 tools/build-single.py [Page ...] [--out DIR]` writes single-file copies (stylesheet and scripts inline) to `single/`. Tested: the single-file Shifter renders identically to the original.
- `node tools/doc-lint.js` checks the text of every thin page and writes `DOC-LINT.md`.

## RTX Ceracu and RTX Ceracu 2 (2026-11-26)

These pages do not call CDP. They schedule and synthesise in their own JavaScript engine (sinc resampling, Butterworth filter, seeded draws) inside a worker. Both thin pages use `defs/rtxceracu.js`, which holds the original engine code unchanged (RTX Ceracu 2's rate curve and onset randomisation are branches on a `v2` flag), the module `ceracu` (stream table, attack timing, output events lanes) and the definition `CDP_DEFS.rtxceracu({v2})`. The pages load no CDP engine, manual or licence file.

Result: RTX Ceracu 12 scenarios, RTX Ceracu 2 7 scenarios. Settings sent to the engine and error messages match in every scenario; all 9 renders are byte-identical. The harness compares the settings object the engine receives in place of a CDP command. Error cases are set directly on both pages (`sc.direct`, `scenarios.old.applyNew`), because neither page loads a preset with invalid values; for the same reason their preset round trip reports the error message, as in the originals.

Accepted differences:
- Upper-case title, tab title "· CDP Toolbox", labels with ranges ("Cycles (1–1024)"), and the input limits now set on the fields (the originals set none on fast, cycles and seed).
- Output channels and the seed (now "Random seed", with its New seed button) are in Common settings. RTX Ceracu 2's three timing fields sit in the Attack timing section with the curve.
- The header says "Not a CDP process · rendered in the page by its own engine" in place of a command line. "Process notes" holds the original notes text. A new Engine notes panel describes the engine.
- Stereo sources: "RTX CERACU requires a mono source." in place of "Choose a mono WAV." Render progress reads "Rendering 9 / 13…".
- Presets: the same format as the originals (`process` rtx.ceracu / rtx.ceracu2, version 1, `parameters` with the stream rows), plus `mode` and `automation` keys the originals ignore, so presets load in both directions. RTX Ceracu 2 still converts RTX Ceracu presets.

Library additions: `def.noCDP` (worker with only the custom job, classic worker so the page also renders from file://, no CDP licence footer), `def.manualLabel` / `def.manualHTML` (process notes in place of a CDP manual), `def.logNote`, worker progress messages (`{progress, total}`), a module `command()` hook, `CDP.page.module(id)` for tests, and labels without a CDP name. Every other page's visible text is unchanged with the new library (checked page by page against the previous version).

## SYNTH WAVE

`node library/tests/render.js Wave` covers the four waveform modes, fixed values, both breakpoint lanes, PCM16 and float WAV, and the WAVE-001 overflow guard. The held-pitch case checks each native lookup at 22,050 Hz. The Glissando case checks a spline render against cdp-wasm 0.7.0 and exercises a pitch-point drag after rendering in Chromium.

Library additions: `input: 'none'` gives a generator its own output timeline. A Type 1 pitch parameter can opt into Glissando with `glissando: true`. Its point positions and spline handles live in the preset. Grid or adaptive sampling produces the engine table when rendering.

## SYNTH NOISE, SYNTH SILENCE and CLICKNEW

`node library/tests/render.js <Page>` covers 13 scenarios across Noise, Silence and Clicknew. Noise tests both amplitude forms, PCM16 and float output, and the sample-count guard. Silence tests both output formats, a one-frame file, and the zero-frame guard. Clicknew tests both accepted rates, single and multiple onsets, and its timing and format guards. Its unseeded pulse is checked for 21-frame length, placement and silence between onsets in both the page and direct engine renders.

## SYNTH CLICKS

`node library/tests/render.js Clicks` checks both native modes, the original Clicks preset, raw score text, flags and preflight validation. The page and direct engine renders are checked for onset frames, pulse length, silence between clicks and repeatability within each accent level. The pulse itself can vary between renders.

## Remaining SYNTH processes

Chord, Spectra, Impulse, Multiosc, Multisynth, Newscales, Newsynth, Pulser Synth, Synspline, TS Oscil, TS Trace and TSConvert render with the existing CDP core and side modules from cdp-wasm 0.7.0. Pulser Synth offers the PULSERSYNTH-001 option to send two identical fixed-spectrum rows to CDP mode 2. SYNFILT renders with the corrected `synfilt.wasm` from cdp-wasm 0.8.0 (Oliver Larkin’s fixes to the CDP8 source), loaded into the unchanged 0.7.0 core; the kernel is named in `defs/synfilt-kernel.js`. `node library/tests/render.js Synfilt` compares the page render with a direct run byte for byte, checks the pitch windows and the SYNFILT-003 Q readout, and checks that 1 s, 3 s and 7 s renders sustain at full level with a fade-in and a trimmed tail (SYNFILT-005, -006 fixed by the kernel).

The render tests cover all synthesis modes, named arguments, breakpoint files, numbered WAV selection and text results. Unseeded processes use signal or timing checks in place of byte equality. The old preset check covers all 24 modes of the thirteen migrated pages. The review follow-up also checks the CLICKS-002 preflight in both modes, the Clicknew float label and repeated pointer drags in Drunk.

## GENERATORS: CHIRIKOV, LOGISTIC, FRACTAL and EXTSPEAK

The four programs listed as GENERATORS by other CDP frontends, built from the CDP8 source (commit 28bc42c). CHIRIKOV and FRACTAL (FRACTAL WAVE) run the side modules from cdp-wasm 0.7.0. LOGISTIC and EXTSPEAK are not built by CDP8 or installed with Release 8; their engines are compiled for this project from the same source and load into the unchanged 0.7.0 core (`tools/build-engines.md`).

`node library/tests/render.js <Page>` covers 22 scenarios: CHIRIKOV sound modes 1–2 (WAV) and pitch modes 3–4 (text file without extension, CHIRIKOV-003); LOGISTIC fixed R, chaotic R, R range file and time-step range file (every numbered text file compared); FRACTAL mode 1 with and without -s, -o and interval warp, and mode 2 from a 100-sample wave cycle; EXTSPEAK modes 1, 3, 4 (seeded), 9, 15 and 18 with three input files. Each scenario compares the page render with a direct run, byte for byte, plus one validation message per page.

Library additions: `textResult` and `outPattern` can depend on the mode (CHIRIKOV), the readout shows on pages without a source, a pitch lane can be roll-only with a held-step file (`rollOnly`, `rollFile: 'steps'`, FRACTAL shape on a second timeline), and the `syllables` module takes options for a page that reads syllables from bank slot 1 with its own mode numbering (EXTSPEAK). ENVSPEAK and RTX EnvSpeak keep the defaults.

Not checked against desktop executables: Release 8 on the Mac has `chirikov` and `fractal` but not `logistic` or `extspeak`.

## CHORD and RTX Chord

CHORD edits the same native MIDI and Hz datafiles with numeric text, note names and a pitch-only Chord view. The native mode 3 guard is unchanged. RTX Chord shares the preset ID and joins one CDP CHORD mode 1 render per chord in sequence mode. The tests measure the pitches after typing and clicking, compare the joined samples with independent mode 1 renders, and check every chord in both PCM16 and multichannel float output.

## REVERB and ENVNU

Fastconv, Reverb, Roomresp, Roomverb, Tapdelay, Expdecay and Peakchop are faithful CDP pages. They expose the CDP commands and put the Data files panel before Render. ROOMRESP writes text and warns above 50 reflections per surface (nrefs), since large values can use gigabytes of browser memory. PEAKCHOP writes audio in mode 1 and an envelope in mode 2.

`node library/tests/render.js <Page>` compares audio and text with direct cdp-wasm runs. The tests use both FASTCONV input forms, custom reflections and delay lines, stereo and multichannel output, EXPDECAY end times, and both PEAKCHOP modes with breakpoints. They also check that malformed FASTCONV text from the Data files panel is blocked before render and that both ROOMRESP resolution settings reproduce the same file. On desktop CDP, ROOMRESP reproduced the same resolution behaviour and PEAKCHOP wrote the extra silent envelope row for a stereo source.
## DISTORT sub-processes (distort average … distort telescope)

23 pages, one per process of the `distort` program: Average, Cyclecnt, Delete, Divide, Envel, Filter, Fractal (DISTORT FRACTAL, not FRACTAL WAVE), Harmonic, Interact, Interpolate, Multiply, Omit, Overload, Pitch, Pulsed, Reform, Repeat, Repeat2, Replace, Replim, Reverse, Shuffle and Telescope (files `Distort<Name>.html`, definitions `defs/distort<name>.js`). They run the `distort` side module from cdp-wasm 0.7.0, chosen in `defs/distort-kernel.js`, which also holds the shared mono check, the -s skipcycles field and the wavecycle-count curves. Plain controls: fixed numbers, integers, switches, Type 1 curves on the source clock (DISTORT PULSED: on the impulse-stream clock), and plain-text data files (ENVEL envfile, HARMONIC harmonics-file, PULSED env and transp) with the Data files panel.

`node library/tests/render.js Distort<Name>` covers 68 scenarios: every mode, fixed and breakpoint values, the options, and one validation message where the page blocks input. Every render is byte-identical with a direct cdp-wasm run, except DISTORT PITCH, which CDP seeds from the clock (DISTORT-010): there only the format and valid samples are checked.

Library additions: the Spectrum editor (`CDP.modules.spectrum`) gains two opt-in options used by DISTORT HARMONIC, `unipolar` and `compact`, and its presets leave out partials below `partialMin`; NEWSYNTH is unchanged. DISTORT CYCLECNT prints its count and writes no file; its page runs a custom worker job (`workerCode`) that keeps CDP's printed text as the Text result. `tests/render.js` gains `textStdout` to compare that text with a direct run.

## DISTORT standalone programs (CLIP … DISTWARP)

14 pages for the other programs of the DISTORT chapter: Clip, Quirk, Distcut, Distmark, DistmoreBright, DistmoreDouble, DistmoreSegsbkwd, DistmoreSegszig, Distortt, Distrep, Distshift, WavesetScramble (SCRAMBLE SCRAMBLE; `Scramble.html` is EXTEND SCRAMBLE), Splinter and Distwarp. Each program is chosen in `defs/distort-kernel.js`. The side modules come from cdp-wasm 0.7.0, except DISTWARP, which CDP8 does not build: its engine is compiled for this project (`tools/build-engines.md`, DISTORT-020). Marklists and cuts (DISTMARK, DISTMORE BRIGHT / SEGSBKWD / SEGSZIG mode 1, SCRAMBLE modes 5–8 and 11–14) use the source-cuts editor; DISTCUT writes a set of files (out0.wav …) shown as a Result file set.

`node library/tests/render.js <Page>` covers 53 scenarios: every program, most modes, fixed and breakpoint values, the options, and the validation messages where the page blocks input (mono-only modes, SEGSZIG shrinkto 1–30 ms, DISTORTT duration). Every render is byte-identical with a direct cdp-wasm run (DISTWARP: with this project's engine added). One scenario expects CDP's empty output in DISTCUT mode 2 (DISTORT-022).

Library additions: none in `cdp-lib.js`. `tests/render.js` gains `collectPrefix` for a numbered wav set with another name (DISTCUT /out0.wav …).

## MODIFY (BRASSAGE … VERGES)

17 pages, one per MODIFY process: Brassage, Convolve, Dshift, Findpan, Loudness, Newdelay, Phase, Radical, Revecho, Sausage, Scaledpan, Shudder, Space, Spaceform, Speed, Stack and Verges. RADICAL mode 3 is edited on Scrub.html; the Radical page links to it. Each program is chosen in `defs/modify-common.js` (`MODIFY_CMD`); the side modules (modify, newdelay, phase, verges, dshift) come from cdp-wasm 0.7.0. BRASSAGE and SAUSAGE share their grain parameters in `defs/modify-grains.js`. DSHIFT and SPACEFORM write pan or transposition files with “Open in” buttons (SPACE, SCALEDPAN, DSHIFT, SPEED mode 2).

`node library/tests/render.js <Page>` covers 95 scenarios: every mode, fixed and breakpoint values, the options, the extra input sounds, and the validation messages where the page blocks input. Every render is byte-identical with a direct cdp-wasm run, except where CDP seeds its random numbers from the clock (BRASSAGE, SAUSAGE, SHUDDER, RADICAL shred): there the format (and for BRASSAGE and SAUSAGE not the length) is checked. Printed results (FINDPAN, LOUDNESS 7, SPEED 3–4) are compared with the text a direct run prints; LOUDNESS 8 compares each file of the set; STACK compares the levels CDP prints with the page's layer model.

Library additions: modules `printedResult` (with the worker job `printed`), `labelledSources`, `panLane`, `transposeCurve` and `grainRanges` in `cdp-lib.js`, and the helper `curveFromText` (a time–value file into a curve lane, for the Data files panel and “Open in”). `numberedWavs` takes `modes`. `tests/render.js` gains `auxWavs` (several extra sounds; the scenario's mode is set first), per-scenario `textStdout`, `numberedWavs` and `collectPrefix`, and skips the float check for 16-bit random renders.

## SFEDIT (CUT … ZCUTS, CANTOR … WAVEFORM)

33 pages: twenty for the `sfedit` program (SfeditCut, SfeditCutend, SfeditCutmany, SfeditExcise, SfeditExcises, SfeditInsert, SfeditInsil, SfeditJoin, SfeditJoindyn, SfeditJoinseq, SfeditMasks, SfeditNoisecut, SfeditRandchunks, SfeditRandcuts, SfeditReplace, SfeditSphinx, SfeditSyllables, SfeditTwixt, SfeditZcut, SfeditZcuts) and Cantor, Constrict, Envcut, Isolate, Manysil, Packet, Partition, PrefixSilence, Rejoin, Retime, Silend, Subtract and Waveform. Each program is chosen in `defs/sfedit-common.js` (`SFEDIT_CMD`); the side modules come from cdp-wasm 0.7.0. Time parameters of the three-unit `sfedit` modes (seconds, samples, grouped samples) come from `SFEDIT_COMMON.time()`.

The render tests cover every mode, the options, the extra input sounds and the validation messages. Every render is byte-identical with a direct cdp-wasm run, except RANDCHUNKS, RANDCUTS and TWIXT modes 2–3 (clock seed: format, and for TWIXT length, only). Numbered output sets compare each file; RETIME 11 compares the printed text and RETIME 12 the text file. NOISECUT uses a new test sound, `tests/wav/noisy.wav` (300 Hz tone with white noise at 0.5–0.8 s and 1.3–1.6 s).

Library additions: module `sourceRegions` (drag regions on the source; pairs, groups or time–duration lines; seconds, samples or frames) in `cdp-lib.js`. `sourceCuts` gains `ends`, `min`, `init` and `unit`, and works without `modes`; `textFile` gains `check`. `tests/render.js` accepts a list for `collectPrefix` and compares random numbered sets by format only.

## SUBMIX (MERGE, CROSSFADE, BALANCE, INTERLEAVE)

Four pages use `defs/submix-common.js` to select the unchanged `submix.wasm` from cdp-wasm 0.7.0. MERGE, CROSSFADE and BALANCE use two labelled sounds. INTERLEAVE uses an ordered mono list. BALANCE uses the Type 1 numeric curve and the Data files panel for its native `-k` breakpoint file.

The render scenarios check both CROSSFADE modes, fixed and breakpoint BALANCE, pasted breakpoint text, each numeric flag, source constraints and multichannel output. Successful runs compare WAV format and samples against a direct cdp-wasm run. INTERLEAVE also checks that every input reaches its own channel and that shorter inputs are padded with silence. See the [SUBMIX engine observations](../docs/CDP-interface-modules.md#submix--engine-observations).

## SNDINFO (CHANDIFF … ZCROSS, ONSET, PEAKFIND, SEARCH SIGSTART)

20 pages: seventeen for the `sndinfo` program (SndinfoChandiff, SndinfoDiff, SndinfoFindhole, SndinfoLen, SndinfoLens, SndinfoLoudchan, SndinfoMaxi, SndinfoMaxsamp, SndinfoMaxsamp2, SndinfoPrntsnd, SndinfoProps, SndinfoSmptime, SndinfoSumlen, SndinfoTimediff, SndinfoTimesmp, SndinfoUnits, SndinfoZcross) and Onset, Peakfind and SearchSigstart. Each program is chosen in `defs/sndinfo-common.js` (`SNDINFO_CMD`); the side modules (sndinfo, onset, peakfind, search) come from cdp-wasm 0.7.0. Pages that only print use the Printed result module; several input files use Labelled sources. SndinfoUnits has no input sound and takes note names and intervals as words.

The render tests compare the printed text, or the written text file (MAXI, ONSET, PEAKFIND, PRNTSND), with a direct cdp-wasm run, and cover the options, the extra input sounds and the validation messages. Library additions: “Download all N files as ZIP” on every page with a set of outputs (`numberedWavs` and `textResult` with `set`; shared `zipFiles`, also used by SHRINK), asked for after the SFEDIT review.

## HOUSEKEEP browser render tests

Run `node library/tests/housekeep.cjs` from the repository root. An optional regular expression selects page names. The suite visits every HOUSEKEEP page and engine mode, checks the data-file panel and commands, and compares all resulting WAVs and lists with a direct CDP WASM run. Audio checks cover polarity, ordered channels, gating, deglitching, and the difference between resampling and changing only the header. When desktop `housekeep` is on PATH, the suite also checks the reported DISK, EXTRACT mode 5 and REMOVE failures in a temporary directory.

The six side modules come from cdp-wasm 0.7.0. The HOUSEKEEP utility worker closes any remaining streams after CDP returns, which preserves the native process-exit behaviour of SORT 1 and 2. See the [HOUSEKEEP engine observations](../docs/CDP-interface-modules.md#housekeep--engine-observations).

## ENVEL

The 27 pages cover all 22 commands in `envel`, FLATTEN, SPIKE, TOPANTAIL2, TREMENV and standalone width-controlled TREMOLO. WARP, RESHAPE and REPLOT offer all 16 native modes. Mode 16 shows CDP’s peak count in the result panel and keeps any write error in the render log.

Run `node library/tests/render.js <Page>` for each editor. The tests exercise every mode and compare WAV data, breakpoint text, binary envelope samples and window metadata, and TIMEGRID’s numbered WAVs with direct CDP runs. The peak-count cases compare the displayed count with the native log. CREATE tests graph gestures and synchronisation with typed and pasted text. RESHAPE tests the loaded contour and the Envelope authoring span from the file. PLUCK uses unseeded noise and is checked by format, length and signal presence.

The binary envelope input and result modules are in `defs/envel-files.js`. The mode 16 worker hook is in `defs/envel-peak-faults.js`.

## MULTICHANNEL · MCHANPAN mode 1

The Timed path page uses the stock `mchanpan.wasm` from cdp-wasm 0.7.0. It accepts a mono WAV, stages `/panfile.txt`, and passes `outchans` (3–16, default 8) and optional `-f focus` (0–1, default 1 when omitted). The default command is `mchanpan mchanpan 1 /in.wav /out.wav /panfile.txt 8`. The browser still downloads the native WAV while the monitor plays its separate stereo preview.

| Check | Result |
|---|---|
| Time and ordering | `read_mchanpan_data` reads non-negative seconds. `newposition` rounds the next time to a source sample and updates the gains in 128-sample steps. The row's `pantype` governs the segment leaving it. The editor requires strictly increasing times. The source checks against its initial `lasttime` without updating it. The WASM accepted duplicate and decreasing times, which can suppress segments or return silence (MCHANPAN-005). |
| First and last timepoints | CDP accepts a positive first time and starts from its position at sample zero. On the mono fixture, `0.5 1 1 / 1 4 1` produced the same WAV bytes as `0 1 1 / 1 4 1` (MCHANPAN-003). A path can extend past the source, in which case the output ends with the source. A single fractional timepoint rounds to a speaker and can return silence below 0.5 (MCHANPAN-004). |
| Same endpoints, three path types | At focus 1 over 0–1 s, Direct crossfaded between 1 and 4. The dominant speakers were 1 → 2 → 3 → 4 clockwise, and 1 → 8 → 7 → 6 → 5 → 4 anticlockwise. With a start at 0.5, 8 and 1 began at equal level before continuing to 2. A final rotation can leave a quiet neighbouring speaker after the last timepoint (MCHANPAN-002). |
| Focus at speaker 2 | Measured source-relative amplitude for speakers 1, 2 and 3: omitted `[0, 1, 0]`, explicit 1 `[0, 1, 0]`, and 0.9 `[0.05, 0.95, 0.05]`. The 0.9 law in the executable adds half of the spread amount to each active side of the pan, so the centre gain is 0.95. |
| File and gestures | Chromium imported a file with a comment and padded decimals, then dragged one point through several pointer moves. Only its position changed. The export matched every value in the table. One Undo restored the imported file byte for byte. Reducing the output count left the over-range timepoint visible and flagged. Pasting through Data files staged the exact text. |
| Monitoring and file archive | Chromium showed eight native meters. Switching from stereo fold-down to solo, changing monitor level, and switching back kept the WAV download byte-identical to the original result. The preview stayed at the same playhead time. The monitor level persisted after reloading the page. |

A rotation followed by Direct can leave the next segment starting on the wrong speaker. With `0 1 1 / 0.7 4 0 / 1.4 6 0` it fades from 1 to 6 after rotating toward 4 (MCHANPAN-001). The ring shows the authored path and the page flags the difference.

Source: [CDP8 MCHANPAN](https://github.com/ratoci/CDP8/blob/main/dev/standalone/mchanpan.c). Browser scenarios: `node library/tests/render.js Mchanpan`.

### MCHANPAN mode 1 · Drawing and views

| Check | Result |
|---|---|
| Anticlockwise wrap | Drew 1 → 6 on the eight-speaker ring. The four timepoints carried native positions 1, 8, 7 and 6 with `pantype -1`. The native render reached those speakers in that order. |
| Two clockwise turns | Drew two complete turns in 1.8 s. The file contained 17 timepoints with `pantype 1`. The render reached all eight speakers in sequence on each turn and passed speaker 1 at the start, between turns and at the end. |
| Display and presets | Spiral and Rings exported the same bytes as Flat, including comments and decimal padding. Both layouts returned after loading a preset. |
| Curve editing and Undo | A vertical drag changed the incoming rotation direction and kept the time. One Undo restored the previous file byte for byte. A drag beyond a full turn flagged the timepoint, blocked Render and Export, and left the staged file intact. |
| Ring drag direction | Dragging timepoint 2 of `0 1 1 / 1 3 1` anticlockwise past speaker 1 to speaker 8 wrote `0 1 -1 / 1 8 1`. A clockwise drag to 6 kept `pantype 1`. The ring follows the drag unwrapped, as the position curve does. |
| Drawing across existing timepoints | A stroke that reversed direction kept its turning point. Drawing from an existing timepoint reused that time, shifted a later timepoint by the draw duration, and was undone in one step. |

## MULTICHANNEL · CRYSTAL ROTATE (December 2026)

Page `Crystal.html`, definition `defs/crystal.js`, engines `crystal.js` (npm cdp-wasm 0.7.0, unchanged) and `sfedit.js`. Design: `archive/working-papers/design-notes/crystal-design.md`. Checks (scenarios in `tests/render/crystal.js`):

1. **Score against render.** One vertex (0.5, 0.2, 0), rota = rotb = 0.1, tstep = twidth = 1: the page's computed onsets of groups 1–3 match the first audible sample of the render within 2 ms (crystal.c formulas: onset = start + twidth/2·(1+X), rotation summed over earlier groups).
2. **vdat round trip.** The command table equals the editor values (`0.5 0.2 0 / 0 0 / 0.005 1 / 0.1 0`); the Data files panel loads a pasted vdat into the editor.
3. **Region as the cycle.** `sfedit zcut 1 /in.wav /cycle.wav 0.2 0.23` then `crystal rotate 2 /cycle.wav …`: the page's data chunk equals a direct Node run of the same two programs.
4. **Pair stepping.** Mode 4 and mode 8 with 4 groups: the channels that carry signal per group are 5–7, 6–8, 7–1 (mode 4) and 5–6, 4–5, 3–4 (mode 8), not 1–3 / 1–2 as the usage implies: CDP steps the pair in its level-check pass too (CRYSTAL-005). With 6 groups mode 4 starts on 7–1. The page's predicted pairs match the render.
5. **Mode 10.** Four groups write `out0.wav` … `out3.wav`, identical to the direct run.
6. Every render scenario is byte-identical to the direct cdp-wasm run.

## MULTICHANNEL · BROWNIAN (December 2026)

One page, both modes: `Brownian.html`. Definition `defs/brownian.js` (process-specific module `brownian`); engines `brownian.js` (npm cdp-wasm 0.7.0, unchanged) and `sfedit.js` (zcut for a region used as the cycle). New shared sub-editor `CDP.cyclePicker` in `cdp-lib.js` (additive; no existing page uses it yet). Design: `archive/working-papers/design-notes/brownian-design.md`. Checks (scenarios in `tests/render/brownian.js`):

1. **Walk against CDP.** After every render the page's computed walk must give CDP's output length exactly (start frame of the last event + its length, after the BROWNIAN-003 trim); this checks every gap of the walk and, in mode 2, the last pitch. With isolated events, each event's two loudest channels must be its computed speaker pair.
2. **Chain against a direct run.** The direct Node run does the optional `sfedit zcut`, `brownian motion` and the trim; every scenario is byte-identical.
3. **Faults.** Line mode with sstep 1 leaves the line (BROWNIAN-006); the −96 dB stop; refusals for BROWNIAN-001 (range narrower than step) and BROWNIAN-004 (mode 2 plo curve below its start).
4. **Editor.** The seed gallery builds 12 thumbnails and a click sets the seed; the zcut step appears in the command.

## MULTICHANNEL · TRANSIT (December 2026)

Six pages, one editor: `TransitSimple.html`, `TransitFiltered.html`, `TransitDoppler.html`, `TransitDoplfilt.html`, `TransitSequence.html`, `TransitList.html`. Definition `defs/transit.js` (shared) plus `defs/transit<command>.js`; engines `transit.js` and `newmix.js` (npm cdp-wasm 0.7.0, unchanged), with `modify.js` and/or `filter.js` where the page makes sounds. Design: `archive/working-papers/design-notes/transit-design.md`. Checks (scenarios in `tests/render/transit*.js`):

1. **Mixfile preview against CDP.** The page's port of transit.c (`TRANSIT_MODEL`) gives CDP's mixfile in 1,494 random settings run in Node (all commands and modes), and after every scenario render the page confirms that CDP's mixfile matches its preview.
2. **Chain against a direct run.** Each scenario lists its preparation steps by hand (`modify speed 2`, `filter lohi 1`); the direct Node run does those steps, `transit`, the TRANSIT-002 repair and `newmix multichan`. Every scenario is byte-identical to it, and the page's command lists the same steps.
3. **Faults.** Mode 5 leaving the ring: 14 lines without a channel count are repaired (TRANSIT-002), and the status line names TRANSIT-001. SEQUENCE mode 2 with three sounds shows TRANSIT-006.
4. **Editor.** A press on the top view near the mode-3 closest point at speaker 3 sets mode 3, focus 3; the mode-4 drawing turns focus 3 into 3.5. Dragging the last source card onto the first changes the command order. LIST writes `/list.txt` from the cards.
5. **Checks.** Mode-dependent max, half-value focus, tail rules (lim > dec, tlim < thresh, maxdur > dur), dur at least twice the first sound, odd card count, stop-band above pass-band.

## MULTICHANNEL · Plain pages (Batch 1)

The render scenarios compare CDP's native WAV with a direct cdp-wasm 0.7.0 run and check that the monitor has one meter per output channel.

| Page | Scenarios |
|---|---|
| Mton | Identical outputs at 8 and 16 channels. Stereo is rejected. |
| Mchstereo | A half-channel shift wraps a stereo sound from channel 4 to channel 1. Two stereo inputs use a pasted ochandata file. Assignments follow reordered sounds. Mono inputs, zero pregain and invalid assignments are rejected. |
| StransMulti | All four modes use a four-channel source. The tests exercise speed and semitone curves, output-time breakpoints, acceleration, vibrato rate and depth curves, and the same-frame breakpoint fault. |
| Mchanrev | The default command and a four-channel render check native argument order and fractional centre and spread. Stereo input and invalid centre or spread are rejected. |
| Flutter | A four-channel render reads a pasted chanseq and two curves at gain 2. A second render exercises -r with three sets. Validation covers empty and out-of-range sets, near-zero gain and the one-set -r fault. |

## MULTICHANNEL · Reused modules (Batch 2)

The tests compare each render with cdp-wasm 0.7.0 and check the WAV channel count or the native mixfile. The MCHSHRED checks use the format and length because CDP seeds its permutations from the clock.

| Page | Scenarios |
|---|---|
| Mchiter | Target duration with a delay curve and repetition count with fixed seeds. Also checks the native varying fade error. |
| Mchshred | Mono to five channels and four-channel to four-channel shredding. Rejects incompatible sources and scatter beyond the rounded chunk count. |
| Mchzig | Mode 2 stages a pasted route, checks a route that reaches the file end, and validates splice distance and the neighbour rule. Mode 1 tests native random zigzags, duration and splice compatibility. |
| FrameShift | Modes 3–8 check permutation, reflection, bilateral and BEAST conversions, a swap and channel gain. The gain accepts a scalar channel or a list. Modes 1–2 test rotations and timed permutations. |
| Mchanpan | Existing timed path tests plus modes 2–7, 9–10: switching, spreading, antiphony, remapping, rotation and random switching. Mode 8 is Sound Loom-only. |
| Panorama | Native mixfiles for evenly spaced speakers and explicit positions. Checks the width and offset rules, group size, angle data and the two-input randomisation error. |

## M-C TOOLKIT · Plain utilities

Eight browser pages use the pinned cdp-wasm 0.7.0 engines and the CDP8 Multi-Channel Toolkit reference. The render scenarios compare native WAV chunks and printed reports against the direct engine. They also check individual CHANNELX results, CHORDER silence and duplication, CHXFORMAT mask and GUID changes on a staged copy, all ten INTERLX formats, NJOIN file-list editing and cue export, NMIX sample format and offset, RMSINFO time selection and the SFPROPS single-value flags.

## PVOC

PVOC ANAL, EXTRACT and SYNTH use the pinned cdp-wasm 0.7.0 PVOC side module. FTURANAL ANAL and SYNTH use the stock FTURANAL side module from the same package. The browser reuses the native .ana or .pvx from PVOC ANAL as the source for resynthesis or feature extraction. It displays the format, FFT size, channel count, frame count, analysis window and hop from the file header.

| Check | Result |
|---|---|
| PVOC ANAL | Standard .ana and .pvx produced paired amplitude/frequency frames. Legacy envelope and magnitude modes produced a single float per bin. A request for 61 points produced 62. The native .ana limit was 8192 and .pvx reached 32768. Tests compared output chunks with a direct run and verified that downloads matched the browser engine's bytes. |
| PVOC EXTRACT | Odd, even, and bounded resynthesis matched direct WAV renders. Default output from PCM reproduced PVOC-002, and the marked `-f` option rendered float32. An all-zero channel selection was rejected. |
| PVOC SYNTH | Native .ana and .pvx fixtures generated with PVOC ANAL resynthesized to mono. Browser and direct-engine WAV format and samples matched. |
| FTURANAL | Mode 1 wrote five feature lists. Modes 2 and 3 reproduced the FTURANAL-001 trap. With the last third-formant entry fixed, permuting earlier third-formant entries gave identical samples in SYNTH modes 5, 6, 9 and 10 (FTURANAL-002). The page exposes mode 8, descending brightness, as implemented. |

In Chromium, the file downloaded from PVOC ANAL was loaded by PVOC SYNTH and FTURANAL ANAL. The FTURANAL ANAL result was then handed to FTURANAL SYNTH and rendered against the original mono WAV.

ANA2PVX and PVOCEX2 are listed in the CDP8 reference and have desktop executables. Neither is included in the repository's pinned browser engine package. PVOC ANAL supplies native mono .pvx output directly. PVPLAY is a separate playback utility. [CDP PVOC manual](https://www.composersdesktop.com/docs/html/cpvocman.htm)

## REPITCH pilot (5 pages)

GETPITCH, SMOOTH, QUANTISE, GENERATE and TRANSPOSEF, built from the approved design note `archive/working-papers/design-notes/repitch-design.md`. Shared modules in `defs/repitch-common.js`: Pitch file source (`.frq`), Pitch view (input trace, result, pitch set, mean pitch, transposition on one note axis) and Pitch data result. Render tests compare the page's binary pitch file, transposition file, text file or analysis file with a direct cdp-wasm run; `pitchSource` in a scenario makes the input `.frq` from `vox01.wav` with pvoc anal 1 and repitch getpitch 1.

- REPITCH-001 (GENERATE writes srate seconds of windows): the fault layer cuts the file with `repitch cut 2`; its scenario checks the window count (`expectWindows`).
- REPITCH-002 (SMOOTH time-frame curve always fails): the scenario expects the render error.
- Not covered by an automated test: TRANSPOSEF mode 4 (a transposition file loaded through the page's own file input). Hand test: SMOOTH or QUANTISE mode 2 → download `.trn` → TRANSPOSEF mode 4.

## MULTICHANNEL · Plain own-design processes (Batch 6)

Nine pages cover CASCADE modes 1–10, CRUMBLE and FRACTURE modes 1–2, SPIN STEREO modes 1–3, SPIN QUAD modes 1–2, and all four TANGENT processes in modes 1–2. TANGENT generates text mixfiles. The native output and the existing multichannel monitor are used by the audio processes.

## SPECFNU · Plain 23-mode page

The SPECFNU scenarios build an analysis from `vox01.wav` at 512 points and exercise each native mode, a narrowing breakpoint file, the five pitch-field markers, interval data and invalid parameter combinations. Analysis outputs are compared with the direct cdp-wasm run. Modes 7, 21 and 22 trap when CDP8 closes the finished text file a second time (SPECFNU-001); mode 20 can write zero audio frames. The page reports those native errors. See SPECFNU-001 to SPECFNU-006 in the module register.

## SPECFNU+ · Formant map (all modes except 20)

`SpecfnuPlus.html` shares its definition with the plain page (`defs/specfnu-common.js`) and adds the Formant map (`defs/specfnu-map.js`) and a WAV source (pvoc anal 1). The scenarios render the four pilot modes and compare with the direct engine, then check the map: clicking F3 in mode 6 changes `formantlist`, copying the measured F1 track writes a `frq1` breakpoint lane in mode 9, a mode 12 render is analysed again (Source / Result / Both), and a WAV source is analysed and its formants found. The second round adds all other modes except 20 (SPECFNU-003): every binary mode renders and compares with the direct engine, the text modes 7, 21 and 22 return CDP's text, clicking F3 in mode 2 sets `centre` 3 on a peak, and dragging F2 up in mode 8 raises `mov2`. The plain page's modes 7, 21 and 22 now return CDP's text through the SPECFNU-001 fault layer; their direct reference run reads the file after the same trap.


## REPITCH pitch-file utilities

ANALENV writes the binary window-loudness envelope, and PCHTOTEXT writes native pitch breakpoint text. BRKTOPI sets a fixed 44.1 kHz source clock with 1024 analysis points and a 128-sample hop. CUT (three modes), FIX, INSERTSIL and INSERTZEROS (two modes each), INTERP (two modes), NOISETOSIL and PITCHTOSIL use the existing Pitch file source and Pitch view. Each writes the native binary pitch result. The render scenarios exercise all modes and compare the results with direct cdp-wasm runs.

## SPECNU · Plain transformations

FRACTAL SPECTRUM renders a held fractal shape. CLEAN and SUBTRACT stage matching analysis pairs. RAND, REMOVE and SQUEEZE use the existing breakpoint controls. SLICE and SPECGRIDS offer analysis results individually and in a ZIP. SPECULATE gives a numbered WAV set. MATRIX supports the four native modes and displays the generated text matrix in mode 1.

## SUBMIX · Plain transformations

FADERS takes a balance table plus a fixed or time-varying overall gain. INBETWEEN and INBETWEEN2 return numbered WAVs. MERGEMANY mixes matching input formats from their starts and retains CDP's normalisation.

## M-C TOOLKIT · Ambisonic encoding and decoding

ABFPAN offers decoded quad WAV, tagged quad WAVEX and first-order B-format. ABFPAN2 offers horizontal or periphonic B-format with a fixed elevation. FMDCODE takes that output and writes one of 12 speaker layouts, with channel count and order in each choice.

## TANGENT+ · Fly-by view (four programs on one page)

`TangentPlus.html?program=onefile|twofiles|list|sequence` uses the plain TANGENT definition (`defs/tangent-common.js`, `TANGENT_PAGE(process, true)`) with the Fly-by view (`defs/tangent-flyby.js`) and a port of `new/tangent.c` (`defs/tangent-model.js`). Before writing the page, the port was compared with the engine's mixfile in 400 random cases (all programs, both modes, jitter curves, -r, -l): all lines matched within the printed 6 decimals. The scenarios render each program with the plain pages' checks (command, CDP's mixfile, ZIP), then require the page's model to give CDP's mixfile, and check the view: clicking speaker 3 sets `-f 3`, the skew divider, the far-end drag for `maxangle`, the arrow for `-r`, the TANGENT-003 note, and the TANGENT-004 refusal. `render.js` scenarios accept `query` (appended to the page URL).


## SPIN+ · Turntable view (STEREO and QUAD on one page)

`SpinPlus.html?program=stereo|quad` uses the plain SPIN definition (`defs/spin-common.js`, `SPIN_PAGE(quad, true)`) with the Turntable view (`defs/spin-turntable.js`) and a port of `science/spin.c` (`defs/spin-model.js`). Before writing the page, the port was compared with engine renders (sine on one input channel, 1 ms RMS per output channel): speaker levels match within 0.001 in all five modes (stereo 1–3, quad 1–2, boost and att on, both rotation directions), and the output length matches to the frame with Doppler on (rates 0, 0.3, 1, 3, −2; DOPL 0–12). The comparison found SPIN-003 (stereo mode 1 keeps the front/rear state of its level-scan pass), SPIN-004 (QUAD bare centre: boost / 2 on sound 2's inner speakers) and SPIN-005 (QUAD with buffer expansion 1: wrong levels near the first buffer reload). The scenarios render both programs in all modes, require the model's output length to equal the render's, check the SPIN-002, -003, -004 and -005 flags, and turn the turntable anticlockwise in draw mode, which must write negative RATE points.

## CRUMBLE+ · Breaking plate view

`CrumblePlus.html` uses the CRUMBLE definition (now `defs/crumble-common.js`, `CRUMBLE_PAGE(plus)`; the plain page is unchanged) with the Breaking plate view (`defs/crumble-plate.js`). The plate shows the channel groups of `science/crumble.c` at the shown output time (group k starts at ORIENT + k × group size; stages change when the output write time reaches STT, STT+DUR1, …). The group order is seeded random and is not predicted; after the render the view measures every output channel. The scenarios require that, in every time column away from a stage boundary, the sounding channels form whole groups as the plate draws them (the check fails when ORIENT is shifted by one), and drag the first crack (ORIENT 3 to 6) and the DUR1 boundary on the ruler.

## FRACTURE+ · Envelope cards and streams

`FracturePlus.html` uses the FRACTURE definition (now `defs/fracture-common.js`, `FRACTURE_PAGE(plus)`; the plain page is unchanged) with `defs/fracture-shards.js`: the ETAB file as envelope cards with a drag editor that keeps CDP's rules, the stream positions of `new/fracture.c` as spokes, measured speaker levels after the render, and a mode 2 view of the front (FRNT at the shown time), DEPTH, ZPOINT and LOPNT. The scenarios add a card by double-click, drag its only peak (it must stay at level 1 and move in time), check the ETAB panel, render again with the edited file, check linear stream positions and the measured levels.

## CASCADE+ · Echo staircase

`CascadePlus.html` uses the CASCADE definition (now `defs/cascade-common.js`, `CASCADE_PAGE(plus)`) with `defs/cascade-stairs.js`. The mode names now say which modes give stereo and 8-channel output (on the plain page too; there is no separate channel-count parameter in CDP). The scenarios check the output channel count against the plan in modes 1–5 and 9, require the channels that sound in the render at each echo slot to be exactly those of the staircase (modes 4 and 5), add a cut by clicking the waveform (mode 9) and check the approximate-plan note with RAND.

## MCHZIG+ · Zigzag ribbon

`MchzigPlus.html` uses the MCHZIG definition (now `defs/mchzig-common.js`, `MCHZIG_PAGE(plus)`) with `defs/mchzig-ribbon.js`. MCHZIG-003 now states its cause (the seed is read only with `-a`). The scenarios check the warning (seed without `-a`) and its absence (with `-a`), draw a zigzag and use it in mode 2 (CDP must render the resulting time file), and drag a mode 2 corner (the time file must change and render).

## FRAME SHIFT+ · Snake ring

`FrameShiftPlus.html` uses the FRAME SHIFT definition (now `defs/frameshift-common.js`, `FRAMESHIFT_PAGE(plus)`) with `defs/frameshift-snake.js`, modes 1–2 only (3–8 stay on the plain page). The scenarios use a four-channel source with sound on channel 1 only and require the computed share of every speaker to match the render within 0.03 in each 20 ms window (clockwise curve, anticlockwise with a timed snake and SMEAR, mode 2 with two rates), check the FRAME-003 note and the start speaker, and draw a route by clicking speakers, then render it.

## TEXTURE pilot · Simple and Decorated

`TextureSimple.html` and `TextureDecorated.html` (DECORATED, PREDECOR, POSTDECOR by a choice) use the Texture editor (`cdp-lib/texture.js`) and `defs/texture-common.js`; design note `archive/working-papers/design-notes/texture-design.md`. Each scenario renders with seed 1 twice and requires identical output. SIMPLE: all five modes (fields, changing fields, sets, changing sets with quarter tones, none with -c -p and a packing curve), the notedata text and command, a drag on the MAXPICH edge of the diagram, a harmony key click and typed pitches (`C4 Eb4+50 G4` must give 60, 63.5, 67), refusals for an empty harmony, a set outside the pitch band and SNDLAST above the bank; pasted notedata rendered as is, and loaded into the editor. DECORATED: mode 1 with roll gestures (add, ArrowUp, Delete, undo), a drag of the GPPAKHI handle, save and load of a named line; PREDECOR with chords, -e and -k; POSTDECOR mode 2 with a GPPAKHI curve and -h; a quarter-tone line; refusal of an empty line. The diagram draws rules, not the seeded events; a view of the actual events is a later step (design note, section 8).

## TEXTURE · the other six headings and TEXMCHAN

`TextureGrouped`, `TextureTimed`, `TextureTgrouped`, `TextureMotifs` (MOTIFS, MOTIFSIN), `TextureTmotifs` (TMOTIFS, TMOTIFSIN), `TextureOrnate` (ORNATE, PREORNATE, POSTORNATE) and `Texmchan` use the same Texture editor (`line: 'rhythm'`, `motifs`, `groups` options) and `defs/texture-common.js`. Every scenario renders with seed 1 twice and requires identical output; the argv and the notedata text are checked against the CDP usage. Gestures: the rhythm lane (period = last onset + skiptime, TEXTURE-004; click adds an onset, Delete removes it), the motif roll (drag a bar's end: length 0.3 → 0.5 s; the Level field; Duplicate; library save and load), a new and a deleted ornament. Refusals: empty rhythm, empty ornament, a motif note of length 0, MOTIFSIN and TMOTIFSIN in mode 5, TEXMCHAN position above outchans and -z with two channels. TEXMCHAN checks the output channel count (4 and 8).

## SUBMIX · Standard mixfile transformations (15 pages)

TEST, GETLEVEL, FILEFORMAT, DUMMY, ONGRID, ATSTEP, SYNC, SYNCATTACK, ATTENUATE, PAN, SHUFFLE, SPACEWARP, TIMEWARP, ADDTOMIX and MODEL share the standard-format maquette (except FILEFORMAT, which has no input). Each native mode has a render scenario. Text output is compared byte for byte with cdp-wasm 0.7.0; the scenarios also check round trips, native names, line order, output blocks, ZIP contents, input validation and the relevant interface controls. The random SHUFFLE, SPACEWARP and TIMEWARP scenarios fix the clock in the test browser worker and direct engine only so a clock-based random seed cannot make the byte comparison intermittent. Native rendering remains random. Known malformed PAN outputs are tested as CDP writes them, with a parser warning rather than fabricated corrected text. See SUBMIX-012 to SUBMIX-024 in the fault register. All five implementation batches passed their targeted browser tests, including the 13 unchanged SUBMIX MIX scenarios.
