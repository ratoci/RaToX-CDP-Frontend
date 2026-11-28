# DISTORT family · work in progress (paused 2026-11-28)

Branch `claude/project-thread-g9guox`. No PR yet.

## Done
- `defs/distort-kernel.js`: engine choice (DISTORT_CMD, swappable kernel) and shared parts (mono check, -s skipcycles, wavecycle counts on the source clock).
- Engine scripts from cdp-wasm 0.7.0: distort, clip, quirk, distcut, distmark, distmore, distortt, distrep, distshift, scramble, splinter.
- `tools/manual-distort.py` (manual entries from cdistort.htm) and manual files for the 23 DISTORT sub-processes.
- Thin pages, definitions and render scenarios for the 23 sub-processes (Distort*.html). Ranges from tklib1.c, breakpoint support from parstruct.c.
- Tested: DistortAverage passes `node library/tests/render.js DistortAverage`. The other 22 are written but not yet run.

## Next
1. Run `node library/tests/render.js <Page>` for the other 22 pages; fix failures (CYCLECNT uses a custom worker job that keeps CDP's printed text; check render.js handles its text result).
2. Record faults found as DISTORT-NNN (DISTORT-001 to 012 used so far), add them to docs/CDP-interface-modules.md, update README/PILOTS/maps, run doc-lint, open PR 1.
3. PR 2: CLIP, QUIRK, DISTCUT, DISTMARK, DISTMORE ×4, DISTORTT, DISTREP, DISTSHIFT, SCRAMBLE (file name WavesetScramble.html, since Scramble.html is EXTEND SCRAMBLE), SPLINTER, DISTWARP (not in cdp-wasm; compile from CDP8 source as in tools/build-engines.md).
