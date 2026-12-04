# TASK: MCHANPAN mode 1 follow-up: anticlockwise drawing, spiral view, position curve

Follow-up to PR 38 (MCHANPAN mode 1). Owner tested it and asked for three changes. Keep the change small and inside the shared spatial modules in `library/cdp-lib/cdp-lib.js` (Speaker layout view, Spatial timepoint editor) and `library/defs/mchanpan.js`.

## 1. Git rules

- Start only after PR 38 is merged:
      git checkout main
      git pull
      git checkout -b chatgpt/mchanpan-views
- Commit only on that branch. Never commit to main, never merge, never rebase, never force-push.
- Push with `git push -u origin chatgpt/mchanpan-views` and open a pull request. Claude reviews before merge.

## 2. CDP facts (from CDP8 `dev/standalone/mchanpan.c`, `read_mchanpan_data` and `newposition`)

- Direction is not in the position values. Positions always use the same scale, 0 to `outchans` (speaker 1 at 1, values between 0 and 1 lie between the last speaker and speaker 1). Direction comes only from `pantype` on the timepoint where a segment starts: 1 = clockwise (increasing), −1 = anticlockwise (decreasing), 0 = Direct (crossfade, whole speakers).
- For a rotation CDP takes `diff = |next − this|`. If the next value lies "behind" in the chosen direction, it uses `outchans − diff`, i.e. it wraps through speaker 1 / speaker N. So one segment always covers **less than one full turn** in its direction.
- The same position at both ends of a rotation gives **no movement** (diff 0). A full circle or several turns need at least one intermediate timepoint per turn.
- Example, 8 speakers, endpoints 1 and 4: `0 1 1` / `2 4 1` goes 1→2→3→4. `0 1 -1` / `2 4 1` goes 1→8→7→6→5→4.

So an anticlockwise path is written as ordinary positions with `pantype −1` on each segment start. The page must never write negative or "unwrapped" positions to the panfile.

## 3. What to build

### A. Draw in either direction on the circle

Today a new timepoint copies the previous path type (clockwise by default), and the direction can only be changed in the table. Add:

1. **Draw path** on the ring: press on the ring and move around it. The page adds timepoints along the gesture (one at each whole speaker crossed, plus the release point), with times spread from the output cursor over a duration the user sets (field "Draw duration (s)", default 2). Each new segment gets `pantype` 1 or −1 from the sign of the angular movement. A gesture that reverses direction gets a timepoint at the turning point. A gesture of several turns gets at least one timepoint per turn (see section 2). Times are moved later if needed so they stay strictly increasing; existing timepoints after the cursor are shifted by the drawn duration. The whole gesture is one undo step.
2. **Path type for new timepoints** selector beside Insert: Clockwise / Anticlockwise / Direct.
3. Clicking a segment arc on the ring selects its starting timepoint; a **Reverse direction** button flips its `pantype` between 1 and −1 (keeps both positions, so the path goes the other way round).

### B. Spiral or rings display (display option only)

Add a display option on the Speaker layout view: **Flat** (current) / **Spiral** / **Rings**.
- Spiral: distance from the centre grows with time (start inside, end at the outer edge), so repeated turns sit side by side instead of on top of each other. Speakers stay at their angles on the outer ring.
- Rings: each timepoint segment drawn on its own concentric ring, in time order from inside to outside.
- Colour by direction as now (clockwise / anticlockwise / Direct). Dragging a point still changes its angle (position) only.
- The choice is saved with presets and does not change the panfile.

### C. Position curve (plain curve view)

Add a **Position curve** view beside the circle: time on x (output seconds), position on y. Both views and the table edit the same timepoints and share one selection.
- Draw the path **unwrapped**: y = accumulated position, so a clockwise path rises, an anticlockwise path falls, and several turns stay continuous. Show speaker numbers on the y grid, repeating every `outchans`.
- Dragging a point vertically changes the position; the page converts back to a native position (0 to `outchans`) and sets the `pantype` of the segment before it to the direction of the drag. Direct segments are drawn dashed and keep whole speakers.
- If an edit makes a segment reach one full turn or more, flag that timepoint as invalid ("Add a timepoint: one segment covers less than one turn") instead of writing a file CDP would read differently.
- Dragging horizontally changes time (times stay strictly increasing).

Keep the circle as the main view and the shared base for later MULTICHANNEL pages. The curve view and display options are options of the shared modules, not MCHANPAN-only code.

## 4. Checks (write results in `library/PILOTS.md`, MULTICHANNEL section)

1. Draw an anticlockwise 1 → 6 path on 8 speakers: panfile has `pantype −1`, render activates 1, 8, 7, 6 in that order.
2. Draw two full clockwise turns: panfile has at least 2 timepoints per turn; render passes speaker 1 three times.
3. Spiral and Rings do not change the exported panfile (byte compare).
4. A curve-view drag and one Undo gives back the previous panfile byte for byte.

## 5. Tests

Extend `library/tests/render/mchanpan.js` with check 1 and check 2. Shared code changes, so run the full suite (`node library/tests/run.js`) and report the result in the PR.

## 6. Language

"Timepoint", not "line". Curve shapes are not used here. Plain labels, CDP names beside them. No fault IDs needed unless you find a new CDP fault (next ID MCHANPAN-006).

## 7. Pull request

Title: `MULTICHANNEL: MCHANPAN draw direction, spiral view, position curve`. Body: what changed, the checks with results, test result, and what the owner should try by hand (draw an anticlockwise path, two turns in Spiral view, edit a point in the curve view).
