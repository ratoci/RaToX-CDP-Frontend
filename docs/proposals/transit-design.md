# TRANSIT: design (approved 2026-12-17)

Covers six CDP commands with one editor: `transit simple`, `filtered`, `doppler`, `doplfilt`, `sequence`, `list`.
Source read: CDP8 `dev/new/transit.c`. Engine: `transit.wasm` and `newmix.wasm` are both in npm cdp-wasm 0.7.0. Facts below were checked by running the engine in Node.

## 1. What TRANSIT does

A mono sound is repeated along a straight path that passes the 8-speaker ring. The sound comes in from far away, reaches the point closest to the listener, and leaves on the other side.

- **The path** is a straight line at right angles to the FOCUS direction. The five modes are five distances of that line from the centre:
  - mode 1 (glancing): the line touches the ring at one speaker (distance 1);
  - mode 2 (edgewise): cos 22.5° = 0.92;
  - mode 3 (crossing): cos 45° = 0.71;
  - mode 4 (close): cos 67.5° = 0.38;
  - mode 5 (central): the line goes through the centre (distance 0).
- **FOCUS** is the speaker the line faces. It must be a whole speaker in modes 1, 3 and 5, and a half value (1.5, 2.5 …) in modes 2 and 4.
- **Events**: STEPS events go from the closest point outward, DUR seconds apart in total. CDP mirrors them in time, so the output has 2·STEPS − 1 events, symmetric around the closest point.
- **Direction and level**: each event is panned between two speakers by its direction seen from the centre. Its level is DEC^n, counted from the closest point (n steps away). Distance changes only the level, through DEC, and never the pan.
- **Longer tail** (optional): THRESH, LIM, TLIM and MAXDUR let the level fall more and more steeply after a threshold, adding events until the level drops below TLIM or MAXDUR is reached.
- **`-l`**: the path runs leftwards instead of rightwards.
- **Output**: an 8-channel mixfile (`.mmx`), not a sound. To hear it, CDP's own next step is `newmix multichan out.mmx out.wav`.

What each command adds:

| Command | Inputs | Extra |
|---|---|---|
| simple | 1 sound | – |
| filtered | sound + filtered copy | FDEC: the filtered copy is mixed in more and more with distance |
| doppler | approach sound + departure sound (+ intermediates) | switches to the departure sound after the closest point; intermediates sit around the closest point |
| doplfilt | approach, approach filtered, departure, departure filtered (+ intermediates) | both of the above |
| sequence | an odd number (3 or more) of different sounds | one sound per event, in order; no STEPS and no tail |
| list | the same, named in a text file | same as sequence |

Limits from the source: DUR must be at least 2 × the source length. MAXA is an angle from 22.5° (67.5° in mode 4) to 90° in modes 1–4, and a distance from 1 to 1000 (ring radius = 1) in mode 5. DEC and FDEC run from 0 to 1.

## 2. The page: "the crossing"

```
 ┌ Top view ───────────────────────┐  ┌ Level and time ──────────────────────────────┐
 │        8   1   2                │  │ level                                         │
 │      7   ·  ●  ·   3            │  │ 1 ┤            ●                               │
 │ ○ ○ ○ ●━━●━━━━━●━━● ○ ○ ○  →     │  │   │        ●       ●                            │
 │      6       ↑FOCUS 4           │  │   │    ●               ●       THRESH ┄┄┄┄┄┄┄      │
 │        5                        │  │   │●                       ●   TLIM   ┄┄┄┄┄┄      │
 │ drag the line: turn = FOCUS     │  │   └────────────────────────────────── time       │
 │                in/out = mode    │  │    approach ←  closest point  → departure        │
 └─────────────────────────────────┘  └──────────────────────────────────────────────┘
  Mode: [◯─ glancing] [◯= edgewise] [◯≡ crossing] [◯╪ close] [◯┼ central]   ☐ leftwards (-l)
```

- **Top view**: the shared speaker ring from MCHANPAN, with the path drawn as a line and the events as beads. A bead's size shows its level and its colour shows which sound plays (approach, departure, filtered share as a two-colour bead, intermediates). Turning the line sets FOCUS. Pulling the line in or out snaps it between the five mode distances. Both snap only to legal values.
- **Mode picker**: five small path drawings, the same as in the CDP help, as well as the drag.
- **Level and time**: every event as a bead on a time axis, at its level. DEC is a handle on the curve. THRESH and TLIM are horizontal lines, and MAXDUR is a vertical line; all of them can be dragged. The extra tail is shaded.
- **Exact preview**: the page computes the same event list as `transit.c` (times, speaker pairs, gains, which sound). The mixfile text is shown before Render, as for other data-file pages, so the preview is the file itself.
- **Listen**: Render runs the two real CDP steps (`transit`, then `newmix multichan`). You get the 8-channel WAV, the shared multichannel monitor, and a cursor that moves the bead around the ring while the sound plays, as Spin does in CRYSTAL. Downloads: the `.mmx` and the WAV.
- **Sources by role**: one slot per role (Approach, Departure, Filtered …) instead of a numbered file list. SEQUENCE and LIST get a row of ordered source cards that you drag to reorder. The middle card is marked as "closest point", and the page refuses an even count. LIST writes the name file itself.

## 3. Engine fault found

**TRANSIT-001 (mode 5, central; verified by render)**: the events after the closest point restart near the first speaker of the pair instead of continuing from the middle. In `get_position` the position is the distance (0…1), but it should be 0.5 + distance/2.

Test: `transit simple 5 … 1 4 8 1 .9`. At 3.0 s the sound is mostly on speaker 3, at 3.5 s it is in the middle, and at 4.0 s it is mostly on speaker 7. So the sound jumps back across the room twice.

The faithful page draws exactly what CDP does: the beads show the jump, and a flagged note explains it. Following the project rule, no workaround goes in the faithful page.

Note, not a fault: modes 1–4 use the same direction sequence, only shifted in where it starts. The mode mainly changes the events near the closest point.

## 4. Does it need the mixfile editor?

No. TRANSIT writes its mixfile and the page renders it with `newmix`, so nothing needs editing to hear the result. The mixfile is shown read-only, and can be downloaded. When the maquette-style mixfile editor exists, an "Open in mixfile editor" button can be added, so the 15–60 events can be moved by hand.

## 5. Owner decisions (2026-12-17)

1. Six pages, one per CDP command, sharing one editor.
2. The page offers to make the extra sounds with real CDP steps (`filter lohi 1` for filtered copies, `modify speed 2` for the departure sound, in-between sounds and SEQUENCE cards). Loading own files stays possible.
3. Both the line drag on the top view and the five mode drawings.
4. Playback cursor, kept light on CPU (drawn only while the result plays, at most 30 frames a second).

## 6. Found while building

**TRANSIT-002 (verified)**: in mode 5, when the path leaves the ring, CDP writes lines without the input channel count and `newmix` refuses the mixfile. The page adds the count before `newmix` (fault layer) and keeps CDP's file for download.

**TRANSIT-006**: in mode 2, when the first step already lies beyond 67.5° (usual with SEQUENCE and LIST), the outer events are panned one speaker short.

**TRANSIT-005 (from the source)**: with the longer tail, CDP can stop with "Error in calculating array sizes"; the page warns first.

RTX ideas for later, outside the faithful pages: curved paths, level computed from real distance instead of DEC, any speaker count, a corrected mode 5.
