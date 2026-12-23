# TASK: Build MCHANPAN mode 1 (faithful page) and the shared spatial tools

You are working in the git repository in the current folder (~/Documents/ChatGPT/CDP Frontend RATOX/RaToX-CDP-Frontend). Build the first MULTICHANNEL page: **MCHANPAN mode 1, "Timed path"**, following the merged design in `archive/working-papers/design-notes/spatial-design.md` (section F, "Shared MCHANPAN page" and "Mode 1 · Timed path"). This is a faithful CDP page. No RTX page in this task.

## 1. Git rules

- Start with:
      git checkout main
      git pull
      git checkout -b chatgpt/mchanpan-mode1
- Commit only on that branch, in small steps with plain messages. Never commit to main, never merge, never rebase, never force-push.
- Push with `git push -u origin chatgpt/mchanpan-mode1` and open a pull request. If push fails, stop and tell the owner. Claude reviews before merge.

## 2. Read first

1. `AGENTS.md`, `README.md` (especially "Adding a transformation"), `library/PILOTS.md`.
2. `archive/working-papers/design-notes/spatial-design.md`: sections B ("Shared base"), C, E and F (MCHANPAN, Mode 1). Where this brief differs, this brief wins.
3. `archive/working-papers/briefs/spatial-usage-reference.md`, entry MCHANPAN: the only source for argument names and the `panfile` format.
4. `docs/CDP-interface-modules.md`: Type 1 curve, Output timeline, File or auxiliary table, Result player, Render record, Speaker sets.
5. A model page with a native data file and a graphical editor: `library/defs/tapdelay.js` (Delay tap editor) and its test.

## 3. Owner decisions (fixed, do not change)

1. **Speaker layout:** 8-speaker ring first (CDP ring numbering, speaker 1 at front, clockwise). `outchans` stays editable; the ring redraws for any count CDP accepts. Quad and 16-ring presets of the view are not part of this task.
2. **Monitoring:** per-channel meters, solo one channel, and a stereo fold-down for listening only. Fold-down: each speaker goes left or right by its angle on the ring (equal-power by angle), at a fixed lower monitor level so the sum does not clip. The monitor level is remembered across pages (per-viewer browser storage, wrapped in try/catch). The downloaded WAV is always CDP's native multichannel output, unchanged.
3. **Editing defaults:** speaker snap **off** (CDP allows positions between speakers in rotations). The exact-value timepoint table is **open** by default.
4. **Mixfiles:** not in this task.
5. **RTX:** not in this task (RTX Free path comes later, separately).

## 4. What to build

**Page** `library/Mchanpan.html` + `library/defs/mchanpan.js` + `library/cdp-lib/manual/mchanpan.js`, family MULTICHANNEL (`<meta name="cdp-family">`). The mode chooser shows all ten CDP modes; only mode 1 is enabled, the others are labelled "later" (mode 8: reference only, see proposal section F).

**Engine.** Add the `mchanpan` program as a side module `library/cdp-lib/engines/mchanpan.js`, as README "Adding a transformation" step 1 says, the same way the SUBMIX pilot added `submix.js`. cdp-wasm builds `mchanpan`. If you cannot get the compiled module, stop and tell the owner.

**Mode 1 controls** (native names, from the usage):
- Source: one **mono** sound (`inf`). Reject other channel counts with a clear message.
- `outchans`: Integer, default 8, minimum 3. Find the maximum in the CDP8 source (`dev/standalone/mchanpan.c`, github.com/ratoci/CDP8) or by a test render, and record it.
- `-ffocus`: Fixed number, optional (omitted = CDP default). Find its range and default in the source and record them.
- `panfile`: timepoints of `time pan-position pantype`, one per line. pantype 0 = Direct (whole speaker numbers only), 1 = Clockwise, −1 = Anticlockwise (fractional positions allowed; 0–1 lies between the last speaker and speaker 1).

**Shared tools** (new, in `cdp-lib`, reusable by later MULTICHANNEL pages):
- **Speaker layout view**: ring of `outchans` numbered speakers, front marked. Shows the path between timepoints by its pantype (straight line for Direct, arc for rotations, including the wrap between N and 1) and the selected timepoint. Dragging the selected point on the ring changes its position only; time is edited in the timeline or the table.
- **Spatial timepoint editor**: one selection shared by the timeline (output seconds), the ring and the exact-value table (time, position, pantype). Insert at cursor, delete, numeric entry, one undo step per drag, import and export of the native `panfile` text. When `outchans` is reduced, keep out-of-range timepoints visible and flagged as invalid; do not delete them.
- **Multichannel monitor** in the Result player: meters, solo, fold-down as in section 3.
- Add the three modules to the "Named modules" table in `docs/CDP-interface-modules.md` and to the Interface module map (`docs/Interface-module-map.md` and `.html`).

**Data-file panel:** show the exact `panfile` text before Render and accept a pasted file (project rule for pages with complex data files).

**Command** (example for an 8-speaker clockwise path):

      mchanpan mchanpan 1 in.wav out.wav panfile.txt 8

with `-f0.9` appended when focus is set to 0.9.

## 5. Checks before the PR

Do these and write the results in `library/PILOTS.md` (new MULTICHANNEL section):
1. The time, ordering and first-timepoint rules of `panfile`, from the source. The page must enforce what CDP requires.
2. The same endpoints rendered as Direct, Clockwise and Anticlockwise: which channels become active, in what order. Include a wrap position (e.g. 0.5).
3. Focus omitted, 1 and 0.9: relative levels at a whole speaker position.
4. The exported `panfile` equals the table values; import, one drag, undo gives the imported file again.
5. Monitor changes never change the downloaded WAV (compare bytes).

Any CDP engine fault gets an ID (`MCHANPAN-001` …), a note in `defs/mchanpan.js` and `docs/CDP-interface-modules.md`, and a flag in the page. Do not change the editor to hide it.

## 6. Tests

Add `library/tests/render/mchanpan.js`: render with a short mono fixture, check 8 output channels and that a clockwise path moves energy across channels in the expected order. Shared code changes (`cdp-lib.js`), so run the full suite: `node library/tests/run.js`. Report the result in the PR.

## 7. Language and naming

Say "timepoint", not "line". Plain labels with CDP's names beside them. No marketing tone.

## 8. Pull request

Title: `MULTICHANNEL: MCHANPAN mode 1 + shared speaker view, timepoint editor, monitor`. Body: what was built, the checks in section 5 with results, any fault IDs, test results, and what the owner should try by hand (load a mono sound, draw a clockwise path over 8 speakers, solo channels, listen to the fold-down).
