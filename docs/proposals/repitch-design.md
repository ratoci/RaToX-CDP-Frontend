# REPITCH design note

REPITCH works on pitch data: a binary pitch file (`.frq`, one pitch per analysis window) made by `repitch getpitch`, and transposition files made from it. The proposal: every REPITCH page shows the pitch trace it works on, before and after, on one note-named pitch axis. Controls that are pitches are drawn on that trace. The monophonic roll v5 is used where the user draws a pitch line (GENERATE, transposition curves, mean-pitch lanes). An RTX page chains CDP processes into a "retune" editor.

Status: approved by the owner on 7 December 2026 ("will need actual user testing"). Pilot built: GETPITCH, SMOOTH, QUANTISE, GENERATE, TRANSPOSEF.

## 1. What CDP offers (checked against CDP8 source)

Modes from `get_maxmode` (`dev/cdp2k/tklib1.c`), parameters from the usage text in `dev/repitch/ap_repitch.c` and ranges from `set_param_ranges` (`tklib1.c`). **V** = may vary over time (breakpoint file).

| Process | Modes | Main parameters | Page group |
|---|---|---|---|
| GETPITCH | 2 (binary pitch file / text Hz file) | tuning range, min pitched windows, S/N dB, harmonics count, lowest/top Hz, data reduction (mode 2), `-a`, `-z` | F |
| APPROX | 2 (pitch / transposition out) | prange 0–96 st **V**, trange ms **V**, srange ms **V** | A |
| EXAG | 6 (1–2 range, 3–4 contour, 5–6 both; odd = pitch, even = transposition out) | meanpch MIDI **V**, range 0–128 **V**, contour 0–1 **V** | A |
| INVERT | 2 | interval map file (or 0), meanpch MIDI **V**, bot, top | A |
| QUANTISE | 2 | q-set file of MIDI pitches, `-o` all octaves | A |
| RANDOMISE | 2 | maxinterval 0–96 st **V**, timestep ms **V**, slew ±1…50 | A |
| SMOOTH | 2 | timeframe ms **V**, `-p` meanpch **V**, `-h` hold end | A |
| VIBRATO | 2 | vibfreq Hz **V**, vibrange 0–96 st **V** | A |
| PCHSHIFT | – | transposition, −96 to 96 semitones | A |
| CUT | 3 (start / end / both) | start, end times | B |
| FIX | – | remove from/to time, below/above Hz, smooth N times, force start/end Hz, `-w`, `-i` | B |
| INSERTSIL, INSERTZEROS | 2 (times / sample counts) | list of time pairs | B |
| INTERP | 2 | – | B |
| PITCHTOSIL, NOISETOSIL | – | – | B |
| GENERATE | – | time/MIDI (or note name) pairs, srate, points, overlap | C |
| COMBINE, COMBINEB | 3 (pitch+pitch → transposition, pitch+transposition → pitch, transposition+transposition → transposition) | COMBINEB: data reduction | D |
| TRANSPOSE, TRANSPOSEF | 4 (ratio / octaves / semitones / binary file) | transposition **V**, min/max Hz **V**, `-x`; TRANSPOSEF also formant extraction `-f`/`-p`, `-i` | E |
| SYNTH | – | list of harmonic amplitudes 0–1 | E |
| VOWELS | – | vowel or time/vowel file, halfwidth, curve, pk_range, fweight, foffset | E |
| PCHTOTEXT, BRKTOPI, ANALENV | – | – | F |

Pitch data values: −1 = no pitch (`NOT_PITCH`), −2 = no sound (`NOT_SOUND`) (`include/globcon.h`).

## 2. Shared base (every pitch-file page)

```
 Source:  [voice.wav ▾]  or  [Load pitch file (.frq)]       [Re-detect…]
 ┌ Pitch trace ─────────────────────────────────────────────────────────┐
 │ C5 ┤                     ╭──╮                                           │
 │ G4 ┤        ╭──────╮    │  ╰───╮          ░░░ = no pitch (−1)          │
 │ C4 ┤ ──────╯      ╰──╯       ╰─────     ··· = silence (−2)            │
 │    │  ░░░             ···                                               │
 │    0s          1s          2s          3s                               │
 └──────────────────────────────────────────────────────────────────────┘
   grey = input trace     colour = result after Render
   [▶ Source] [▶ Pitch as tone] [▶ Result applied to source]
```

