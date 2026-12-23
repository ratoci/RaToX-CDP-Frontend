# TASK: Build CRYSTAL ROTATE (faithful page, all 10 modes)

You are working in the git repository in the current folder (~/Documents/ChatGPT/CDP Frontend RATOX/RaToX-CDP-Frontend). Build the MULTICHANNEL page **CRYSTAL ROTATE** following the approved design `archive/working-papers/design-notes/crystal-design.md`. Where this brief and the design differ, this brief wins.

## 1. Git rules

- Start with:
      git checkout main
      git pull
      git checkout -b chatgpt/crystal
- Commit only on that branch, in small steps with plain messages. Never commit to main, never merge, never rebase, never force-push.
- Push with `git push -u origin chatgpt/crystal` and open a pull request. If push fails, stop and tell the owner. Claude reviews before merge.

## 2. Read first

1. `AGENTS.md`, `README.md` ("Adding a transformation"), `library/PILOTS.md` (MULTICHANNEL section).
2. `archive/working-papers/design-notes/crystal-design.md` (the design, owner decisions are fixed).
3. `archive/working-papers/briefs/spatial-usage-reference.md`, entry CRYSTAL: argument names and the `vdat` format.
4. CDP source `dev/science/crystal.c` and `dev/include/science.h` (ratoci/CDP8): ranges, `vdat` reader, event formulas.
5. Model code: `library/defs/mchanpan.js` (speaker layout view, monitor, native data file with editor), `CDP.modules.sourceRegions` and `library/defs/sfeditzcut.js` (region selection, zcut), `library/defs/combine-spectral-common.js` (several inputs), `zipFiles` in `cdp-lib.js` (Download all).

## 3. Facts from the source (do not re-derive differently)

- Command: `crystal rotate mode fi [fi2 …] fo vdat rota rotb twidth tstep dur plo phi [-ppass] [-sstop] [-afatt] [-Pfpresc] [-Ffslope] [-Sslope]`.
- Breakpoint-capable: `rota rotb twidth tstep plo phi`. Fixed: `dur` and all options. Ranges: rota/rotb -10..10 rev/s (default 0.1); twidth 0.01..3600 (1); tstep 0.01..3600 (1); dur 0.1..7200 (20); plo/phi 0..127 (36/72); pass 16..4000 (400); stop 50..8000 (800), stop − pass ≥ 50; fatt -96..0 (-60); fpresc 0..1 (0.9); fslope, sslope 0.1..10 (0.7).
- `vdat`: lines of 3 numbers = vertices (X Y Z, each −1..1, X²+Y²+Z² < 1), all vertex lines first; then time–value pairs of the event envelope (times from 0 increasing, values 0..1, first and last value 0; last time = event length). With more than one input file, file count must equal vertex count (vertex n uses file n).
- Group k starts at `k·tstep`, rotation angle after k steps: `k·tstep·rota·2π` in XY, then `k·tstep·rotb·2π` in XZ (see `rotate_vertex`). Event onset `kstart + twidth/2·(1+X)`; pitch `plo + (phi−plo)/2·(1+Y)`; Z < 0 filtered, Z > 0 octave stack, Z = 0 plain. Stereo pan from X.
- The whole source file is read as ONE wavetable cycle at the event pitch.
- Modes: 1 mono, 2 stereo, 3 8-ch pair 1–3 fixed, 4/5/6 non-adjacent pair steps clockwise/anticlockwise/random per group, 7/8/9 adjacent pair (1–2) same, 10 one stereo file per group. Random pair order uses unseeded `drand48`.
- Mode 10 output naming: read `handle_the_outfile` and `write_rotated_crystal_sound`, and match it.

## 4. What to build

1. **Sources.** One mono file, or one per vertex. Plain note: "CDP reads the whole file as one wavetable cycle; short files give clean tones." Option **Use a portion as the cycle**: select a region on the waveform; the page first runs `sfedit zcut 1 in.wav cycle.wav start end`, then `crystal rotate` on the result. In per-vertex mode, each vertex can take its own region of the same file (one zcut each). All steps appear in the command/script panel.
2. **Crystal view (3-D, editable).** Wireframe unit sphere, numbered vertices, axes labelled with meaning (X "early → late", Y "low → high pitch", Z "far, filtered → close, octaves"). Mouse turns the view. Dragging a vertex moves it in the plane facing the viewer. Buttons Front / Top / Side snap the view. Vertex outside the sphere: red, Render blocked.
3. **Front view (X–Y = time × pitch), editable,** Z of the selected vertex on a slider. Linked to the 3-D view and the table: one selection, live updates.
4. **Vertex table** (exact, 3 decimals), add/delete vertex, arrow keys nudge 0.01 (Shift 0.1), undo.
5. **Presets** (write vdat only): tetrahedron, cube, octahedron, icosahedron, ring of N, helix, seeded cloud, size control; **Chord**: type MIDI numbers or note names, Y from plo/phi, X evenly spread, Z = 0, kept inside the sphere; note that rotation changes the pitches.
6. **Rotation**: rota and rotb as value or Type 1 curve. **Spin** button animates the crystal at real speed.
7. **Event score** (computed from the formulas above, before render): time × MIDI pitch, one mark per event, length = envelope length. Colour = vertex hue (same in all views), shade = depth (darker/greyer far, brighter close), vertex number shown. Shared cursor with the 3-D view: scrubbing turns the crystal to that group; clicking a mark selects its vertex. Modes 3–9: show the active pair per group on the 8-speaker ring (modes 6/9: "random, shown after render").
8. **Envelope**: breakpoint editor, first and last value 0. **Depth panel**: filter and stack options.
9. **Data panel** before Render: the full vdat text, accepts a pasted file (one-way).
10. **Output**: modes 1–9 result player (multichannel monitor for 8-ch); mode 10 list of files + Download all as ZIP.

## 5. Checks before the PR

Write the results in `library/PILOTS.md` (MULTICHANNEL section):
1. For a 4-vertex crystal, the computed score (onset, pitch) matches the render: check onsets of group 1 and group 3 against the output.
2. Pasted vdat → table → exported vdat gives the same numbers.
3. zcut portion: command text and output length are correct; per-vertex regions produce N zcut steps.
4. Mode 4 vs 5: pair steps clockwise vs anticlockwise on the ring.
5. Mode 10 file count and names match CDP.

Any CDP fault gets an ID (`CRYSTAL-001` …), a note in `defs/crystal.js` and `docs/CDP-interface-modules.md`, and a flag in the page. Do not change the editor to hide it.

## 6. Tests

Add a render test with a short single-cycle mono fixture (mode 2 and mode 4). If you change shared code (`cdp-lib.js`), changes must be additive and opt-in, and you run the full suite `node library/tests/run.js`; otherwise run the CRYSTAL tests plus the smoke test. Report results in the PR.

## 7. Language and naming

"timepoint", not "line". Plain labels with CDP's names beside them. No marketing tone. Index entry name: `Crystal` (family MULTICHANNEL). Do not touch other pages.

## 8. Pull request

Title: `MULTICHANNEL: CRYSTAL ROTATE`. Body: what was built, the checks of section 5 with results, fault IDs, tests, and what the owner should try by hand (Chord preset, Spin, drag a vertex in 3-D and watch the score, a portion of a long file as the cycle, mode 4 on 8 speakers).
