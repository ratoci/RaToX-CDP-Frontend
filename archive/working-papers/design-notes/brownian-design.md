# BROWNIAN: design (approved 2026-12-17)

One CDP command, two modes: `brownian motion 1` (source read as one waveform cycle) and `brownian motion 2` (whole source transposed).
Source read: CDP8 `dev/science/brownian.c`. Engine: `brownian.wasm` is in npm cdp-wasm 0.7.0. Facts below were checked by running the engine in Node.

## 1. What BROWNIAN does

A stream of short events. Each event has a pitch, a position among the speakers and a level. After each event, all three take one random step, and the next event comes after a random gap. The result is a random walk in pitch, space and level.

- **Pitch**: starts at PSTART. Each step is up to STEP semitones, quantised to 1/8 semitone. A step that would leave the PLO–PHI range is reflected back into it.
- **Space**: starts at SSTART (speaker number). Each step is up to SSTEP of the distance between two speakers, quantised to 1/32. Speakers in a circle (default): the walk wraps round. In a line (`-l`, forced below 3 channels): the walk reflects off the ends. Each event is panned between the two nearest speakers.
- **Level** (only if ARANGE > 0): starts at 0 dB. Each step is up to ARANGE dB, quantised to 0.5 dB, and never goes above 0 dB. With MINAMP set, the level reflects off −MINAMP dB. Without it, the stream **stops** when the level reaches −96 dB.
- **Time**: the gap to the next event is random between 0 and 2 × TICK, quantised to 10 ms, never less than 10 ms. TICK below 5 ms therefore always gives 10 ms. DUR is the maximum length; the stream can stop earlier (level).
- **Mode 1**: the whole input file is read as **one cycle** of a waveform, at the event's pitch (MIDI → Hz), with an attack ATT and decay DEC (curve shapes ASLOPE, DSLOPE). The file must start and end at zero.
- **Mode 2**: the whole input is played transposed by (pitch − PSTART). PSTART is therefore "the pitch of the source as it is". Events below PSTART are longer, events above are shorter.
- **Time-varying**: ATT, DEC, PLO, PHI, STEP, SSTEP, TICK, ARANGE, MINAMP, ASLOPE, DSLOPE can all be curves. They are read at each event's time.
- **Seed** (0–255): the same seed gives the same walk. CDP's own `drand48` here is `rand()/RAND_MAX`, seeded by the seed. Verified: same seed = identical output, different seed = different output.
- **Output**: one N-channel sound (1–16 channels), normalised to 0.95.