- The trace comes from the existing **Pitch trace** module (PSOW, PTOBRK), in its read-only form. A sound is turned into a pitch file with the same chain the PSOW pages use (`pvoc anal 1 → repitch getpitch 1`); a `.frq` file can also be loaded directly.
- After Render the result is read back with `repitch pchtotext` and drawn over the input. When the output is a transposition file (even modes), the page draws input pitch × transposition so the user still sees a pitch line, and labels it "transposition output, shown applied to the input".
- Listening: "Pitch as tone" resynthesises the pitch line; "Result applied to source" runs `repitch transposef 4` on the source analysis (formants kept). Both are listening aids, not the page's output.
- Output: the CDP file, unchanged, with Download and "Open in TRANSPOSE / TRANSPOSEF / COMBINE …" (person's rule for generator pages).

## 3. Page groups

**A. Contour processes** (APPROX, EXAG, INVERT, QUANTISE, RANDOMISE, SMOOTH, VIBRATO, PCHSHIFT). Mode menu as on other faithful pages, with the output type named ("pitch file" / "transposition file"). Pitch-valued parameters are drawn on the trace itself:
- Mean pitch (EXAG, INVERT, SMOOTH `-p`): a roll v5 lane drawn over the trace. Flat note by default; Option-click a note change to make a slide (Step / Linear / Curved).
- INVERT bot/top: two horizontal limit lines on the trace, dragged up and down. The interval map: a small x/y graph (input interval → output interval, −96 to 96 st), with "No map" (writes 0).
- QUANTISE q-set: the pitch-only Chord view (CHORD page) beside a keyboard; the chosen pitches show as faint grid lines across the trace; `-o` repeats them in every octave.
- Other time-varying values (prange, trange, timeframe, vibfreq, vibrange …): normal Type 1 curves under the trace, sharing its time axis.

```
 ┌ Pitch trace ──────────────────────────────────────────┐
 │ E4 ┤- - - - - - - - - - - - - - - - - - (q-set line)  │
 │ D4 ┤      ╭─────╮               ╭──── result          │
 │ C4 ┤━━━━━━━━━━━━━━━━━━━━━┓━━━━━━━━━━━ mean pitch (roll)│
 │ A3 ┤ ────╯      ╰─────────┗━━━━━╯     input (grey)     │
 └────────────────────────────────────────────────────────┘
 Timeframe ms  ─────╲_______/────────   (Type 1 curve)
```

**B. Region processes** (CUT, FIX, INSERTSIL, INSERTZEROS, INTERP, PITCHTOSIL, NOISETOSIL). Time ranges are dragged as shaded regions on the trace, with the time-pair list kept in a text box (two-way). FIX: drag a box for the time and frequency limits (`-r -x -l -h`), handles for forced start/end Hz, a field for smooth count. INSERTSIL/INSERTZEROS mode 2 shows sample counts beside the times.

**C. GENERATE**: the plainest roll v5 page. Draw notes on the note-named grid; the roll writes the time/MIDI pairs CDP reads (Step = two rows at one time, as v5 already writes for MODIFY). Fields: sample rate, points, overlap.

**D. COMBINE / COMBINEB**: two inputs, each shown as a trace (pitch) or a curve in semitones (transposition), and the result below. Each input may be binary or a breakpoint file; the page enforces CDP's rule "no binary output from breakpoint inputs only" before Render.

**E. Spectrum makers**: TRANSPOSE and TRANSPOSEF modes 1–3: one transposition lane (roll v5 in semitones; ratio and octave modes convert on write), drawn over the trace of the source when a pitch file is available. Mode 4 takes a transposition file (from group A, D or the RTX page). SYNTH: the Spectrum editor untimed (amplitudes 0–1, as planned for PULSER SYNTH). VOWELS: a vowel lane, blocks with a vowel label (ee, i, ai … n) placed in time, writing time/vowel pairs.

**F. Plain pages**: GETPITCH (detection fields + the trace, so the user sees the effect of each setting), PCHTOTEXT, BRKTOPI, ANALENV.

## 4. RTX Retune (child page, built after the faithful pages)

Draw a target melody with roll v5 directly over the detected trace of a sound; Render gives the sound sung on the drawn melody, formants kept. It uses only CDP processes, in this chain:

```
 sound → pvoc anal → repitch getpitch          (detected trace, grey)
 drawn melody → repitch generate               (target trace)
 repitch combine 1  detected + target → transposition file
 repitch transposef 4  analysis + transposition → pvoc synth → sound
```

Options to add on the drawn line: "follow the detected line" (snap each drawn note to the detected pitch's movement, keeping vibrato), and a "keep detected vibrato" amount. These are RTX additions and stay off the faithful pages.

## 5. Build checks (not owner questions)

- `brktopi` is not among `library/cdp-lib/engines/`; check cdp-wasm for it.
- COMBINE mode 1: direction of the transposition (pitch 2 ÷ pitch 1 or the reverse), checked by a run.
- GETPITCH speed in the browser for long sounds; the PSOW pitch-trace job is the model.
- Fault IDs `REPITCH-001 …` in page notes and the register in `docs/CDP-interface-modules.md`.

## 6. Build order (proposed)

1. Pilot (Claude): shared base + GETPITCH, SMOOTH (curve + mean-pitch roll), QUANTISE (chord view), GENERATE (roll), TRANSPOSEF (lane + mode 4). Owner hand test.
2. Remaining faithful pages from a brief (ChatGPT), one PR.
3. RTX Retune, after the owner approves a sketch.
