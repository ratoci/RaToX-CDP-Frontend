# Remaining SPECTRAL families: do they need their own interface?

Evaluation note, 10 December 2026, for the owner's decision. Nothing here is built. ChatGPT is building the plain ONEFORM, PITCH, COMBINE and basic MORPH pages from `archive/working-papers/briefs/SPECTRAL-next-families-brief.md`; this note says what should come after those plain pages.

Sources: modes and usage text from CDP8 (`dev/science/specfnu.c`, `dev/morph/ap_morph.c`, `dev/new/newmorph.c`, `dev/standalone/specnu.c`, `dev/standnew/unitary_matrix.c`), the process list in `groucho/CDP-complete-process-list.md`, and the Named modules table in `docs/CDP-interface-modules.md`.

## Summary

| Family | Processes (modes) | Verdict |
|---|---|---|
| ONEFORM | GET, PUT (2), COMBINE | Plain pages enough |
| PITCH | 9 processes, about 20 modes | Reuse existing modules; one small addition (harmonic comb) |
| COMBINE | 11 processes | Plain pages + two-analysis input; shared time cursor later |
| MORPH | BRIDGE (6), GLIDE, MORPH (2), NEWMORPH (7), NEWMORPH2 (3) | Needs its own design: the two-spectra view |
| SPECFNU | 1 program, 23 modes | Needs its own design: one formant view shared by most modes |
| SPECNU | 10 processes | Plain pages + reuse; no own design |

Two ideas from earlier discussions are not recommended as stated: the **Spectrum editor for PITCH** (no PITCH process reads partial levels; the Spectrum editor writes levels per partial) and a **separate pitch-trace view for SPECNU** (only SLICE mode 4 reads pitch data). Details below.

## ONEFORM: plain pages enough

GET takes one time and writes a single formant envelope; PUT imposes it (modes 1–2); COMBINE builds a spectrum from a pitch file and that envelope. The existing modules cover it: **Binary formant file** and **Formant display** (FORMANTS), **Pitch file source** (REPITCH), **Analysis file result**. One small improvement for GET: bind its time to a **Type 2 curve · source point**, so a click on the source spectrogram sets the time at which the envelope is taken. No new module.

## PITCH: reuse, one small addition

| Process | Data it needs | Existing module |
|---|---|---|
| CHORD, CHORDF | list of transpositions (semitones) | **Chord input** / **Chord view**, in semitones relative to the source |
| TUNE (2 modes) | list of pitches (Hz or MIDI) | **Chord input** |
| TUNEVARY | timed pitch sets (`time p1 p2 …`) | the grid of **Time-varying filter-bank table**, without levels |
| ALTHARMS, OCTMOVE | pitch file of the source | **Pitch file source** + **Pitch view** |
| TRANSP (6 modes) | frequency band + transposition | **Spectral band placement** for the band, **Transposition curve** |
| PICK (5 modes) | fundamental + series type | see below |
| SPECTUNE | tuning template | **File or auxiliary table** |

The one addition: a read-only **harmonic comb** drawn on the spectrum plot of Spectral band placement: lines at the frequencies a process keeps or moves (PICK: harmonics, octaves, odd harmonics, linear or displaced series; TUNE: harmonics of each target pitch; ALTHARMS: the harmonics it deletes). It is computed from the page's controls, like **Filter bank preview**, and lets the user see whether the chosen fundamental lines up with the source's partials. SPECNU REMOVE can use it too.

The Spectrum editor does not fit PITCH: it edits partial levels, and no PITCH process takes levels. It still fits SPECTRA and PULSER SYNTH as planned.

## COMBINE: plain pages, plus two inputs

All processes but MAKE and MAKE2 take two analysis files (MAX takes several). SPEC already added `analysis: true` to **Labelled sources**; ChatGPT should reuse it, with Swap. MAKE and MAKE2 use **Pitch file source** + **Binary formant file** (MAKE2 also an envelope file: **Envelope asset input**). MEAN's 8 modes include a channel range (lofrq–hifrq): use **Spectral band placement**. CROSS, DIFF, SUM, SPECSPHINX, SPECTWIN, SPECROSS PARTIALS have few fixed parameters: plain controls are enough.

