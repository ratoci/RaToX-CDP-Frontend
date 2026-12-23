# CRYSTAL ROTATE: design proposal (approved by the owner 2026-12-15)

2026-12-15. Design only. Facts below were checked in CDP8 `dev/science/crystal.c` and `dev/include/science.h`.

## What CRYSTAL actually does (from the source)

- `vdat` holds N vertices (X Y Z triples, each inside the unit sphere), then one event envelope (time–value pairs, first and last value 0; its last time = event length).
- Every `tstep` seconds the crystal is "sampled": each vertex makes one event.
  - **X → onset:** `t = groupstart + twidth/2 · (1 + X)`. X = -1 plays first, X = +1 last. In stereo modes X also pans (left to right).
  - **Y → pitch:** `MIDI = plo + (phi - plo)/2 · (1 + Y)`.
  - **Z → depth:** Z < 0 = far: low-pass filtered and mixed in (`pass stop fatt fpresc fslope`). Z > 0 = close: octave and double-octave copies stacked on (`sslope`). Z = 0 = plain.
- Between groups the crystal turns: `rota` revolutions/s in the XY plane, then `rotb` in the XZ plane (range -10 to 10). Group k uses the total rotation reached after k steps.
- **The source is played as a wavetable:** the whole mono file is read as one cycle, repeated at the event's pitch. A short single-cycle file gives a clean tone; a long file gives a fast-scanned, noisy timbre. With N input files, vertex n uses file n.
- Time-varying (breakpoint) values: `rota rotb twidth tstep plo phi`. Fixed: `dur` and all options.
- Modes: 1 mono; 2 stereo (X pans); 3 pair 1–3 of an 8-channel ring; 4/5/6 that pair steps clockwise / anticlockwise / at random after each group; 7/8/9 same with adjacent pairs (1–2); 10 each group written as its own stereo file.
- Random order (6, 9) uses `drand48` with no seed set, so it is the same on every run.
- Output is normalised to 0.95 in a first pass.
- Rotation itself has no randomness, so the page can compute every event exactly before rendering (except the pair choice in modes 6 and 9).

## Page sketch (faithful page)

```
┌ SOURCES ──────────────────────────────────────────────────────────────┐
│ [one file ▾ | one file per vertex]  bellcycle.wav  (played as 1 cycle) │
└───────────────────────────────────────────────────────────────────────┘
┌ CRYSTAL ───────────────────────────┐┌ FRONT VIEW (edit) ─────────────┐
│        · · ·                       ││ pitch Y                        │
│     ·    ●2   ·     unit sphere,   ││  +1 ┤     ●2                   │
│   ·  ●1      ●3  ·  turn the VIEW  ││     │ ●1        ●3             │
│   ·      ●4      ·  with the mouse ││   0 ┤       ●4                 │
│     ·         ·                    ││  -1 ┤                          │
│        · · ·        [▶ spin]       ││     └──┬─────┬─────┬── time X  │
│ Presets: tetra cube octa icosa     ││       -1     0    +1           │
│  ring helix cloud(seed)  size ──○─ ││ Z of selected: ───○──  0.40    │
└────────────────────────────────────┘└────────────────────────────────┘
┌ ROTATION ─────────────────────────────────────────────────────────────┐
│ rota  ─○─ 0.10 rev/s   [curve]     rotb ─○─ 0.10 rev/s   [curve]       │
└───────────────────────────────────────────────────────────────────────┘
┌ EVENT SCORE (computed, exact) ──────────────── cursor ▼ ──────────────┐
│ MIDI 72 ┤   ②        ②          ②                                     │
│         │ ①    ③        ③   ①       ③      shade: far ░ / plain ▒ /    │
│      36 ┤    ④     ①④          ④                    close ▓ (8ve)      │
│         └─group1──┴─group2──┴─group3──┴──→ time (tstep, twidth band)  │
│ 8-ch pair per group (modes 3–9):  1–3   2–4   3–5 …                    │
└───────────────────────────────────────────────────────────────────────┘
┌ EVENT ENVELOPE (breakpoint, first/last 0) ┐┌ DEPTH (filter / stack) ──┐
└───────────────────────────────────────────┘└──────────────────────────┘
```

- **Crystal view:** wireframe unit sphere, vertices as numbered dots. Mouse turns the view only (data unchanged). Axes labelled with their meaning: X "early → late", Y "low → high", Z "far (filtered) → close (octaves)". A dot outside the sphere turns red and blocks Render.
- **Front view for editing:** dragging in 3-D is ambiguous, so the dots are dragged in the X–Y plane (time–pitch), Z by a slider (or Shift-drag). Numeric table of vertices under it.
- **Spin:** animates the crystal at the real rotation speed; the score cursor moves with it. Scrubbing the score turns the crystal to that moment.
- **Event score:** one mark per event, at its onset and pitch, length = envelope length, shade = depth. Click a mark → its vertex is selected. This is the shared link between shape and music.
- **Presets** only write vdat (tetrahedron, cube, octahedron, icosahedron, ring of N, helix, seeded cloud), plus a size control to shrink the solid inside the sphere.
- **Modes 3–9:** the speaker ring shows the active pair for the group under the cursor. **Mode 10:** list of group files, Download all as ZIP.
- Data panel before Render shows the vdat text and accepts a pasted file (person's rule for complex data files).

## Owner decisions (2026-12-15)

1. **3-D view and front view, both editable and linked.** One selection. Dragging in the 3-D view moves the dot in the plane facing the viewer; view buttons Front (X–Y), Top (X–Z), Side (Z–Y) make a 3-D drag exact on two axes. The front view (time × pitch) stays as the precise editor. Live numeric readout while dragging, arrow keys nudge 0.01 (Shift 0.1), the vertex table is exact (3 decimals).
2. **Colour per vertex, shade for depth.** Each vertex has its own hue in every view; far events (Z < 0) are darker/greyer, close events (Z > 0) brighter. The vertex number is also shown (hues repeat after 12).
3. **Chord preset.** Type pitches (MIDI or note names). Y is set so the unrotated crystal plays them (between plo and phi); X spread evenly; Z = 0; kept inside the sphere. Note on the page: the chord is the starting state only; rotation changes the pitches.
4. **Wavetable source, with a portion of a longer file.** The page says plainly that CDP reads the whole file as one cycle. "Use a portion as the cycle": select a region on the waveform; the page runs the real CDP step `sfedit zcut 1 in.wav cycle.wav start end` (cuts at the nearest zero crossings, so the loop point does not click) before `crystal rotate`, and both commands appear in the script. This is a CDP means, so it belongs on the faithful page. In "one file per vertex", each vertex can take its own region of the same long file (one zcut per vertex).

## Possible RTX CRYSTAL later (outside CDP)

- Free rotation axis and true 8-channel placement from the vertex's direction (instead of a stepping pair).
- Several crystals at once, each with its own source.
To be designed after the faithful page.
