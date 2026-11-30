# Test sounds

Sounds for testing pages by hand. Open them from a page's file picker.

| File | Format | Length | Notes |
|---|---|---|---|
| bellae48.wav | mono, 48 kHz, 16-bit | 4.9 s | Bell. Added by RaToX, 2026-11-29. |
| vox01.wav | mono, 44.1 kHz, 24-bit | 1.3 s | Spoken Estonian, short. Voice for the PSOW pages. Added by RaToX, 2026-11-30. |

The automated tests do not read this folder. Their own sounds are in `library/tests/wav/`.

## Possible later step: load a test sound by default

Not built yet. One way to do it, so pages stay unchanged in normal use:

- Open a page with a URL flag, e.g. `http://localhost:8000/library/Loop.html?test=bellae48`.
- On load, the shared page code would check for `?test=`, fetch `test-sounds/<name>.wav`
  from the local server, and pass it to the same function the file picker uses.
- Without the flag, nothing changes.

This would touch shared code (`cdp-lib/cdp-lib.js`), so it needs its own PR and a full test run.