**Shared time cursor** (ChatGPT's idea): one cursor in output time that moves the playhead and highlights the same moment on each input and on the result, taking an input offset into account where the process has one. Recommended, but as part of the MORPH design below, where the offset (stagger) matters. COMBINE pages can take it afterwards; PITCHINFO SEE/HEAR and FORMANTS VOCODE/SPECENV too. It touches shared code (`cdp-lib.js`), so it is a separate, additive PR with the full test run.

## MORPH: needs its own design (two-spectra view)

The plain page shows six numbers (as, ae, fs, fe, expa, expf) and a stagger. What the user cannot see is *when* each sound is heard and how far the morph has gone at each moment. Sketch:

```
 file 1  |███████████████████████████████|            spectrogram strip
 file 2        |◀ stagger ▶|████████████████████████|  drag the strip to set stagger
 amp     0 ────────╱‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾ 1                as → ae, curve bent by expa
 frq     0 ──────────────╱‾‾‾‾‾‾‾‾‾ 1                fs → fe, curve bent by expf
 cursor            ▲  spectrum slice: file 1 | file 2 | estimated mix
```

- **What the user does.** Load two sounds (or two .ana files). Drag file 2's strip to set the stagger. Drag the start and end handles on the amp and frq lanes; drag the middle of a lane up or down to change its exponent (mode 1) or see the fixed cosine shape (mode 2). Move the cursor to compare the two spectra at that moment; the third slice is an estimate (marked as such) of the interpolated amplitudes. Render; the result strip appears under the inputs on the same time axis.
- **Builds on.** Labelled sources (analysis), Source player spectrogram, Type 1 curve handles, Derived readout, Analysis file result, and the shared time cursor above.
- **Same view, other processes.** BRIDGE: the same two strips, with start/end window markers and the four fractions (sf2, sa2, ef2, ea2) as the end values of the two lanes. NEWMORPH 1–6: the same lanes (startmorph, endmorph, exponent, stagger) plus, at the cursor, the N peaks of each file as dots, with lines from the peaks of file 1 to the peaks of file 2 they move to. NEWMORPH 7: **Result file set** for the outcnt files. NEWMORPH2: mode 1 writes the peaks file (Text result); modes 2–3 read it as an editable list of target frequencies drawn on the spectrum slice. GLIDE (two single windows) stays plain: two spectrum slices and a duration.
- **Prototype (owner's request, 10 December; removed 2026-12-14, replaced by `library/RTXMorphWorkspace.html`).** `library/RTXMorph.html` builds this view for MORPH MORPH as an RTX page beside the faithful page, with the same process id. Beyond the sketch it adds a start from two WAVs (pvoc anal 1 on both, with float copies when their sample types differ, since CDP refuses mixed types), a frame-exact prediction of the result (a port of `specmorph`, checked against CDP's renders), shape buttons (Together, Amplitude first, Frequency first, Late and short), listening through pvoc synth from the cursor, and a downloadable script of the whole chain of CDP commands. Two CDP observations from it: RTXMORPH-001 (the output length is off by a few frames at the end) and RTXMORPH-002 (the rest of sound 1 after the morph is dropped).
- **Order.** After the owner has tried the prototype beside ChatGPT's basic MORPH page: BRIDGE and NEWMORPH on the same view. The peak lines of NEWMORPH must come from CDP's own peak search (NEWMORPH2 mode 1 can provide it), not from a JS guess.

## SPECFNU: needs its own design (one formant view)

SPECFNU is one program whose 23 modes all start from the same analysis: the spectral envelope, four formant peaks (F1–F4) and, in modes 10–19, the pitch. A shared view makes all of them readable:

- **Formant view.** The source spectrogram with the F1–F4 tracks drawn over it as lines, and the pitch trace (f0) on the same Hz axis. The tracks come from CDP itself: mode 21 prints the peak and trough frequencies per window, so the page runs it once per source and setting of -s (short window), as the Grain map runs `grain find`. The pitch trace comes from the existing **Pitch trace** chain (pvoc anal, repitch getpitch).
- **Common panel.** gain, -s, -x/-k, -r, and for modes 11–18 arprate, locut/hicut (drawn as horizontal lines on the view), lopch/hipch (drawn on the pitch trace), -d/-c, -f. One panel, shown per mode with only the flags that mode accepts.

Modes by group:

| Modes | What the user does on the view | Builds on |
|---|---|---|
| 1–5 narrow, squeeze, invert, rotate, negative | set the amount; the formant view shows which peaks are affected (2: click a formant or the trough above it as centre) | Type 1 curve |
| 6 suppress | click F1–F4 to switch each off | Boolean per formant |
| 8 move by, 9 move to | drag a formant track up or down; that writes the mov/frq curve of that formant (four lanes, timevariable) | Type 1 curve per formant |
| 10–14 arpeggiate, octave, transpose, frequency shift, respace | set the value or curve; the pitch view shows the shifted trace (11, 12 exact; 13, 14 shown as partial lines) | **Pitch view**, **Transposition curve** |
| 15–18 invert, exaggerate/smooth, quantise, randomise | as REPITCH INVERT, EXAG, QUANTISE, RANDOMISE, under the formants | REPITCH page designs |
| 7, 17, 18 | pitch field datafile (#HS, #HF, #THF, #SCALE, #ELACS) | new shared **Pitch field** module (below) |
| 7 | output is VARIBANK filter data | Text result + "Open in VARIBANK" |
| 19, 23 | random partial shift; sine speech (one sine per formant) | plain + formant view |
| 20, 21, 22 | outputs to view or text, not sound | display / Text result |

**Pitch field** (new, small): one editor for CDP's grid markers. #HS and #HF use **Chord input** (with an "all octaves" switch); #SCALE and #ELACS are two or three numbers with the resulting pitches drawn on a keyboard; #THF uses the time-varying table grid. It writes the text file and shows it in the Data files panel. Mode 7 accepts only #HS, #HF, #SCALE, #ELACS; modes 17–18 also #THF.

**Order.** A design pilot of four modes that test the view: 6 (suppress), 9 (move to), 12 (transpose under formants), 17 (quantise, with Pitch field). Then the rest by group. The owner approves the pilot before the other 19 modes are built.

## SPECNU: plain pages and reuse

| Process | Interface |
|---|---|
| CLEAN, SUBTRACT | two analysis inputs (Labelled sources, analysis) |
| RAND | plain |
| REMOVE (2) | midimin/midimax/rangetop; the harmonic comb from PITCH shows what is removed |
| SQUEEZE | centre frequency dragged on the spectrum (Spectral band placement, one line) |
| SLICE (5) | several output files: **Result file set**; modes 1–3 show the slice bands read-only over the spectrum; mode 4 reads pitch data: **Second pitch input** |
| MATRIX (4) | mode 2 reads a matrix file: File or auxiliary table; other modes plain |
| SPECGRIDS, SPECULATE | many output files: Result file set |
| FRACTAL SPECTRUM | same pattern editor as FRACTAL WAVE (**Second timeline**) |

No own design is needed. SPECNU can go to ChatGPT with a brief like the one for the other spectral families.

## Questions for the owner

1. MORPH: the prototype exists (RTX MORPH). After the hand test, extend the view to BRIDGE and NEWMORPH? Recommended: yes.
2. SPECFNU: formant view + four-mode pilot (6, 9, 12, 17) before the other modes? Recommended: yes.
3. Shared time cursor: as part of the MORPH pilot, then extended to COMBINE, FORMANTS, PITCHINFO? Recommended: yes.
4. PITCH harmonic comb and the Pitch field module: small additions, built when the pages that need them are built. Recommended: yes.
