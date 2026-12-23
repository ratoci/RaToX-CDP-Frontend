# Test sounds

Sounds for testing pages by hand. Open them from a page's file picker.

| File | Format | Length | Notes |
|---|---|---|---|
| bellae48.wav | mono, 48 kHz, 16-bit | 4.9 s | Bell. Added by RaToX, 2026-11-29. |
| vox01.wav | mono, 44.1 kHz, 24-bit | 1.3 s | Spoken Estonian, short. Voice for the PSOW pages. Added by RaToX, 2026-11-30. |
| vox48.wav | mono, 48 kHz, 24-bit | 1.3 s | Voice at the same sample rate as bellae48.wav, for pages that take two sounds. Added by RaToX, 2026-12-23. |
| vox01-grain-a.wav, vox01-grain-b.wav | mono, 44.1 kHz, 32-bit float | 195 and 199 samples | One grain each, written by `psow grab` (dur 0) from vox01.wav at 0.4 s and 1.0 s. Inputs for PSOW INTERP. |
| vox01-low.wav | mono, 44.1 kHz, 32-bit float | 1.624 s | vox01.wav played at 0.8 × speed (linear interpolation): the same voice a major third lower and longer. Second input for PSOW IMPOSE, INTERLEAVE and REPLACE. |

The automated tests do not read this folder. Their own sounds are in `library/tests/wav/`.

## Possible later step: load a test sound by default

Not built yet. One way to do it, so pages stay unchanged in normal use:

- Open a page with a URL flag, e.g. `http://localhost:8000/library/Loop.html?test=bellae48`.
- On load, the shared page code would check for `?test=`, fetch `test-sounds/<name>.wav`
  from the local server, and pass it to the same function the file picker uses.
- Without the flag, nothing changes.

This would touch shared code (`cdp-lib/cdp-lib.js`), so it needs its own PR and a full test run.
