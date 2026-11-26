# CDP Frontend RATOX · parameter and module reference

## How this project uses the module map

This is the living reference for CDP Frontend RATOX. Read it before designing a transformation. Review each process with the composer, mode by mode and argument by argument. For each argument record its units, temporal meaning, admissible values, dependencies, representation on disk and the gesture that edits it. Reuse a tested control, compose existing controls, or propose a new module and explain which operation it adds. Distinguish an implemented module from a design candidate. Keep the original CDP manual accessible alongside implementation notes. Defer batch HTML generation until repeated process reviews establish which parts can be expressed declaratively.

Every process uses the established page shell, palette, transport, preset row and render section. Insert process-specific modules in the editing area. The CDP manual opens from the preset row with its original text and illustrations. Documentation discrepancies belong in the project register.

The Source player supports a **Source kept regions** overlay for processes whose read positions can be derived before rendering. DVDWIND binds the overlay to its source-time contraction and clip-length controls.

## RTX Processes

The third catalogue category holds original RATOX audio processes. Each process has an `rtx.*` ID, a versioned preset and an offline engine that can run independently of its editor.

| Process | Editor | Input and output | Editing modules |
|---|---|---|---|
| `rtx.ceracu` · RTX Ceracu | `RTX/RTXCeracu.html` | Mono PCM/float WAV to 1–16 channel float32 WAV at the source sample rate | Cycle clock, repetition stream table, seeded event lanes, source and result players, presets |
| `rtx.ceracu2` · RTX Ceracu 2 | `RTX2/RTXCeracu2.html` | Same audio formats as RTX Ceracu | Adds global final rate (0.1–10×), curve warp (0.1–10) and seeded onset randomisation (0–1). Accepts original Ceracu presets with neutral timing. |

RTX Ceracu sorts streams by count for Ring and Line panning. Random assigns one seeded speaker per attack. Each attack draws independent semitone and logarithmic cutoff values from its stream’s bounds. Varispeed sets voice length. The schedule retains whole cycles and lets the last voices finish. The editor records the applied peak attenuation after rendering.

## Named modules

Use these names in process specifications and in the HTML maintenance comments. A process binds a CLI argument to a module and supplies units, limits and dependency rules. The names describe editing contracts. Standalone pages embed the controls they use. CDP help is assembled from a single shared implementation.

| Module | Contract and gesture |
|---|---|
| **Process paths** | Two compact, permanently visible paths beside the title. Show the CDP domain, group, operation and meaningful mode, then the Soundshaper menu path and its own process name. Verify the installed Soundshaper version, keep older manual paths as aliases, and mark an unresolved path explicitly. Both paths are reference metadata shared by presets of the same operation. The current renderer is in work/process_paths.py. |
| **CDP help** | The **CDP manual** button follows **Load preset**. It opens the original process entry in a modal window. **Close manual** or Escape returns to the editor. The process supplies the article, its illustrations and the official source link. |
| **Source player** | Audio asset with sample rate, channels and duration. Waveform and spectrogram share source seconds. A playback cursor and scrub strip audition the file. Source gestures can bind to the active parameter. |
| **Source kept regions** | Shade retained intervals on the source waveform and show the clip count. The process supplies start and end frames from its actual read schedule. Recompute when the source or controls change. The visibility toggle is a display preference. DVDWIND samples both controls at each read start, rounds clip length and advance to frames, and trims the final interval at EOF. |
| **Result player** | Rendered audio, actual duration, waveform, transport and WAV download. Keep an earlier take identifiable when a parameter changes. |
| **Type 1 curve · numeric** | Fixed value or ordered time/value pairs. Declare the time reference per parameter. A source-time envelope binds to the Source player and follows its own duration. The Y coordinate has the parameter’s units. |
| **Repetition stream table** | Edit count, pitch range, filter type and cutoff range per stream. Remove individual rows or clear the entire table. Rendering requires at least two distinct counts. Equal bounds give fixed values. |
| **Seeded event lanes** | Show one line of attacks per count. Select an attack to inspect pitch, cutoff and speakers. The optional duration bar shows the selected voice through its end. The renderer uses the same scheduler. |
| **Output events** | One onset launches one event. Store a stable ID and output seconds per onset. Provide placement, drag, numeric entry, TXT import/export and audition at the selected onset. A view-span change offers keep or rescale. Editing automation cannot create events. First implemented in REPETITIONS. SEQUENCE binds each event to pitch and gain, allows equal times, and shares one selection between the graph and an editable score table. |
| **Duration handle** (optional within Output events) | Enable only when the process accepts an editable event end. The selected bar carries an offset square. Horizontal dragging edits duration and can snap the end to the output grid. SEQUENCE2 clamps to its natural transposed length and restores full-length tracking there. SEQUENCE derives duration entirely from playback speed and displays a read-only bar. |
| **Source regions** | Drag across a source waveform or spectrogram to append an interval in source seconds. Drag either boundary of the selected region to trim it. Numeric start/end, audition and score-order selection use the same interval. REPEATER adds repeat count and spacing per row and preserves backtracking. |
| **Ordered source bank** | Holds one stable slot per source, with a shared waveform, spectrogram and player for the inspected slot. An event refers to a slot ID. Only the CDP command and text score use one-based file numbers. Reordering keeps each event attached to its sound. A node preset records slot order, names, content fingerprints and process-specific metadata. Reopening a preset restores its slots and can relink the original WAVs in any order. |
| **Type 2 curve · source point** | Adds a bidirectional source-time binding. Clicking a source position or editing the selected Y value changes the same point. |
| **Type 3 curve · source span** | Projects a value into an interval on the source using a process-defined conversion. The displayed interval may depend on another parameter. |
| **Output timeline** | Output seconds, with optional beats, BPM and subdivision. A duration edit may keep absolute times or proportionally rescale authored curves. |
| **Fixed number** | Scalar with a unit and inclusive or exclusive bounds. Show dependencies on the current source and sibling values. |
| **Integer** | Whole number with a defined range. Give meaningful special values, such as zero, their own explanation. |
| **Choice** | Stable option IDs mapped to a mode, enumeration or command form. Preserve dormant settings when switching. |
| **Boolean** | On/off control. A process switch and an editor preference have separate storage and serialization rules. |
| **Ordered list** | Insert, select, edit, reorder and remove individual entries. Preserve authored order and the parameter’s repeat policy. |
| **Source interval** | Two editable source positions tied to handles on the source display. The process determines what the enclosed region means. |
| **Marker sequence** | An ordered list of independent visits in source seconds, connected to numbered source markers. A travel diagram plots source position against cumulative absolute distances. Includes text import and export. |
| **File or auxiliary table** | Asset or numeric text table with an explicit parser, serializer, units and engine filename. |
| **Derived readout** | A value computed from the current controls or measured from a render. Identify estimates and measured results. |
| **Process preset** | Versioned node with a process ID, authored parameters and source reference. Suitable for inclusion in a larger patch document. |
| **Render record** | Exact command arguments, auxiliary tables and captured stdout/stderr, associated with a render attempt. |