**Key point for the interface: the walk can be computed exactly in the page.** I ported the generator (including the random-number generator of the engine's C library). On a test render, every event that did not overlap the next one had the predicted time, speaker pair and pitch. So the page can show the exact walk before rendering, and update it on every edit.

## 2. The page: "the walk"

One page, both modes (mode switch at the top, as in CRYSTAL). Three linked views of the same events, plus the usual Common settings, command line and Render.

**A. Space view (the speaker ring, base from MCHANPAN).**
- Events drawn as a trail of dots on the ring at their exact position. Dot colour = pitch (same pitch colours as CRYSTAL), dot size = level.
- Time runs inward as in the MCHANPAN spiral, so the trail does not pile up on itself: start on the ring, end near the centre.
- Line array (`-l`): the speakers on a horizontal line, time running downwards.
- SSTART: drag the start marker on the ring. SSTEP: drag a small arc at the start marker whose width is the maximum step.

**B. Pitch view (the corridor).**
- Time across, pitch up. Each event is a short bar at its exact time and pitch.
- PLO and PHI are drawn as two curves that form a corridor. They are edited directly here as breakpoint curves (Step / Linear / Curved, the shared timepoint editor). STEP is shown as a band around PSTART and is a curve in a lane below.
- TICK in a lane below, with the event dots showing the resulting density.
- Mode 2: each bar's length is the real length of the transposed source, so overlaps are visible.

**C. Level lane** (only when ARANGE > 0): the level walk, the MINAMP floor as a line, and a clear marker where the stream stops at −96 dB if no MINAMP is set.

**Seed gallery.** Because the walk is exact, a strip shows small thumbnails of the walks for the seeds around the current one (e.g. 12 seeds). Click one to take it. This turns the seed from a blind number into a choice by eye. Thumbnails are computed only (no audio), so they cost little.

**Source.**
- Mode 1: reuse the CRYSTAL zoomed zero-crossing cycle picker. The chosen cycle is cut with a real CDP `sfedit zcut` step before `brownian`, as on the CRYSTAL page. The ATT/DEC envelope is drawn as a small shape with draggable attack and decay ends.
- Mode 2: the whole file; PSTART is labelled "source pitch". Optional: detect it from the file (later, not in the first version).

**Playback cursor** on all three views while the result plays (≤30 fps, like TRANSIT).

## 3. Engine faults found (proposed IDs)

- **BROWNIAN-001** (verified): the check at the start compares STEP with PHI **+** PLO instead of PHI − PLO. A too-narrow range therefore passes the check and the program stops at its first event ("RANGE TOO NARROW"). The page checks PHI − PLO > STEP itself, everywhere along the curves.
- **BROWNIAN-002** (verified, behaviour): the same random number decides both the direction and the size of a pitch step. Downward steps are always small and upward steps always large (centre of range: down < STEP/2, up > STEP/2). The walk drifts upwards and sits in the upper part of the range. Example, range 48–72, STEP 1, 600 s: mean pitch 66.8, not 60; 31 000 steps down averaging 0.39, 14 000 up averaging 0.85. This is CDP's sound, so the faithful page keeps it and the pitch view makes it visible. An unbiased walk would be an RTX idea for later.
- **BROWNIAN-003** (verified): the output's sample data is often not a whole number of frames (the last write includes the channel offset of the last event). Example: 8 channels, 2 008 138 samples, remainder 2. A small repair in the worker trims the partial frame (fault layer, removable).
- **BROWNIAN-004** (from the source, not reproduced): in mode 2 the event buffer is sized from the value of PLO at the start. If the PLO curve later goes lower, a long event can run past its buffer. The page refuses, in mode 2, a PLO curve that goes below its first value.

Next ID after these: BROWNIAN-005.

## 4. Open questions for you

1. **Views**: ring trail (space) and pitch corridor, both on the page and linked, with the ring on top? (Recommended.)
2. **Seed gallery**: worth having? (Recommended: yes, 12 thumbnails.)
3. **Mode 1 source**: reuse the CRYSTAL cycle picker with the real `sfedit zcut` step? (Recommended: yes.)
4. **Pitch drift (BROWNIAN-002)**: flag it and show it only, keeping CDP's sound? (Recommended. An unbiased RTX version could come later if you want it.)

## 5. Owner decisions (2026-12-17)

1. Ring and pitch corridor, linked: yes.
2. Seed gallery: yes, if it does not slow down opening or use. Built so: it is closed at opening, and is computed only while open, 0.4 s after the last change, one thumbnail per idle slice, at most 4,000 events per seed.
3. Cycle picker for mode 1: only if coherent. It is: mode 1 reads the whole file as one cycle, exactly as CRYSTAL does. The picker moved into `cdp-lib.js` as `CDP.cyclePicker` (the project rule for a second user); CRYSTAL keeps its own copy for now because it also handles one region per vertex.
4. Pitch drift (BROWNIAN-002): flag and show only. An unbiased walk would be an RTX page later, if wanted.

## 6. Found while building

- **BROWNIAN-006** (verified by render): with speakers in a line, the reflection at speaker 1 goes the wrong way (`pos += 2·step` with a negative step). The walk leaves the line and keeps drifting below speaker 1; CDP writes those events into the previous frame's channels, so they sound at the far end, between speakers N and 1, as on a circle. With sstep 1 most events of a long run end up there. The space view draws them in a red strip beyond speaker N.
- **BROWNIAN-005** (behaviour): the seed works; gaps are never shorter than 10 ms.
- The page's walk gives CDP's output length exactly in every scenario, and the speaker pair of every isolated event.
