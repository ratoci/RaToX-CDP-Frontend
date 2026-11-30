# Monophonic roll versions

Each file is the whole Type 1 curve editor (`CDP.curveEditor` in `library/cdp-lib/cdp-lib.js`) as it was at one commit. The monophonic roll lives in this function. RaToX asked for every version to be kept, so they can be compared and handed over as a library at the end. The commits are listed too, but they may disappear if a PR is squash-merged; these files stay.

The roll with transitions is switched on per lane with `rollTransitions: true` (the MODIFY pitch lanes). Other lanes use the older in-frame roll, which is the same in every file.

| Version | Commit | File | Behaviour |
|---|---|---|---|
| v0 | `cdc5c9d` (main before PR 27) | `roll-v0-cdc5c9d.js` | A note holds until the next one. Each change is written as six rows inside one sample frame. SPEED refuses this ("Inconsistent input times", SPEED-002). |
| v1 | `c547ad8` | `roll-v1-c547ad8.js` | Each note writes a held start and end, plus a transition into the next note: Step, Linear or Curved (S-curve). Shape and length fields sit under the lane; a round handle at the start of each transition drags its length. New notes take the fields' settings. |
| v2 | `421dbf7` | `roll-v2-421dbf7.js` | Same as v1, but a click or drag always draws a flat note joined by a Step. Steps have no handle. Slides are set only through the fields on a selected note. |
| v3 | `4fb42c6` | `roll-v3-4fb42c6.js` | Same as v2, plus a round handle halfway along every change of note (steps included), placed off the note lines. Drag it left to make a slide, back to make a step. |
| v4 | `1e06d1f` | `roll-v4-1e06d1f.js` | A click or drag draws a flat note, and steps show no handle. Option/Alt-click a change of note to make it a linear slide; Option-click again to make it a step. The square end of a slide sets its length; the round middle sets its curve (quadratic bend, straight = Linear). There are no fields. |
| v5 | `461b68d` | `roll-v5-461b68d.js` | As v4, plus: drag a note's head (its left marker) to move it in time and pitch; drag the end marker of a note that changes by a step to move where it ends (the next note keeps its pitch). |

To try an older version, copy its file over the `CDP.curveEditor = function …` block in `library/cdp-lib/cdp-lib.js`, from that line up to the next `// ----` module header. Presets keep working across versions: v4 adds an optional third value (the curve) to each `slides` entry.
