# Special interfaces, batch 2: TANGENT, SPIN, CRUMBLE, FRACTURE, CASCADE, MCHZIG 1, FRAME SHIFT 1-2

Status: design draft, 2026-12-20. Nothing is built yet. You approve this note as one batch. After that, Claude builds one page at a time, in the order of the sections below.

Each special page is a second page next to ChatGPT's plain page, as with Specfnu+ (plain pages merged in PR 83). It uses the same command, the same controls and the same presets as the plain page. It adds a view where the parameters are edited by drawing or dragging. The render is always CDP's own program; nothing is replaced by our own DSP.

Sources read: CDP8 `dev/new/tangent.c`, `dev/science/spin.c`, `dev/science/crumble.c`, `dev/new/fracture.c`, `dev/science/cascade.c`, `dev/standalone/mchzig.c`, `dev/standalone/frame.c`. All seven engines are in npm cdp-wasm 0.7.0. Engine checks below were run in Node with that package.

## 0. What applies to all seven

- **Name**: `<Process>Plus.html`, index label "<Process>+", same family, not red (the Specfnu+ convention). Where CDP has several programs that share one design, one + page has a program switch: Tangent+ (ONEFILE, TWOFILES, LIST, SEQUENCE) and Spin+ (STEREO, QUAD).
- **Shared base**: the MCHANPAN speaker ring, the multichannel monitor, the breakpoint lanes and the source waveform. New drawing code stays in each page's own module (no shared-code changes unless flagged first).
- **Exact or measured**: where the program has no randomness, or its seed works, the page computes the events itself and draws them before the render. Where that is not possible, the page draws the rules (ranges, stages) and, after the render, what the output actually did (per-channel level over time). The view always says which of the two it shows.
- **Playback cursor** on the views while the result plays (light on CPU, as in TRANSIT).

### Seed checks (run twice with the same values, outputs compared)

| Program | Result |
|---|---|
| CRUMBLE (seed) | Same output. Only the PEAK header time stamp differs. |
| CASCADE (-s seed) | Same output. |
| FRACTURE (-S seed) | Same output. |
| TANGENT (-j jitter) | Same mixfile. The program never seeds, so the jitter sequence is always the same. |
| MCHZIG mode 1 (-r seed) | **Different output each run**, unless `-a` is also set. See MCHZIG below. |

## 1. TANGENT: the fly-by (Tangent+)

