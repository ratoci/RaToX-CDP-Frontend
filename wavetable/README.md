# Wavetable cycle extractor (CYCLES)

A separate tool, not a CDP process. It uses the CDP Frontend stylesheet (`library/cdp-lib/cdp-lib.css`) and its own DSP; it loads no CDP engine.

Open: `python3 library/tools/serve.py`, then http://localhost:8000/wavetable/

What it does
1. Loads a sound (anything the browser can decode) and shows the whole file plus a zoomable detail view.
2. Tracks pitch: YIN difference function per 5 ms frame, up to six candidate periods per frame, Viterbi path with an octave-jump penalty and a pitched/unpitched state (a simple form of pYIN).
3. At a chosen moment, refines the period locally and extracts one period. Start point: fundamental in rising-sine phase (cycles aligned in phase across the file) or the nearest rising zero crossing. Optional averaging over 2-8 periods, seam drift correction, DC removal, normalisation.
4. Resamples the period (fractional length) to 256-4096 points with a windowed-sinc interpolator.
5. Collects cycles in a bag (order, labels, tick for the wavetable).
6. Exports ticked frames as single-cycle WAVs (ZIP) or as one wavetable WAV (frames concatenated). 16/24-bit or 32-bit float. Optional `clm ` chunk with the frame length, read by Serum and compatible synths.

Files: `index.html` (page), `app.js` (interface), `dsp.js` (signal processing, also loads in Node).

Tests (from the repository root)
- `node wavetable/tests/dsp-test.js`: pitch accuracy on a synthetic glide with a strong 2nd harmonic, refined f0 on a non-integer period, phase alignment between cycles, loop seam, WAV and ZIP output.
- `node wavetable/tests/page-test.js`: loads vox01.wav in Chromium, adds cycles, exports the wavetable and the ZIP. Screenshot in `wavetable/tests/out/`.

Not yet: interpolation between frames (planned: harmonic-magnitude interpolation), saving the bag, stereo frames.