### CDP help implementation

All three page builds call `render_help` in `work/cdp_help.py`. The shared files `work/modules/cdp-help-button.html` and `work/modules/cdp-help-dialog.html` define the trigger and window. The common stylesheet defines their appearance. For a new process, pass the original manual entry as HTML, embed its illustrations, and supply the official URL and link text. Opening help is independent of source selection and rendering. Help is available offline and has no preset value or CLI argument.

### Shared curve behaviour

All three curve types retain the fixed value, authored points, legal bounds, Y view and scale. Group compatible parameters in one diagram and keep the active parameter explicit. **Set** changes the displayed Y range. **Rescale** maps the values into the new range. Curve files may travel between compatible parameters with a deliberate choice about time and value scaling. Keep engine-generated approximation points separate from the composer’s points.

### Source replacement and appearance

Keep source-bound positions in seconds and remember the duration used to author them. On replacement offer **Keep seconds** and **Fit positions to new source**. Only apply the proportional change when chosen. In an ordered route, apply it to each visit, including repeated positions.

Use the same named colour roles for canvas drawings and form controls. Theme belongs to the application. A saved sound or process node can travel between light and dark interfaces.

## Three different kinds of state

1. **Authored process state.** Preserve fixed values, dormant curves and control points beyond the visible duration. Keep the points the composer drew separate from the extra rows generated for CDP.
2. **Editor and rendering settings.** Store view ranges, graph grouping, scale references, ruler units, BPM, grid and sampling mode. Changing the view or moving the playback cursor is independent of the sound. Choosing a nonlinear distribution or changing nonlinear ramp sampling can alter the render.
3. **Audio results.** Preserve the source, rendered bytes, exact arguments, table files and engine messages as distinct objects. For a future patch, a kept take should identify the particular inputs and state that produced it.

## EXTEND ZIGZAG · first playable proposal

The standalone page embeds the CDP WASM engine. It opens in ordered-route mode with an empty source player. The marker sequence starts empty. Each waveform click in empty space adds a time marker at that source position. Source input supports PCM and float32 WAV. The waveform combines channel peaks, the spectrogram shows channel one, and the engine receives the original audio channels. Rendering starts on request.

```text
extend zigzag 1 infile outfile start end dur minzig [-ssplicelen] [-mmaxzig] [-rseed]
extend zigzag 2 infile outfile timefile [-ssplicelen]
```