**What CDP does.** TANGENT writes an 8-channel mixfile (the plain page plays it with `newmix multichan`). The sound passes the listener on a straight line, tangent to the speaker circle at the focus speaker. Each event sits between two adjacent speakers and is panned between them.
- Mode 1 (angular path): the line runs from the focus to the angle MAXANGLE. Event spacing follows equal angles as seen by the listener, shaped by SLOW (each angle raised to the power SLOW).
- Mode 2 (skewed path): a share (1 − SKEW) of the steps lies between the first two speakers; the rest get shorter towards the far speaker.
- An extra run of equal steps ("extension") takes the path on to the next speaker. Level falls by DEC per event (TWOFILES: the second sound's share falls by BAL). `-r` reverses the direction, `-l` mirrors the path to the left, `-f` moves the focus.
- The whole event list can be computed exactly, jitter included (see the seed table).
- Fact: in mode 1 CDP takes MAXANGLE − 45 and clamps it to 46–89, so the usable range is 91–134 degrees; 90 and 135 act as 91 and 134. The page will say so.

**The page.**
- Top view of the 8-speaker ring with the focus speaker marked. The path is drawn as a line with one bead per event: bead position = the exact pan position, bead size = level. TWOFILES: each bead is split in two colours by the BAL share. LIST and SEQUENCE: each bead shows the name of its sound.
- Drag the far end of the line to set MAXANGLE (mode 1) or SKEW (mode 2). Drag the focus marker to another speaker. Click the arrow to switch approach/recede, click the side mark for `-l`.
- Under the ring: a time strip with the events at their exact times (jitter included), so the effect of SLOW and DUR is visible.
- Render, mixfile panel and ZIP download stay as on the plain pages (PR 85).

## 2. SPIN: the turntable (Spin+)

**What CDP does.** The stereo image turns like a bar on a turntable seen from the front. The left edge's position is −cos(2π·phase), where the phase advances by RATE cycles per second; the right edge is the mirror image. When an edge comes towards the listener its level is raised by BOOST and its pitch rises by up to DOPL semitones; going away, the opposite. ATT lowers the level as both edges pass the centre. STEREO modes 2-3 and QUAD use 3 (or 5) adjacent output channels around CNTR; the centre channel carries the image when it crosses the middle (mode 2 with outer channels too, mode 3 alone). There is no randomness: the edge positions, levels and Doppler shift can be computed exactly.

**The page.**
- A top view of the turntable: the bar with its L and R ends, turning at the current time. QUAD: two bars (sound 1 and sound 2).
- Below it, a strip with the two edge positions over time (left/right across, time down), coloured by pitch shift (warm = up, cool = down) and thickness = level. This shows at a glance where the image is and how strong the Doppler is.
- RATE is a breakpoint lane under the strip. Draw it there, or turn the bar with the mouse in "draw" mode (as MCHANPAN's draw path).
- Modes 2-3 and QUAD: the output speakers around CNTR are shown on a small ring, the centre speaker highlighted.

**Faults to check while building (from the source, not yet confirmed by render).**
- SPIN-002 (suspected): the Doppler scale is DOPL divided by the **largest** rate value of the curve (signed). With a rate curve that is negative everywhere (anticlockwise), or that goes further negative than positive, the shift is scaled wrongly or its direction is reversed. With a fixed rate of 0 it divides by zero. The strip will show the shift CDP actually applies, and the page will flag these cases.

## 3. CRUMBLE: the breaking plate (Crumble+)

**What CDP does.** The mono source plays on all 8 (16) channels until STT. Then it is cut into segments, and the segments are sent to smaller and smaller groups of adjacent channels: 2 groups of 4 for DUR1, 4 groups of 2 for DUR2 (mode 2: 8 groups of 2 for DUR3), then single channels to the end. ORIENT sets where the first group starts. The group order is a random permutation that avoids reusing the last group first. Segment length, source scatter, output scatter, stretch and pitch scatter are time-varying. The seed works (same seed, same output).

**The page.**
- A disc for the speaker ring and a time ruler under it with the stage boundaries STT, DUR1, DUR2 (DUR3). Drag the boundaries on the ruler. Scrubbing the ruler shows the disc whole, then cracked into 2, 4, 8 (16) pieces, in the colours of the groups.
- Drag the first crack on the disc to set ORIENT.
- The segment parameters stay as lanes below the ruler (they are time-varying in output time).
- After the render: a channel-by-time strip of the output level, so the user sees where the segments landed. An exact segment-by-segment prediction is possible in principle (the seed works) but is a large port; not in the first version.

## 4. FRACTURE: envelope shards (Fracture+)

**What CDP does.** The mono source is cut into fragments. At each pulse, one fragment goes to each of STRMS stream positions spread over CHNS speakers. Each fragment gets an envelope taken from the ETAB file: one line per time, each line seven (time, level) pairs inside the fragment (start and end at 0, peak 1). EDPTH above 1 adds transposed copies (a stack, interval STKINT). Many scatter controls. Mode 2 makes a stereo image that moves in a surround space: FRNT moves from far away (2) towards and through the circle (down to −1 and beyond), only forwards; DEPTH, ROLLOFF, distance attenuation and low-pass add distance. The seed works.

**The page.**
- **Envelope cards** (the ETAB file, which is the hardest part to type): a time ruler with one small envelope card per ETAB line. Click a card to open it large and drag its 7 points; the page keeps the CDP rules (0 at both ends, peak 1, times increasing) while dragging. Add or delete cards on the ruler. The text panel stays in sync both ways.
- **Depth and stack lane**: EDPTH drawn with a marker at 1. Below 1 the lane shows how deep the envelope cuts; above 1 it shows the number of stacked copies and their interval.
- **Streams**: the speaker ring with the STRMS positions as spokes; after the render, each spoke shows the level that came out of it.
- Mode 2: a top view with CNTRE and the front line. FRNT is a curve; the view shows the front moving in as you scrub, the depth sector behind it, and where the low-pass and zero-width points (LOPNT, ZPOINT) lie.

## 5. CASCADE: echo staircase (Cascade+)

**What CDP does.** The source is cut into clips (modes 1-5: CLIPSIZE, optionally random up to CLIPMAX; modes 6-10: a file of cut times). Each clip is followed by ECHOS copies of itself, end to end, each quieter (down to −40 dB at the last, log or `-l` linear), and this echo set is laid over the output starting at the clip's own time. The next set starts one clip later. Modes 2/7 pan each set across the stereo field, 3/8 alternate left and right, 4/9 step one channel right per echo on 8 channels, 5/10 alternate the stepping direction per set. RAND moves echo times, SHREDNO/SHREDCNT shuffle each echo. The seed works.

**The page.**
- The source waveform on top, with the clips marked. Modes 6-10: click on the waveform to add or move cut times (this writes the cuts file).
- Under it, one lane per output channel. Each echo set is drawn as a staircase of blocks going down and to the right through the lanes as the mode routes them; block shade = echo level. Without RAND, CLIPMAX and ECHOSMAX this is exact; with them, the page draws the possible range as a lighter band.
- After the render, the output level per channel is drawn over the staircase in a second colour.

## 6. MCHZIG mode 1: zigzag ribbon (Mchzig+)

**What CDP does.** Mode 1 reads the source forwards and backwards between START and END, each leg between MINZIG and MAXZIG long, until the output is DUR long. It starts at the file start and ends at the file end. Each leg is panned from one speaker to the next in a random speaker order (`-a` avoids neighbours). Legs too short for the splices are dropped.

**Fault found (verified by running the engine).** MCHZIG-003 (already noted by ChatGPT as "same seed can differ") has a cause in the source: the seed is read only when vflag 0 is set, but vflag 0 is the `-a` switch. Without `-a`, `-r` is ignored and the run is time-random. With `-a`, the same seed gives the same output. Proposed: a fault note and a clear warning on the page when a seed is set without `-a`.

**The page.**
- A ribbon: source time up, output time across. The read path is a zigzag line between START and END; the band of allowed leg lengths (MINZIG–MAXZIG) is shaded.
- Because CDP's own zigzag cannot be shown in advance (except with `-a` and a seed, where porting the generator would be needed), the page offers **"Draw a zigzag"**: it rolls a zigzag by CDP's rules, which you can then edit by dragging its corners, and **"Use it"** renders it with CDP's mode 2 (the same program, reading your zigzag as its time file). The mode 1 render stays available unchanged.
- After the render: the output level per channel, so each leg shows the speaker it went to.

## 7. FRAME SHIFT modes 1-2: the snake (FrameShift+)

**What CDP does.** Every input channel moves round the speakers at ROTATION cycles per second (negative = anticlockwise), panned between neighbours, with optional SMEAR onto adjacent speakers. A SNAKE changes what "next speaker" means: a list giving the route, which can change at given times. Mode 2 (even channel counts) turns odd and even channels separately with two rates; the route is split into an odd and an even snake. There is no randomness: every channel's position can be computed exactly.

**The page.**
- The speaker ring. Click speakers in order to draw the route (a numbered path); the timepoint list holds route changes. Mode 2 shows the two snakes in two colours.
- Dots for the input channels run along the route at the current time; scrubbing the time shows the rotation exactly, SMEAR as a soft halo. ROTATION (and ROTATION2) are breakpoint lanes.
- Modes 3-8 stay on the plain page (they are one-off remaps).

## 8. Order of building

TANGENT, SPIN, CRUMBLE, FRACTURE, CASCADE, MCHZIG mode 1, FRAME SHIFT modes 1-2. One page per build job, each with its own tests and PR.

## 9. Questions (one batch; recommended answer first)

1. **One + page per process, with a program switch** where CDP has several programs (Tangent+ covers ONEFILE, TWOFILES, LIST, SEQUENCE; Spin+ covers STEREO and QUAD)? Recommended: yes.
2. **Measured views after the render** for CRUMBLE, FRACTURE streams and MCHZIG, instead of porting their random generators in the first version? Recommended: yes. Exact views where there is no randomness (TANGENT, SPIN, FRAME SHIFT, CASCADE without random options).
3. **MCHZIG "Draw a zigzag, then render it with CDP mode 2"** on the Mchzig+ page? Recommended: yes. It is a real CDP route and makes the zigzag visible and repeatable.
4. **Faults**: add MCHZIG-003's cause (seed works only with `-a`) and a page warning; check SPIN-002 by render while building and flag it only if confirmed? Recommended: yes.

## 10. Owner decision (2026-12-20)

All seven designs approved as written, with the four recommended answers. Building one page at a time, TANGENT first.

## 11. Found while building Tangent+

- The port of `new/tangent.c` (`library/defs/tangent-model.js`) matches the engine's mixfile in 400 of 400 random cases, once it uses CDP's PI (3.141592654, `globcon.h`) and C's saturating int cast. The view is therefore exact, jitter included.
- **TANGENT-003** (verified): TWOFILES approaching, `bal` does not lower sound 1; only sound 2 follows it. Receding, both follow it.
- **TANGENT-004** (verified): mode 2 with steps × (1 − skew) < 1 writes `-nan` levels; newmix multichan refuses the mixfile. All TANGENT pages now refuse this combination before the render, and LIST/SEQUENCE start with skew 0.5 so that two sounds work.
- **TANGENT-005** (behaviour): mode 1 maxangle 90 and 135 act as 91 and 134.
