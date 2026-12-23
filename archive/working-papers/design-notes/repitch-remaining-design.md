# REPITCH: design for the remaining 21 pages

Follows `archive/working-papers/design-notes/repitch-design.md` (approved 7 December 2026). That note set the shared base and six page groups; the pilot (GETPITCH, SMOOTH, QUANTISE, GENERATE, TRANSPOSEF) is on main. This note says, page by page, what each remaining page shows and which existing module it uses, so a brief can be written from it. Approved by the owner on 10 December 2026 (answers in section 6).

Sources: modes from `get_maxmode` and ranges from `set_param_ranges` (`CDP8 dev/cdp2k/tklib1.c`), usage text from `dev/repitch/ap_repitch.c`, constants from `dev/include/speccon.h`. **V** = may vary over time (breakpoint file).

## 1. What is already there

| Piece | Where | Used by the remaining pages for |
|---|---|---|
| Pitch-file source (`.frq`), or a sound turned into one | `defs/repitch-common.js` `REPITCH.source` | every page that reads a pitch file |
| Pitch view: one note axis, input grey, result in colour, dashed set lines, a mean-pitch line, a transposition lane applied to the input | `pitchView` | every pitch-file page |
| Pitch result: the CDP file unchanged, drawn on the view, Download | `pitchResult` | every page that writes a pitch or transposition file |
| Mode 1/2 menu "Pitch file out / Transposition file out" | `REPITCH.outputModes` | APPROX, EXAG, INVERT, RANDOMISE, VIBRATO |
| Roll v5 lane for a mean pitch (Step / Linear / Curved) | SMOOTH `meanpch` | EXAG, INVERT |
| Transposition file as a second input | `transposfInputs` (TRANSPOSEF mode 4) | TRANSPOSE mode 4, COMBINE |
| Time ranges dragged on a timeline, two-way with a text list | `sourceRegions` (SFEDIT) | CUT, INSERTSIL, INSERTZEROS |
| Spectrum editor | `spectrum` | SYNTH |
| Analysis result (play via `pvoc synth`, download `.ana`) | `analysisResult` | SYNTH, VOWELS, TRANSPOSE |

**Cleanup to do first (one small PR):** PITCHINFO (`pitchinfo-common.js`) and SPEC BARE (`specbare.js`) each have their own pitch-file parser. Move them onto `REPITCH.parsePitchData`, so all pitch pages read files the same way. PITCHINFO's parser checks the RIFF chunks more strictly; keep that check in the shared one.

## 2. Page by page

### A. Contour processes

**APPROX** (modes 1–2). prange 0–96 st **V**, trange one window to file length (ms) **V**, srange 8 windows to file length (ms) **V**. All three are optional flags; each gets an on/off switch and a Type 1 curve under the trace. The result is random, so the page has a **Render again** button and keeps the previous result as a faint line for comparison.

**EXAG** (modes 1–6). One menu with two parts: *what* (Range / Contour / Both) and *output* (Pitch file / Transposition file), mapped to CDP modes 1–6. meanpch MIDI 0–127 **V** as the roll lane on the trace (as SMOOTH). range 0–128 **V** and contour 0–1 **V** as Type 1 curves, shown only for the modes that use them.

