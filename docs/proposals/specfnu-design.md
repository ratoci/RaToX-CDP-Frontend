# SPECFNU+ : design note (special page next to the plain Specfnu page)

Status: draft for the owner's approval. Nothing is built yet.

## What SPECFNU is

One CDP program, `specfnu specfnu 1-23`, source `dev/science/specfnu.c`. Every mode starts from the same
analysis of the input `.ana`: the spectral envelope per window, four formant peaks (F1–F4) with the troughs
between them, and, in modes 10–19, the pitch. The modes then change the formants (1–9), change the pitch or
partials while keeping the formants (10–19), or print/show the analysis (7, 20, 21, 22). Mode 23 replaces each
formant by one sine.

The plain page (ChatGPT, branch `chatgpt/spectral-specfnu`) exposes all 23 modes as fields and text files.
It stays as it is. SPECFNU+ is a second page, `SpecfnuPlus.html`, listed beside it in the SPECFNU family.
Same processId, so presets move between the two. It renders with the unchanged CDP engine.

## A finding that changes the plan: modes 7, 21, 22 work

The plain page marks modes 7, 21 and 22 as broken (SPECFNU-001: "null function or function signature
mismatch"). The cause is a double `fclose` in CDP8, not in cdp-wasm:

- `complete_output()` (`dev/cdp2k/writedata.c`, case `TO_TEXTFILE`) closes `dz->fp` after the text is written;
- `main()` in `specfnu.c` then calls `superfree(dz)` (added in CDP8 commit 2e9185a, June 2026,
  "RWD 2026 TODO"), and `superfree()` (`dev/cdp2k/dzsetup.c`) closes `dz->fp` a second time.

In WebAssembly the second close calls through a freed FILE and traps. By then CDP has printed
`INFO: Writing output.` and the text file is complete. Checked with `vox01.wav` and `bellae48.wav`
(mode 21: one line per window, 9 columns; mode 22: syllable times).

Proposed fault layer (both pages): for modes 7, 21, 22 only, when the run traps *after* `INFO: Writing output.`
(22: after the loudness pass), read the finished text file and show it, with the note "CDP closed the file twice
after writing it (SPECFNU-001); the data is CDP's complete output". Any other trap stays an error.
This is the same kind of CDP-side workaround as CDP_MEMORY_BBSIZE. Mode 20 (pseudo-sound file, SPECFNU-003)
is a different fault and is not covered.

## The shared view: formant map

```
 Hz ┌──────────────────────────────────────────────────────────┐
5k  │  spectrogram of the source (grey)                        │
    │ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  hicut (drag)   │
4k  │ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~  F4             │
3k  │ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~  F3             │
2k  │ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~  F2             │
1k  │ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~  F1             │
    │ ........................................  troughs (thin) │
    │ ________________________________________  pitch (f0)     │
  0 └──────────────────────────────────────────────────────────┘
      0 s                                               end
   [ Source ] [ Result ] [ Both ]     -s short window [ ]     Hz scale: lin / log
```

- **Formant tracks come from CDP.** On load the page runs mode 21 once (and again when `-s` changes) and
  draws F1–F4 as coloured lines and the troughs as thin lines. No JS formant guess.
- **Pitch trace** from the existing Pitch trace chain (`repitch getpitch`), on the same Hz axis, for
  modes 10–19 and 23.
- **Result overlay.** After a render, the page runs mode 21 and getpitch on the result too, so "Both" shows
  CDP's own analysis of before and after. A cursor shows the spectrum slice at one time with the envelope.
- **Input**: `.ana` / `.pvx` as on all spectral pages, plus a WAV start (pvoc anal on the page, window size
  shown; SPECFNU-002: 128 and 256 points fail, so the size menu starts at 512).
- **Listen / Download WAV** of the result (existing analysis result module), and the CDP command line.

## What each mode does on the map

| Modes | Interaction on the map | Reused module |
|---|---|---|
| 1 narrow, 3 invert, 4 rotate, 5 negative | value or curve below; tracks shown for reference. 1: click F1–F4 to set `-o` | Type 1 curve |
| 2 squeeze | click a peak (or, with `-t`, the trough above it) to set `centre` | — |
| 6 suppress | click F1–F4 to switch each off; switched-off tracks greyed; writes `formantlist` | — |
| 8 move by | drag a formant track up/down: writes that formant's `movN` curve (Hz offset); dashed target line follows | Type 1 curve ×4 |
| 9 move to | draw the target path of each formant directly on the map (absolute Hz); `-n` narrow bands | Type 1 curve ×4 |
| 10, 19 arpeggiate, randomise partials | value/curve; arprate as a moving band marker | Type 1 curve |
| 11–14 octave, transpose, freq shift, respace | value/curve; pitch line of the result predicted (11, 12 exact ratios; 13, 14 drawn as partial lines) while formant tracks stay; `locut`/`hicut` dragged as horizontal lines | Pitch view, Transposition curve |
| 15–18 invert, exaggerate, quantise, randomise | as the REPITCH pages, drawn under the formants; `lopch`/`hipch` dragged on the pitch trace | invertIntervalMap, exagModes, randomiseSlew, Pitch field |
| 7 filter from formants | Pitch field + block times as vertical lines; result = Varibank data drawn as horizontal pitch lines; "Open in VARIBANK" | Pitch field, Text result |
| 21 peaks/troughs | the map itself; table + download | Text result |
| 22 syllable troughs | times as markers on the loudness curve; CDP says they "need post-correction by hand", so markers can be dragged, added, deleted, then downloaded | Text result |
| 23 sine speech | four formant tracks become four sine lines; amp1–4 and dep1–4 set per track (flag order per SPECFNU-005) | Pitch field |
| 20 see envelopes | not on SPECFNU+ (SPECFNU-003; the map already shows the envelopes' peaks) | — |

**Pitch field** (new small module, shared): one editor for CDP's grid markers. `#HS`/`#HF` use Chord input
(with an "all octaves" switch for `#HF`); `#SCALE`/`#ELACS` are two or three numbers with the resulting pitches
drawn on a keyboard and as faint lines over the pitch trace; `#THF` is a time + pitches table. Writes the text
file and shows it in the Data files panel. Mode 7 accepts `#HS #HF #SCALE #ELACS`; 17, 18, 23 also `#THF`.

## Order

1. Formant map + fault layer + pilot modes **6, 9, 12, 17** (one PR). Owner hand-tests.
2. The other modes of SPECFNU+ in one or two PRs, without a new design round, unless the pilot shows a problem.

## Questions for the owner

1. Name: `SpecfnuPlus.html`, index label "Specfnu+", same family, not red (it is CDP, not RTX). OK?
2. Fault layer for 7, 21, 22 (read CDP's finished text after the double close): add it to the plain page too?
3. WAV start with pvoc anal on the page (as RTX Morph Workspace), besides .ana/.pvx: yes?
4. Pilot of 4 modes first, or all modes in one go?
