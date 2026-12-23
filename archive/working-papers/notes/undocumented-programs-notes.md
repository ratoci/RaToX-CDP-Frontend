# Undocumented CDP programs · build and test notes · 22 December 2026

The CDP8 source holds 16 programs that neither CDP manual describes. They have 19 pages. ChatGPT drafted the definitions and scenarios on the Mac, where the test browser could not start; Claude tested, reviewed and corrected them against the CDP8 source and direct runs of cdp-wasm 0.7.0. The brief is `archive/working-papers/briefs/UNDOCUMENTED-programs-brief.md`. Fault details are in `CDP-interface-modules.md`, "MISC · Programs outside the CDP manuals".

| Page | Source in CDP8 `dev/` | What it does |
|---|---|---|
| Iterfof | `new/iterfof.c` | repeats a short packet as a pitched tone along a pitch line |
| Strands | `science/strands.c` | twisting pitch threads, as data files or as sound |
| Refocus | `science/refocus.c` | one envelope per band, bringing each band forward in turn |
| Unknot | `science/unknot.c` | combines event patterns and evens out their timing step by step |
| HfpermHfchords, HfpermHfchords2 | `hfperm/` | all chords of a harmonic field, as sound or text |
| Frfractal | `standnew/frfractal.c` | cuts, copies and reverses a sound in fractal layers |
| SpectrumFixed, SpectrumFormat, SpectrumLines | `new/spectrum.c` | analysis files made from frequency/amplitude text |
| Spacedesign | `standalone/spacedesign.c` | pan, gain and filter curves for stereo movement |
| Specanal | `science/specanal.c` | ten analyses of a sound, as text or analysis file |
| Specav, Specvu | `science/specav.c`, `new/specvu.c` | average spectrum; one analysis window or the extremes, as text |
| Cubicspline, Notchinvert, Peakiso | `science/` | transform a frequency/amplitude text file |
| Abfdcode | `externals/mctools/abfdcode2.cpp` | older B-format decoder (M-C TOOLKIT) |
| Copysfx | `externals/mctools/copysf.c` | copies a sound with another sample type or WAV header (M-C TOOLKIT) |

## Left out

- HFPERM DELPERM and DELPERM2: the program stops with "currently malfunctioning" (HFPERM-001).
- SPECTRUM VARYING: the function is empty and writes nothing (SPECTRUM-002).

## Corrected after the draft

- Text results need an explicit `outPattern`; without it the render ended with "CDP wrote no output file".
- Abfdcode and Copysfx need the standalone engine format.
- Specvu opened on a window that stopped the engine (SPECVU-002). Unknot opened on patterns CDP calls "already unknotted".
- SpectrumFixed types 1–5 stopped the engine without width data (SPECTRUM-006).
- Strands refused turbulence that fades out just before laminar flow; CDP accepts it.
- Plots had pale text on a pale background and fixed axes.
- New engine findings: ITERFOF-004, SPECANAL-002, SPECANAL-003, SPECVU-002, SPECTRUM-006.

## Later

- Specav mode 2 takes a WAV only for its first source; the other sources must be .ana or .pvx until Labelled sources can analyse WAVs.
- Links worth adding with the page package: SpectrumFormat → SpectrumFixed; Strands and Refocus files → envelope and mixing pages; SpectrumLines mode 2 → Varibank; Abfpan → Abfdcode; an Iterfof cycle picker from the Source cycle picker module.