**INVERT** (modes 1–2). meanpch is optional here (`-m`): roll lane on the trace when switched on. bot/top (MIDI 0–127, default 0 and 127): two horizontal limit lines on the trace, dragged up and down, with number fields. The interval map is new: a small x/y graph, input interval → output interval, both −96 to 96 st. "No map" writes `0` (CDP's default: plain mirror). A "Mirror" preset draws the diagonal y = −x so the user starts from the plain inversion and bends it.

```
 Interval map (st)              out
   +12 ┤╲                        ↑
       │  ╲        •             │
     0 ┼────●────────            │   drag points; click adds, Option-click deletes
       │        ╲                │   [No map] [Mirror] [Load map file]
   −12 ┤          ╲●
       └──┬────┬────┬──→ in
        −12    0   +12
```

**RANDOMISE** (modes 1–2). maxinterval 0–96 st **V**, timestep one window to file length (ms) **V**, slew. CDP accepts slew from −50 to 50 but rejects −1 to 1 (usage: ">1 or <−1"). The page shows slew as one slider with the dead band greyed out and labels "down ×3 … equal … up ×3". Render again + previous result, as APPROX.

**VIBRATO** (modes 1–2). vibfreq 0 to windows-per-second Hz **V**, vibrange 0–96 st **V**, both Type 1 curves. The view draws a preview of the vibrato on the input before Render (simple sine, labelled "preview"), because the effect is easy to compute and helps set the range.

**PCHSHIFT** (no modes). One value, −96 to 96 semitones. A number field plus dragging the whole input trace up or down on the view. Output is always a pitch file.

### B. Region processes

**CUT** (modes 1–3: start / end / both). Two handles on the trace; the mode decides which handles are active. Kept part is bright, cut parts shaded.

**INSERTSIL, INSERTZEROS** (modes 1–2). Regions dragged on the trace (`sourceRegions`), list of time pairs in the text box, two-way. Mode 2 writes sample counts: the page converts from times with the original sample rate read from the pitch-file header and shows both columns. Regions drawn in the colour of the strip they produce (dark = silence, orange = no pitch).

**FIX** (no modes; at least one option must be on, the page checks this before Render). All options on one view:

```
 ┌ Pitch trace ───────────────────────────────────────────────┐
 │ top Hz  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ (-h, drag)   │
 │      ●start Hz (-b)     ╭──╮      ┊░░░░░░░░┊       end Hz ● │
 │  ───────────╮      ╭───╯  ╰───   ┊ remove ┊ ────── (-e)   │
 │             ╰──────╯              ┊ -r  -x ┊                │
 │ bottom Hz ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ (-l, drag) │
 └────────────────────────────────────────────────────────────┘
  Smooth  [ 0 ] times (1–100)  [ ] 2-window glitches (-w)
  [ ] Interpolate through all unpitched windows (-i)
  Order CDP applies: remove by time → remove by frequency → smooth → set ends → interpolate
```

Each line or handle is off until the user drags it or ticks it, so only the flags the user set are written.

**INTERP** (modes 1–2: glide / hold), **PITCHTOSIL**, **NOISETOSIL** (no parameters). Trace + Render only. INTERP shows the mode as two small pictures (a glide and a step across a gap).

### C. Two-input processes

**COMBINE** (modes 1–3, binary output) and **COMBINEB** (modes 1–3, breakpoint text output, `-d` data reduction, > 1, default an eighth-tone). Mode names on the page, not numbers:

1. Pitch + pitch → transposition (how far input 2 is from input 1)
2. Pitch + transposition → pitch (apply a transposition to a pitch line)
3. Transposition + transposition → transposition (add two transpositions)

```
 Input 1  [voice.frq ▾]   pitch      ─────╮__╭────   (trace)
 Input 2  [target.frq ▾]  pitch      ──╮____╭────    (trace)
          or [Draw]  ← roll lane (pitch) / semitone lane (transposition)
 Result                transposition  +3 st ┤  ▔▔╲__╱▔▔ (curve in semitones)
```

Each input is a binary file or a drawn breakpoint line. Drawing uses the roll for pitch and a semitone lane for transposition; the page writes Hz or ratio as CDP expects. COMBINE refuses two drawn inputs (CDP: "impossible to generate binary outfile from exclusively brkpnt infiles"); the page says so before Render and greys the second Draw button. The result is a pitch trace or a transposition curve in semitones, with Download and "Open in TRANSPOSEF mode 4 / TRANSPOSE mode 4".

### D. Spectrum pages (input = analysis file)

**TRANSPOSE** (modes 1–4). Same page as TRANSPOSEF without the formant options: transposition lane (ratio / octaves / semitones, **V**) or a transposition file in mode 4, minfrq/maxfrq **V**, `-x`. Built by copying the TRANSPOSEF def. The page note says the difference in one line: TRANSPOSE moves the spectral envelope with the pitch (formants shift), TRANSPOSEF keeps it.

**SYNTH**. Pitch file + a list of harmonic amplitudes 0–1: the Spectrum editor, untimed, harmonics 1…N as bars. Output is an analysis file, played through `pvoc synth`.

**VOWELS**. Pitch file + one vowel or a time/vowel list. A vowel lane under the trace: timepoints labelled with a vowel name (the 15 of the usage text plus oo, oa, m, r, th, which CDP also accepts), placed in time. CDP glides the formants linearly from one timepoint to the next (`generate_vowels`), so the lane shades between them; one vowel alone is passed as a word. Five fixed values: halfwidth 0.01–10, curve 0.1–10, pk_range 0–1, fweight 0–1, foffset 0–1. Output is an analysis file, played through `pvoc synth`.

```
 Pitch  ────╮___╭──────╮____
 Vowel  |ee ······|a ·········|o ······      click to add, drag to move, menu to change
```

### E. Plain pages

**PCHTOTEXT**: pitch file → text (time Hz pairs). Trace above, text below, Download. **BRKTOPI**: text pitch data → binary; paste or load the text, the page draws it before Render, result trace after. **ANALENV**: analysis file → window-loudness envelope; shown as a curve on the same time axis, with "Open in" pages that take an envelope.

## 3. CDP faults to check during the build

- **REPITCH-002 also hits APPROX and RANDOMISE.** `convert_msecs_to_secs` (`tklib3.c`) multiplies every *time* in a breakpoint file by 0.001 instead of every value. APPROX trange/srange and RANDOMISE timestep call it (`ap_repitch.c` 1183, 1185, 1225), so a curve for those will fail or misbehave as SMOOTH's does. Expected from the source; to be confirmed by a run. Same fault layer as SMOOTH: the faithful page keeps the curve, flags it, and offers the fixed value.
- STRANGE WARP uses the same helper (`ap_strange.c` 404–406): check its page.

## 4. Build checks (not owner questions)

- `brktopi` is a standalone program (`dev/standalone/brktopi.c`), not part of `repitch`. Check that cdp-wasm has it; if not, the page is listed as "engine missing" until it is added.
- ANALENV output format: read it back and decide whether the existing envelope readers can draw it.
- COMBINE mode 1 direction (input 2 ÷ input 1 or the reverse), by a run (from the first note).

## 5. Build plan

1. Shared pitch-file loader (PITCHINFO, SPEC BARE onto `REPITCH.parsePitchData`). Small, shared code, full test run.
2. Batch 1, contour: APPROX, EXAG, INVERT, RANDOMISE, VIBRATO, PCHSHIFT.
3. Batch 2, regions + plain: CUT, INSERTSIL, INSERTZEROS, FIX, INTERP, PITCHTOSIL, NOISETOSIL, PCHTOTEXT, BRKTOPI, ANALENV.
4. Batch 3, two inputs + spectrum: COMBINE, COMBINEB, TRANSPOSE, SYNTH, VOWELS.
5. RTX Retune, after the owner approves a sketch (it needs GETPITCH, GENERATE, COMBINE 1, TRANSPOSEF 4, all on main after batch 3).

Batches 1 and 2: one PR each by ChatGPT. Step 1 and batch 3: Claude. Every PR is reviewed by Claude and merged under the current merge rule.

## 6. Owner's answers (10 December 2026)

1. **Drawn inputs on COMBINE**: yes, input 2 may be drawn as a pitch or transposition line.
2. **Random processes (APPROX, RANDOMISE)**: yes, keep the previous result as a faint line after Render again.
3. **VIBRATO preview** (a computed preview before Render, labelled "preview"): open, not answered yet. Build without it; it can be added later.
4. **Who builds**: ChatGPT builds batches 1 and 2 from a prompt; Claude builds batch 3 and the shared pitch-file loader (step 1).