| Argument | Module | Binding in this proposal |
|---|---|---|
| mode | Choice | Switch between Random turns (1) and Ordered route (2). Retain both sets of values. |
| infile | Source player | Independent cursor for audition. Click or drag on the waveform or spectrogram to edit the active mode. |
| outfile | Result player, Render record | Audition the actual render, inspect its length, save that WAV or inspect the command and streams. |
| start, end | Source interval | Drag A and B or enter source seconds. These bound the random turns inside the recording. |
| dur | Fixed number | Target output seconds. Report measured duration after rendering. Seconds and quarter-note beats share the same target duration. |
| minzig, -mmaxzig | Fixed number | Enter leg distances in seconds. Show feasible limits from the source and splice. |
| -rseed | Integer | Zero requests a fresh sequence. A positive seed can repeat a take on the same engine build. |
| timefile | Marker sequence, File or auxiliary table | Click open space to append. Drag a visit to move it. Insert at the audition cursor after the selected visit, reorder visits, edit numerically or import/export plain text. |
| -ssplicelen | Fixed number | A single splice field shows the effective length in ms. Editing it writes an explicit CLI option. |
| Nominal travel time | Derived readout | Sum absolute distances between listed visits before overlaps. The Result player reports the measured duration separately. |

**First design decision to test.** Two visits to the same source position are independent. Editing the later return leaves the earlier turn intact. The visit numbers give each occurrence a selectable identity even when markers coincide. Whether to add shared anchors is a musical editing question for the next review.

### A route is a sequence of visits

For `0.30  1.80  0.70  1.80`, the three legs are 1.50 s forward, 1.10 s backward and 1.10 s forward. The second and fourth visits share a source position. Distinct row selection or visit numbers let the composer edit either visit. The waveform answers **where**; the list answers **when in the sequence**. A derived traversal diagram can give time on the horizontal axis and source position on the vertical axis. Horizontal spacing then follows the distances. Consider named anchors referenced by several visits only after discussing whether moving one should move the others.

### Engine checks and their consequences

- Both the historical manual and the installed help give 25 ms as the default splice. The source constant is 15 ms. On a two-second, 48 kHz stereo file with route `0 .8 .2 1.6`, omission and `-s15` produced identical PCM within each engine; `-s25` produced a different render. Preserve that distinction in the interface and show the effective value when an option is omitted.
- The manual advises leg lengths greater than three splice lengths. The preprocessing code uses sample-rounded tests, ordinarily two splices plus roughly 1 ms, with specific end-of-file handling. At `-s25`, route `0 .8 .74 1.6` rendered on both engines: its 60 ms interior leg is shorter than 75 ms. Use the documented figure as guidance. Validate against the actual rule for a hard error. Consecutive legs in the same direction can be merged by the engine; preserve the authored list and surface the warning.
- With a two-second input, start 0.2, end 1.6, dur 4, minzig 0.1, maxzig 0.5 and seed 17, repeated renders within each installed engine matched. Native and WASM gave different output lengths. A seed is useful for repeating a take on the same build. Keep actual audio for cross-build recall.
- Mode 1 source intervals need positive usable width. In the generator a candidate step requires room **greater than** minzig. Test degenerate combinations before offering automatic preview or converting validators into templates.

