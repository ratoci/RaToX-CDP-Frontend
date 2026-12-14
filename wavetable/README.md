# Wavetable cycle extractor (CYCLES)

A separate tool, not a CDP process. It uses the CDP Frontend stylesheet (`library/cdp-lib/cdp-lib.css`) and its own DSP; it loads no CDP engine.

Open: `python3 library/tools/serve.py`, then the master index (family WAVETABLE, under "Outside the CDP manuals"), or http://localhost:8000/library/RTXCycles.html and RTXCyclesPlus.html.

Two pages, one shared code base (`app.js`, `dsp.js`):
- `library/RTXCycles.html` (RTX Cycles): automatic. YIN pitch trace and the automatic period cut only, as in the first version, plus source playback.
- `library/RTXCyclesPlus.html` (RTX Cycles+): adds the detector choice, the manual zero-crossing cut and the spectral snapshot.
A control that a page does not have reads as its default in `app.js` (YIN, period cut), so RTX Cycles runs the original logic.

What it does
1. Loads a sound (anything the browser can decode) and shows the whole file plus a zoomable detail view.
2. Tracks pitch with a choice of detector:
   - YIN (periodicity), the default: YIN difference function per 5 ms frame, up to six candidate periods per frame, Viterbi path with an octave-jump penalty and a pitched/unpitched state (a simple form of pYIN). Needs partials at whole-number multiples of f0.
   - Lowest strong partial (spectral): lowest tonal STFT peak within a level range (default 20 dB) of the frame's strongest peak, 5-frame median. For partials that are not whole-number multiples, where YIN finds a false long period.
   - Manual frequency (Hz).
3. At a chosen moment, refines the period locally and extracts one period. Start point: fundamental in rising-sine phase (cycles aligned in phase across the file) or the nearest rising zero crossing. Optional averaging over 2-8 periods, seam drift correction, DC removal, normalisation.
   Manual cut: buttons move the cycle start or end to the previous or next rising zero crossing; the region is resampled to the frame length.
   Spectral snapshot (harmonic rounding): Blackman-Harris spectrum around the moment, each peak moved to the nearest harmonic of f0, frame built additively (phases all sine or from the source). The loop always closes.
4. Resamples the period (fractional length) to 16-4096 points (powers of 2) with a windowed-sinc interpolator.
5. Collects cycles in a bag (order, labels, tick for the wavetable).
6. Plays the shift-drag selection, the visible range or the whole source.
7. Exports ticked frames as single-cycle WAVs (ZIP) or as one wavetable WAV (frames concatenated). 16/24-bit or 32-bit float. Optional `clm ` chunk with the frame length, read by Serum and compatible synths.

Files: pages in `library/` (thin pages, family WAVETABLE); here `app.js` (interface), `dsp.js` (signal processing, also loads in Node).

Tests (from the repository root)
- `node wavetable/tests/dsp-test.js`: pitch accuracy on a synthetic glide with a strong 2nd harmonic, refined f0 on a non-integer period, phase alignment between cycles, loop seam, WAV and ZIP output; on bellae48.wav: spectral detector at 375 Hz, snapshot harmonics 1,3,5,8, manual frequency, zero-crossing cut.
- `node wavetable/tests/page-test.js`: RTXCycles.html with vox01.wav in Chromium, adds cycles, exports the wavetable and the ZIP; then RTXCyclesPlus.html with bellae48.wav: the spectral detector, manual zero-crossing cut, spectral snapshot, selection playback. Screenshot in `wavetable/tests/out/`.

Not yet: interpolation between frames (planned: harmonic-magnitude interpolation), saving the bag, stereo frames.
