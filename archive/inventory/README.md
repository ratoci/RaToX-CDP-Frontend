# Phase 1 inventory tools (26 November 2026)

Read-only analysis of the 36 editor pages in the project folder. Nothing here changes a page.

- `funcs.py` lists every top-level function in each page's main script with a hash of its body (`funcs.json`). Identical hashes mean identical code.
- `inv.py` classifies each page by shell family, curve-editor variant, engine side module and detected modules (`inv.json`). Run `funcs.py` first. Both expect the pages with base64 blobs stripped in `strip/`.
- `probe.js` opens each page in headless Chromium (served through `page.route`, because the blob worker does not start from file://), loads a 2 s test WAV, steps through every mode and records the visible controls and their labels (`probe2.json`). This is the starting point for the equivalence tests in phase 4.

Usage: `node probe.js Motor Loop ...` with `OUT=result.json`.