References: [original manual](https://www.composersdesktop.com/docs/html/cgroextd.htm#ZIGZAG), [parameter declarations](https://github.com/ComposersDesktop/CDP8/blob/main/dev/cdp2k/parstruct.c), [defaults and bounds](https://github.com/ComposersDesktop/CDP8/blob/main/dev/cdp2k/tklib1.c), [splice constants](https://github.com/ComposersDesktop/CDP8/blob/main/dev/include/extdcon.h), [parameter consistency](https://github.com/ComposersDesktop/CDP8/blob/main/dev/extend/ap_extend.c), [route generation and preprocessing](https://github.com/ComposersDesktop/CDP8/blob/main/dev/extend/extprepro.c).

## MODIFY RADICAL 3 · SCRUB process review

**Status.** Implemented in the standalone Scrub.html prototype using the embedded CDP WASM engine. Its process address is `modify radical 3`. Native CDP and cdp-wasm 0.7.0 were tested with a two-second, mono, 48 kHz, 440 Hz tone. The native and WASM source trees inspected have identical `dev/modify/radical.c` blob IDs (`7b892db9f578bc0439ace9cb4b957855346ab74c`).

Each stroke starts near its slower reading speed, accelerates, then slows before the turn. At each output frame the engine advances a fractional position in the input and linearly interpolates the adjacent samples. It generates the speed profile from a 256-step half sine raised to 0.3, skews it, scales it in semitones and converts semitones to playback ratios. For each stroke it draws a low value from the bottom 15% of the specified semitone span and a high value from the top 15%. The two limits together may lie entirely below or above normal speed. Direction alternates independently of these limits. The code applies an amplitude fade at each stroke edge (nominally 100 ms, shortened for short strokes) and normally appends 256 silent frames. At 48 kHz that gap is 5.33 ms.

| Input | Module and interpretation |
|---|---|
| infile, outfile | Source player and Result player. Preserve actual audio when keeping a random take. |
| dur | Fixed number in output seconds. Repeated mode requests a minimum. Measure the rendered length and handle zero-frame output explicitly. |
| -l, -h | Two Fixed numbers in semitones. Both accept −96 to +96, with effective defaults −48 and +48. Always serialize the pair. Provide the corresponding speed ratios. |
| -s, -e | **Source interval** with two shaded outer zones. The early endpoint is drawn between zero and s, the late endpoint between e and EOF. Defaults are zero and EOF. This first editor keeps the early boundary at or before the late boundary. |
| -f | Boolean. Generate one forward stroke. The CLI still requires dur. For a single stroke the page supplies a duration allowance of ceil(source seconds / slowest speed ratio) + 1 second, capped at the engine limit. The Render record shows this value and the Result player reports the measured length. |
| Process documentation and render record | Reuse CDP help and Render record. The command accepts fixed scalars, with no breakpoint-file or seed argument. |

For teaching, try the same plucked phrase as a single stroke and as alternating strokes. Acceleration compresses attack spacing and raises partial frequencies. The backward pass reverses event order and the internal amplitude contour of each attack. The first prototype uses the original CDP address. Category design is deferred.

[Original manual](https://www.composersdesktop.com/docs/html/cgromody.htm#SCRUB) · [Stroke generation and sample reading](https://github.com/ComposersDesktop/CDP8/blob/main/dev/modify/radical.c#L1098-L1382) · [Curve and range constants](https://github.com/ComposersDesktop/CDP8/blob/main/dev/include/modicon.h#L133-L142) · [CLI flag declaration](https://github.com/ComposersDesktop/CDP8/blob/main/dev/cdp2k/parstruct.c#L1532) · [Input defaults](https://github.com/ComposersDesktop/CDP8/blob/main/dev/cdp2k/tklib1.c#L2328-L2333).

## Frontend bug report

| ID | Reproduction and symptom | Fix and verification |
|---|---|---|
| UI-001 · Render worker | Load a WAV and render either mode in the initial page. Safari reported `Worker error · Error: Script error.` The embedded engine uses `import.meta` and the page requested a classic worker. | Start the worker with `type: 'module'`. Safari produced WAV output in both modes. |
| UI-002 · Optional argument order | In mode 1, change splice to 50 ms, set max leg to 1.5 s and seed to 1. The frontend emitted `-m1.5 -r1 -s50`. CDP rejected `-s` as out of order. The previous test covered only the default splice. | Emit `-s50 -m1.5 -r1`. Safari rendered with all three flags. The command test also checks their order. |
| UI-003 · Initial marker sequence | Load the first WAV in mode 2. Four example markers appeared at 0%, 40%, 10% and 80% of its duration. | Start with an empty sequence. A visible instruction explains waveform clicks. The interface test loads a WAV, checks for zero markers, then places four through the waveform handler. |
| UI-004 · CDP help diverged | The first ZIGZAG page showed a short inline summary. A later revision supplied the original article but introduced a separate button, right alignment and sticky close control. The catalogue lacked a named help module. | Both builds now embed the original preset-row button and dialog from the same source. A regression check compares the generated controls. The ZIGZAG article includes the historical text, diagram and source link. |

These are frontend repairs. The two documentation entries below remain available for a future correction to CDP.

## CDP documentation discrepancy register

Keep the historical manual intact. Record discrepancies here, with the process/mode, quoted or paraphrased claim, source location, tested builds and a reproducible example. Distinguish an inaccurate description from a possible implementation defect. The project can later review and submit a group of corrections. Status for the following entries: verified locally, unsent.

### ZIGZAG-001 · Default splice

- **Documentation:** The online EXTEND ZIGZAG entry and local CLI usage say 25 ms.
- **Evidence:** ZIG_SPLICELEN is 15.0 in extdcon.h and is assigned as the ZIGZAG splice default in tklib1.c. Tested with the macOS executable from the CDP 8 installation and cdp-wasm 0.7.0. The native help identifies the extend program as Release 7.1 (2016).
- **Reproduce:** Use a non-silent two-second stereo WAV at 48 kHz. Put `0 .8 .2 1.6` in route.txt. Run `extend zigzag 2 in.wav omitted.wav route.txt`, then repeat with separate output names and explicit `-s15` and `-s25`. For the WASM CLI, prefix each command with `cdp`. Compare decoded sample data within each engine.
- **Observed:** Omitted and 15 ms outputs matched, including 132,240 frames. At 25 ms the output had 130,800 frames and different samples.
- **Suggested correction:** “Splice length in milliseconds. The default in this implementation is 15 ms.” Update the manual and CLI help together, after the maintainers confirm the intended default.

### ZIGZAG-002 · Minimum distance between user time points

- **Documentation:** Mode 2 presents a distance greater than three splice lengths as mandatory for each step.
- **Reproduce:** With the same input, put `0 .8 .74 1.6` in route.txt and run `extend zigzag 2 in.wav tight.wav route.txt -s25`. Repeat with the WASM CLI. The interior backward leg is 60 ms; three splice lengths would be 75 ms.
- **Observed:** Both engines completed the render (78,960 frames). In extprepro.c the ordinary test compares the sample distance with two splice lengths plus a sample-rounded 1 ms margin. There is separate logic for a route ending at the end of the file.
- **Suggested correction:** “For ordinary interior legs, the processor checks for two splice lengths plus a small safety interval (1 ms, rounded to samples). A route ending at the file boundary has a separate final-leg check.” Keep three splice lengths as practical guidance if the authors intended a conservative recommendation.

The same-seed difference between native and WASM is tracked in the engine checks above. It has separate status as a portability observation: the documented repeatability claim held on each tested build.

### SCRUB-001 · Lower and upper flags used individually

The CLI help and manual associate `-l` with the lower bound and `-h` with the upper bound. In the inspected build, `parstruct.c` declares the options in `hlse` order while `pnames.h` puts MINSPEED in numeric slot 1 and MAXSPEED in slot 2. The consistency check sorts the two values, which hides the reversal when both are supplied. On the two-second test tone, run `modify radical 3 tone.wav out.wav 90 -h48 -f`, then repeat with `-l-48` alone. The first produced 6,233 frames and the second 1,530,280 on both engines. Those are effectively constant +48 and −48 semitone traversals. Suggested upstream action: reconcile the declared option letters with the slots and test each option with its partner omitted. Frontend decision: write both bounds explicitly.

### SCRUB-002 · Single forward stroke and duration

The HTML usage omits `-f`. Native help describes one forward stroke and says it ignores duration. The loop does end after one stroke, but buffer allocation can still limit the output. Run `modify radical 3 tone.wav long.wav 8 -h0 -l0 -f`, then repeat with duration `0.5`. The first file contained 95,883 frames and the second contained zero on both tested engines. In the short-buffer branch, the rendering function can return before updating its caller’s output count. Suggested upstream action: document the forward flag, verify the early-return path, and test short duration values before promising duration independence. Frontend decision: retain the duration argument and inspect the resulting frame count.

## EXTEND branch audit · 24 November 2026

[CDP-EXTEND-audit.html](CDP-EXTEND-audit.html) inventories 31 entries in the CDP reference group and the MCHITER and MCHZIG counterparts. The report contains command forms, per-process bindings, source references, concrete test commands and Soundshaper 6.4.1 paths. The shipped Soundfile › EXTEND/SEGMENT menu includes SCRUB. Its older Soundshaper manual entry under Pitch remains a historical search alias.

This table records the initial branch audit. The REPETITIONS prototype below implements the first output-event and source-clock bindings. The remaining extensions await process-by-process review.

| Contract to extend | First cases and required editing behaviour |
|---|---|
| Type 1 curve · numeric | Select the correct clock for each parameter. DVDWIND uses source time. SORTER has distinct source and output clocks. ROTOR has an event-local envelope whose length determines event duration. |
| Source player, Marker sequence, Ordered list | Preserve freely ordered visits in a route. Provide different bindings for sorted cuts, peak points and positions inside gaps. Never add events when approximating an automation curve. |
| Output timeline, Ordered list, File or auxiliary table | Place output onsets in REPETITIONS. Extend a row with pitch and gain for SEQUENCE or bind a source interval and repetition rule for REPEATER. |
| Source player, Ordered list | Add an ordered bank of stable audio references. Regenerate CDP file numbers from the bank when serializing. Preserve the event-to-source association after reordering. |
| Choice, Integer, File or auxiliary table | Select a channel treatment in the parent editor. Use explicit timed sets of speakers only where the processor accepts them. |
| Result player, Render record | Retain all outputs of one invocation, including numbered audio and text sidecars. Resolve the filenames inside a generated mixfile when reusing a render. |

### REPETITIONS · first output-event editor

CDP Time domain › EXTEND › REPETITIONS. Soundshaper 6.4.1 Soundfile › REVERB/DELAY › REPETITIONS.

| Argument | Page binding |
|---|---|
| infile | Source player, WAV with its channel layout. The playback strip auditions the original file. |
| outfile | Result player and Render record. Audition from an onset plays the rendered mix from that time, including any overlapping tails. |
| timesfile | Output events. Begin with an empty list. Display seconds or quarter-note beats with a BPM and optional grid snapping. Write one start time in seconds per line, in ascending order. Distinct events must resolve to distinct input-rate frames. The rendered end is the last onset frame plus the source length. |
| level | Fixed number or Type 1 curve on **source time**, range 0–1. Editing a source envelope leaves output onsets in place. A change of source duration offers to fit the envelope or keep absolute seconds. A change of output span offers to move onsets proportionally or retain their times. |

**REPETITIONS-001 · Clarify the clock of the level envelope.** The manual describes a time-varying output level. The engine applies the envelope to the input samples before summing copies. Suggested wording: “Level is a gain from 0 to 1 applied to the source. Breakpoint times are measured in seconds from the beginning of the source. The same envelope is heard at every onset.” Status is unsent.

To reproduce, use 100 ms of constant amplitude 0.25 at 48 kHz. Set onset seconds to 0.05, 0.10 and 0.30. Set level points to (0, 0) and (0.10, 1). At output seconds 0.075, 0.125 and 0.325 the measured first-channel amplitudes are approximately 0.0625, 0.25 and 0.0625. The middle observation includes two copies. These values were checked against the macOS CLI and the embedded CDP-WASM worker. [CDP manual](https://www.composersdesktop.com/docs/html/cgroextd.htm#REPETITIONS) · [Engine implementation](https://github.com/ComposersDesktop/CDP8/blob/28bc42c72c1a7cb0fab933acd1c433be958a787b/dev/extend/iterate.c#L1419-L1534).

### SEQUENCE · time, transposition and gain per event

CDP Time domain › EXTEND › SEQUENCE. Soundshaper 6.4.1 Edit/Mix › EDIT › SINGLE-SOURCE SEQUENCER.

| Argument | Page binding |
|---|---|
| infile | Source player, waveform or spectrogram and source-time audition. Replacing a source changes each bar’s estimated length. |
| outfile | Result player, render record and WAV download. Audition from an event seeks in the rendered mix, including overlapping tails. |
| sequence-file | Output events and File or auxiliary table. Each score row contains output seconds, transposition relative to the source in semitones (−48 to +48), and a non-negative event gain. Gain can exceed 1. X places an attack, Y sets transposition. Horizontal length estimates the natural transposed duration. A drag preserves event identity. |
| attenuation | Fixed number, 0 to 1 inclusive. Multiplies every event’s own gain. |

**Time ordering belongs to the process.** SEQUENCE accepts several events at one output time, including equal-pitch unisons with different gains. Each graph attack and table row refers to one stable event ID. Clicking coincident attack heads cycles the selection. Seconds, fractional semitones and gain round-trip through a three-column CDP score. IDs and display preferences travel in the node preset. Table times and the CDP file always use seconds, including when the ruler displays quarter-note beats.

At constant sample rate the estimated event duration is the source duration multiplied by 2 raised to the power of (−semitones / 12). Measure the actual WAV for its final frame count. The editor defaults to a ±12-semitone view and permits the full CDP range. Mouse entry has one-cent resolution with optional semitone snapping. Direct numeric entry preserves finer values. Changing the time span can rescale onsets, and changing the pitch range can rescale pitches. These operations are independent.

The embedded WASM tests cover simultaneous unisons plus an octave, event gain above unity, overall attenuation, stereo output, a fractional transposition measured from a mono sine tone, score import, graph/table selection, time rescaling and preset recall. [CDP manual](https://www.composersdesktop.com/docs/html/cgroextd.htm#SEQUENCE) · [Score reader](https://github.com/ComposersDesktop/CDP8/blob/28bc42c72c1a7cb0fab933acd1c433be958a787b/dev/extend/ap_extend.c#L1418) · [Event renderer](https://github.com/ComposersDesktop/CDP8/blob/28bc42c72c1a7cb0fab933acd1c433be958a787b/dev/extend/iterate.c#L1539).

### SEQUENCE2 · ordered source bank and five-column score

CDP Time domain › EXTEND › SEQUENCE2. Soundshaper 6.4.1 Edit/Mix › EDIT › MULTI-SOURCE SEQUENCER.

| Argument | Page binding |
|---|---|
| infiles | Ordered source bank. Add at least two WAVs with matching sample rates and channel counts. Select one to audition and use for drawing. Edit its reference MIDI pitch, initially 60. Changing this reference retunes all events assigned to that slot. |
| outfile | Result player, WAV download and render record. The command log maps each numbered input to its filename and reference pitch at render time. |
| sequence-file header | Write one reference MIDI pitch for each input, in bank order. Both reference and target pitch accept fractional MIDI numbers from 0 to 127. |
| sequence-file rows | Output events and File or auxiliary table. Write source number, onset in output seconds, target MIDI pitch, linear gain and duration limit in seconds. Equal onsets are permitted. Target minus reference gives the transposition in semitones. Gain accepts non-negative values. Duration must exceed 0.002 s. Timeline clicks use the selected source palette button and default to full transposed length. Each event can take an explicit limit in seconds. Node presets preserve full-length intent. CDP text scores store the calculated numeric limit at export. Each bar shows the shorter of the limit and the natural transposed source duration. |
| attenuation | Fixed number from 0 to 1 applied to the mix. |
| -s | Fixed cutoff splice in milliseconds, 2 to 200, default 2. Applies when a duration limit cuts an event short. |

A CDP text score refers to the current bank by number. Load the intended sources in score order before importing a text score. A node preset preserves source identity across sessions. Relinking checks file content, including when two different WAVs share a filename. Explicit replacement keeps the slot and all assigned events. The embedded worker test compared WAV bytes before and after reversing two sources and obtained identical output. It also measured a fractional transposition, rendered three inputs and exercised stereo truncation. [CDP manual](https://www.composersdesktop.com/docs/html/cgroextd.htm#SEQUENCE2) · [Score reader](https://github.com/ComposersDesktop/CDP8/blob/28bc42c72c1a7cb0fab933acd1c433be958a787b/dev/extend/ap_extend.c) · [Event renderer and end splice](https://github.com/ComposersDesktop/CDP8/blob/28bc42c72c1a7cb0fab933acd1c433be958a787b/dev/extend/iterate.c).

### REPEATER · source regions with ordered repetition rules

CDP Time domain › EXTEND › REPEATER. Soundshaper Soundfile › EXTEND/SEGMENT › REPEATER. A score row holds source start, end, count and spacing. Count accepts zero or an integer of at least two. The minimum region length depends on sample rate and channel count because CDP reserves two splices. The player auditions the original interval. Rendering uses every row in score order. Mode 1 measures the interval between starts, mode 2 measures the gap after the preceding region, and mode 3 starts from the supplied interval and reduces it. Random delay and pitch, plus acceleration, warp and fade in mode 3, accept fixed values or source-time breakpoint pairs. Node presets and four-column region TXT are separate formats.

### EXTEND documentation discrepancies and engine observations

The examples below were checked with the installed macOS executables and cdp-wasm 0.7.0. The audit gives the full arguments and auxiliary-file contents. Status is unsent.

| Entry | Reproduction and proposed correction |
|---|---|
| ITERLINE and ITERLINEF | Run mode 1 with a two-point time/semitone file. ITERLINE rejects the printed lettered arguments beginning with -d. Both commands rendered with duration followed by six positional arguments (delay, rand, pshift, ampcut, gain, seed). ITERLINEF also needs 25 ordered input sounds before the output. Print the full forms. |
| MADRID 2 | With two inputs and a sequence containing 1 2 1, place the sequence before the output as printed. The program tries to read the output as sequence data. The working order is inputs, output, sequence, parameters. |
| PULSER MULTI 3 | The documented two-source form without space data failed. Both engines rendered after inserting 0 for the space argument immediately after the output name. Add the selector to the synopsis. |
| TESSELATE | Add -f1 to the working two-source case. Both engines reject the flag. Document its availability by build. |
| REPEATER zero interval, modes 1 and 3 | Native CDP reproduces “segment buffer too short” on the audit WAV with row `0.1 0.3 3 0` (mode 3 uses `2 .66 .33`). The allocator uses a literal zero interval while playback substitutes the region length. Resolve the sentinel before estimating the overlap buffer upstream. The editor now writes the interval in seconds from the difference of the rounded boundary frames for both modes. A zero gap remains zero in mode 2. Presets retain the automatic interval after trimming. Delete all regions clears the ordered score. |
| REPEATER mode 3 spacing | The HTML manual describes column four as ineffective. The C renderer reads it into the initial delay before applying acceleration. In the embedded WASM render of the audit fixture i1.wav, row `0.1 0.3 3 0.3` with accel 2, warp 0.66 and fade 0.33 produced 1.385 s. Changing only the last column to 0.1 produced 1.100 s. Document it as the initial onset interval. |
| REPEATER | Add -s1 to the working mode-1 case. Both engines reject the flag. Reconcile the seed option with the parser. |
| SHIFTER | The working mode-2 form includes an output name before the cycle file and target duration after cycle duration. The HTML and CLI synopses each omit a different field. Restore both. |
| SEQUENCE2 | Both engines accept -s10 in the two-source fixture. Add the optional cutoff splice in milliseconds to the HTML synopsis. |
| SEQUENCE2 event gain | A five-column row with gain 1.5 rendered in both engines. The HTML manual specifies a range of 0–1. Document the accepted non-negative gain and the role of overall attenuation. |
| SEQUENCE2 stereo end splice (engine defect) | Use two matching stereo WAVs at 48 kHz. Give the first at least 0.25 s of constant +4096 on both channels (16-bit PCM). Use header `60 60`, row `1 0 60 1 0.04`, attenuation 1 and the default 2 ms splice. The last stereo frame is approximately (−4053, −4096) in the native render. The WASM test also finds a negative tail. In `do_endsplice` the gain advances for each interleaved sample. Advance it once per frame and apply the same value to all channels, then test both stereo and mono truncation. |
| SEQUENCE2 output filename (CLI integration) | With two inputs, a plain output filename renders. Prefixing the output with `-f` in this position leads to an input-count failure on the tested build. The page emits a plain output filename and records that exact command. |
| Native engine observations | ENVSPEAK modes 23/24 failed on the cut-list fixture while WASM returned audio. Native MCHITER intermittently reported insufficient level with the same settings. Keep render status and outputs tied to the exact engine build. |

## Archive · process-specific implementation notes

### HOVER parameter map

| CLI argument | Module and representation | Link to the source or another control | Main code to inspect |
|---|---|---|---|
| infile | Source file, waveform/spectrogram, source transport | Mono WAV. Both views share source seconds. Playback uses its own scrub strip. A click in the display edits the Type 2 parameter at the output cursor. | parseWave, wave, spectralImage, marker, displayPlayhead |
| outfile | Rendered audio, waveform, player, download | The player and download share the same rendered WAV. Editing marks the previous render as stale. | output, emptyOutput, render and download handlers |
| loc | Type 2 curve · source point | X is output seconds; Y is source seconds. Source clicks and vertical graph edits write the same parameter. The marker shows its value while scrubbing. Replacing a source can scale all location values proportionally. | params, pointParameter, setPoint, marker, resolveSource |
| frq | Type 3 curve · source span | X is output seconds; Y is Hz. HOVER projects frequency onto the waveform as a nominal read width in source seconds. For stationary motion the width is approximately 1/(2 × frq), centred near loc and limited by file edges. Drift, splice overlap and random variation affect the actual traversal. | spanParameter, wave, spliceLimit |
| frqrand, locrand | Type 1 curves · ordinary numeric automation | X is output seconds; Y is a dimensionless amount from 0 to 1. Their editable values use the same curve machinery as Types 2 and 3. The engine applies the random draws. | params, setupAxis, setPoint, enginePoints |
| splice | Fixed numeric field · ms | Allowed interval 0–100 ms, further limited by sample rate, source length and highest active frequency. Show the usable maximum and offer an explicit correction. | spliceLimit, sync |
| dur | Duration field · seconds or beats plus BPM | The output ruler is independent of input length. On duration changes, preserve absolute breakpoint times or rescale all times, including suspended automation. | timing, commitDuration |

### When HOVER reads the controls

HOVER reads the four active breakpoint tables at output time zero, rounds the nominal traversal to samples, then schedules the next lookup. In the loop it reads one traversal ahead. The breakpoint reader linearly interpolates the surrounding table entries at that particular output time. The algorithm reuses those control values while copying the forward and backward sections. A future location can affect the current turn because HOVER computes the forward/backward split using both the current and next start positions.

For sample rate R, actual scheduled traversal length N and splice length S in samples, the next lookup is (N − S)/R seconds later. Away from boundaries, with random variation off, N is approximately round(R/frq). With frequency randomisation on, the engine perturbs traversal length before scheduling. Length limits and source edges can also affect the timing. The number of rows in a text file does not set this clock.

**Verified case.** At 48 kHz, 10 Hz, a fixed source location, zero randomisation and a 2 ms splice, the first lookup after zero occurs at 98 ms. A table rising to 30 Hz at 50 ms and returning to 10 Hz by 90 ms produced the same audio samples as a flat 10 Hz table, separately on native CDP and cdp-wasm 0.7.0. Extending the 30 Hz value through 98 ms changed the audio in both builds.

**Granularity.** Use the grid for deliberate musical timing, or adaptive subdivision to approximate the numerical shape of a nonlinear ramp. Extra rows can improve the value interpolated *at* a lookup. They cannot force an extra lookup. A brief excursion can be missed altogether. For deterministic analysis, computing actual lookup times requires stepping forward from the start with the same rounding, overlap and limits as HOVER. A single fixed update rate would misrepresent the process.

Code references: [HOVER initialization and scheduling](https://github.com/ComposersDesktop/CDP8/blob/28bc42c72c1a7cb0fab933acd1c433be958a787b/dev/standalone/hover.c#L1167-L1259), [look-ahead and forward/backward split](https://github.com/ComposersDesktop/CDP8/blob/28bc42c72c1a7cb0fab933acd1c433be958a787b/dev/standalone/hover.c#L1292-L1332), [breakpoint interpolation](https://github.com/ComposersDesktop/CDP8/blob/28bc42c72c1a7cb0fab933acd1c433be958a787b/dev/cdp2k/tklib3.c#L554-L606), [WASM source fork](https://github.com/cdp-wasm-suite/CDP8/blob/integration/dev/standalone/hover.c). The native and WASM forks inspected had identical Git blob IDs for both source files.

### Theme readiness of the archived implementation

The stylesheet has a partial palette in :root and forces a light colour scheme. Several control surfaces, the canvas grid, waveform, markers, spectrogram colours and four parameter traces use literal colours. A dark-mode implementation should centralize these under named colour roles shared by CSS and the canvas renderer. On a theme change, refresh trace colours, invalidate colour-dependent cached spectrogram images and repaint. Keep peak data, control points, presets, audio and the engine intact. Check the active and dimmed curves together in both themes. A theme is an application preference and need not travel with a process preset.

