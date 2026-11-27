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
| RTX IterlineF | `RTXIterlineF.html` | One WAV; 25 transpositions made with CDP MODIFY SPEED 2 (−12 to +12 semitones, varispeed), then ITERLINEF | Same editor as IterlineF, with the transposition set generated from one source |
| RTX EnvSpeak | `RTXEnvSpeak.html` | Mono or multichannel WAV to float32 WAV, modes 5, 6, 8, 9 and their cut-list forms | Clean **Segment boundaries** and **Per-segment curve reading** without the fault layer. Runs ENVSPEAK once per distinct set of fixed values and stitches each syllable from its run at CDP's own join points (found with a position-code channel). Avoids ENVSPEAK-001 and ENVSPEAK-002. Identical to one CDP run when values are constant. Accepts CDP EnvSpeak presets for these modes. |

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
| **File or auxiliary table** | Asset, numeric table or plain-text field with a named engine file. The plain-text variant accepts pasted or loaded CDP text, saves it as TXT and includes it in presets. It shares TXT controls with the Sequence2 score editor. A page can mount several keyed text files, each with its own mode or enable condition. |
| **Segment boundaries** | Segments of the source shown as numbered bands on the waveform. Detected boundaries come from a JS port of the engine's own detection and must match it sample for sample; they recompute when their parameters change. A cut list is edited directly: click adds, drag moves, Shift-click removes the nearest. Dragging a detected boundary converts the detection into a cut list. First implemented in EnvSpeak (source: `modules/envspeak/segment-editor.js`). |
| **Per-segment curve reading** | For engines that read a curve once per segment. The timeline grid offers the segments as a grid; with Snap on, a point lands on the segment's read time. Each lane shows a bar per segment with the value the engine will use, rounded for integer parameters. The module is engine-neutral (value read at the segment end); engine-specific read times or faults go in a separate layer. First implemented in EnvSpeak. |
| **Monophonic roll** (option of a Type 1 curve on a pitch lane) | A pitch lane in MIDI or semitones drawn as notes. A roll point starts a pitch that holds until the next point. Drag across the lane to draw a note over that span; drag a note's start to move it; Snap rounds to whole semitones. For CDP each change becomes a step inside one sample frame: by default equal cubic pieces with flat ends, on ITERLINE pages (`rollStyle: 'frame-step'`) a two-point step a quarter frame either side of the frame boundary. Used on the pitch lanes of ITERLINE, ITERLINEF and PULSER, on both ROTOR pitch lanes (minp, maxp), and on the frq lane of FILTER VARIABLE, where a definition's `rollLookupRate` puts each step at CDP's 128-sample coefficient block. |
| **Glissando curve** | A Type 1 pitch lane with two Bézier handles per segment in time and pitch. Alt/Option-click selects the segment. Normal drags prefer the nearest pitch point. Shift-drag gives an overlapping handle priority. Pitch snapping is independent of the time grid. Adaptive sampling writes native breakpoints in the parameter’s units and keeps sampled rows out of the preset. |
| **Click onset table** | An ordered list of click times in output seconds, with numeric editing, add, remove, clear and native TXT import/export. The process supplies the accepted bounds and minimum spacing. Used by CLICKNEW. |
| **Event envelope** | One breakpoint envelope applied to every event, on the event's own clock. It has no output or source time reference, so it is not a Type 1 curve. Time–level pairs: first time 0, times rising, level 0–1, at least two points. The last time sets the length of every event (editor limit 0.001–60 s). Click adds a point and drag moves it; the first and last points keep their times. Numeric time and level for the selected point, delete, and an event-length field that rescales all times. Starting shapes: pluck, bell, swell, even with short fades. Text save and load follow the parser in rotor.c. Written as the `env` file; its length feeds Event prediction. First implemented in ROTOR. REPETITIONS' level envelope also restarts at each onset but is a Type 1 curve on the source clock. |
| **Wave-table cycle** | The source used as one cycle of a wave table. ROTOR reads the whole input file as a single cycle. The display shows two consecutive cycles as the engine reads them: dovetails applied and the zero sample appended at the wrap. A readout gives the table length and the playback ratio at the current pitches. Built-in cycles: sine, triangle, sawtooth, square, pulse 1:4 (2048 frames at 48 kHz). Editor extension, marked as such on the page: drag on the source or enter start frame and length to send only that region as the table, optionally snapped to rising zero crossings; the page writes it as a float WAV. The preset stores the region. First implemented in ROTOR. |
| **Focus stream table** | One row per stream, holding its beats per cycle (2–32767, distinct integers, at least two rows). Rows stay sorted fewest beats first, as CDP sorts them, so in a mode with one source per stream each source stays with its count. Each row shows its speaker assignment; in mode 2 it also holds a source (load WAV, built-in tap, audition). Add and remove rows (not below two); cycles text import and export (the `cycles` file). Presets store the counts only. Two linked views use Event prediction: a beat map (beats per stream over the whole output, focus bands for linger and transit, skipped and dropped beats marked ×, zoom to one focus, 4 cycles or 1 cycle) and a placement view (beat positions in one cycle for a chosen focus, on the subdiv grid). First implemented in SHIFTER. |
| **Event prediction** | A read-only view of the events the engine will write, computed by a JS port of the engine's schedule that matches the engine sample for sample. It recomputes when any control changes, states what it cannot predict (unseeded random order, an event cap), and the page uses the same model to block inputs that would hang the engine or corrupt the file. ROTOR: time against MIDI pitch, events coloured by set, set starts on every curve lane, predicted events on the pitch lanes, dur against the actual end, events cut short or not heard, stereo pan strip. SHIFTER: the beat map and placement view of the Focus stream table; random order (-r) is not predicted. Seeded event lanes (RTX CERACU) show the schedule of the page's own renderer. |
| **Speaker sets** | Output speakers for a process that reads spacedata. Three forms: 0 (mono or stereo by width), one fixed set of speakers 1–8 written inline (for example 1357), or timed sets written as a table, each row a time followed by its speakers, times starting at 0 and rising. Each set needs at least one speaker. One checkbox per speaker; add and remove timed sets. First implemented in PULSER and PULSER MULTI mode 3. |
| **Transposition set** | 25 input slots, one per semitone from −12 to +12; slot 13 is the reference. The engine takes the file nearest the transposition line (rounded to the semitone) and transposes it by the remainder. Inputs are written /in1.wav … /in25.wav. A built-in test set holds a plucked harmonic tone at 25 semitone steps around 220 Hz. The RTX variant (`generate`) takes one source and makes the 25 files with CDP MODIFY SPEED mode 2 (varispeed); file 13 is the source. First implemented in ITERLINEF and RTX ITERLINEF. |
| **Result file set** | A render that writes several files. The page lists them, plays the chosen WAV in the Result player and offers the others for download. SHRINK modes 5–6 also build a full mix from the engine's mixfile, list it first, and offer every file as one ZIP. ENVSPEAK modes 10 and 22 list one file per syllable. NEWSCALES lists one WAV per note in numeric filename order. |
| **Cycle phase editor** | Entry of each bank source within one cycle and its reunion after N drifting periods, with output channel count and routing type. See *Archive · TESSELATE · Cycle phase editor*. First implemented in TESSELATE. |
| **Filter-bank table** | Rows of filter pitch and level written as the CDP filter-bank datafile: one `pitch level` pair per line, pitch in Hz or MIDI by mode, level as gain (0.001–10000) or dB (`-6dB`, −60 to +80 dB), comment lines starting with `;` kept on lines of their own (CDP rejects a comment after the values). Numeric entry, add, remove, sort by pitch, text load and save. A plot shows the bands on a logarithmic frequency axis over the source spectrum: click selects, drag moves pitch and level, Shift-click adds, optional semitone snap. A Chord view shows the same rows as notes. A readout line gives the note, cents, exact frequency, MIDI value and level of the selected band, of the band being dragged, or of the pointer position. Switching between the Hz and MIDI modes converts the pitches so each band keeps its frequency. The preset stores the rows (`filterBank`). Limits from `special.c` and `tklib1.c`: 0.1 Hz to nyquist, or −76.23 to 127 MIDI. First implemented in FILTER USERBANK (`CDP.modules.filterBank`). |
| **Chord view** | Simultaneous notes, each with a pitch and a level, in a vertical piano-roll view: pitch upward on a MIDI scale with a keyboard at the left, level (dB, −60 to +30) as the bar length. Drag a note to change pitch and level; Shift-click adds one. Pitch is free (microtonal, fractional MIDI) or snapped to semitones. The pitch view zooms between 6 semitones and the full pitch range the process allows (low and high fields, Zoom in, Zoom out, Fit notes, Ctrl/⌘ + wheel, Alt + wheel to move); notes outside the view show as arrows at the edge. Each note is labelled with its name, cents and frequency; the owner's readout line shows exact values while dragging or hovering. A view on another module's rows, not a CDP datafile of its own. First used in FILTER USERBANK (`CDP.chordView`, inside the Filter-bank table); meant for later chord or bank data. |
| **Filter bank preview** | The bands a process computes from its own parameters (FILTER BANK and BANKFRQS: harmonic, odd-harmonic, subharmonic, offset or equal-step series), shown read-only with the views of the Filter-bank table: the frequency plot over the source spectrum with the bank response when the process filters (drawn as a shape when the process rescales its output), a read-only Chord view, and the frequency list as CDP prints it (six decimals). CDP's own errors (too many or too few filters) appear before rendering. Optional draggable lines for frequency fields such as lofrq and hifrq, with snap to semitones on or off. First implemented in FILTER BANK. |
| **Text result** | The render result of a process that writes a text file instead of a sound (FILTER BANKFRQS). The page shows the file CDP wrote and offers it for download; for a frequency list it also offers the same list as a USERBANK datafile (level 1 per line). The same module previews converted numeric text and prepared desktop render scripts. First implemented in FILTER BANKFRQS. |
| **Filter response plot** | Read-only magnitude response of the current filter settings, drawn over the source spectrum (average of the file, or one 4096-sample frame at the timeline cursor; click the source waveform to move the cursor). Computed from the same equations as the engine (for a filter bank: two-pole resonators from `get_coeffs2()` and `filtering()`, squared with double filtering), at the timeline cursor for time-varying settings. The overall gain is left out of the curve and stated in the caption: it is applied after the filter, as a make-up for lost or added energy. The level axis zooms (top and bottom fields, Ctrl/⌘ + wheel around the pointer, Alt + wheel to move; span 6 to 240 dB within +100 to −140 dB). Verified against white-noise renders in `library/tests/render.js` (within 0.05 dB at the tested frequencies). It does not show CDP's gain reduction on overflow. First implemented in FILTER USERBANK, inside the Filter-bank table. |
| **Engine-fault layer** | A separate, removable object (for EnvSpeak `ENGINE_FAULTS`) that adapts a clean module to a known engine fault so the page shows what the engine will actually do. Every rule carries its register ID (for example ENVSPEAK-001) in the source and in the page's engine notes. The clean module stays reusable; an RTX page or a fixed engine runs it with the layer set to null. |
| **Derived readout** | A value computed from the current controls or measured from a render. Identify estimates and measured results. |
| **Process preset** | Versioned node with a process ID, authored parameters and source reference. Suitable for inclusion in a larger patch document. |
| **Render record** | Exact command arguments, auxiliary tables and captured stdout/stderr, associated with a render attempt. |

## Using a module in a definition

Check this list before you build a parameter editor. Reuse a module from `cdp-lib.js` where one fits; a module marked *process-specific* lives in a definition and must move into `cdp-lib.js` (with the same name) before a second page uses it. A new module goes into the Named modules table above, this list and the interface module map in the same pull request.

A definition is `CDP.process({...})` in `library/defs/<key>.js`. Parameters (`params`) become fields or curves; entries in `modules` are mounted in the editing area as `{use: '<name>', ...options}` and are read by the page as `CDP.page.module('<name>')`. A module that writes a CDP datafile appears in `argv` as `'@module:<name>'`.

| Module | Where it lives | How a definition uses it | Used by |
|---|---|---|---|
| **Process paths** | `cdp-lib.js` shell | `paths: {cdp: 'Time domain › FILTER › USERBANK', soundshaper: '…', command: 'filter userbank'}` | every page (page shell) |
| **CDP help** | `cdp-lib.js` shell | `manual: 'userbank'` and a page script `cdp-lib/manual/userbank.js` (FILTER pages: `tools/manual-filter.py`) | every page (page shell) |
| **Source player** | `cdp-lib.js` shell | Present by default. `input: 'bank'` for several sources, `input: 'none'` for an audio generator, `sourceless(mode)` when only selected modes provide their own sources (Shifter mode 2), `mono: true` to require mono | every page (page shell) |
| **Source kept regions** | `defs/dvdwind.js` (`keptClips`, process-specific) | `modules: [{use: 'keptClips'}]`; move it to `cdp-lib.js` before a second page needs it | DVDWind |
| **Result player** | `cdp-lib.js` shell | Present on pages that render audio; `output: '-f'` names the output flag where CDP needs one | every page (page shell) |
| **Type 1 curve · numeric** | `cdp-lib.js` (`CDP.curveEditor`) | `{id: 'q', native: 'Q', type: 'curve', desc: 'Filter Q', range: [.001, 10000], init: 20, view: [1, 200]}`; add `timeline: {sourceClock: true}` for source time | Doublets (segdur, source clock), Drunk, DVDWind (source clock), EnvSpeak (source clock), Freeze, Hover (frqrand, locrand), Hover2 (frqrand, locrand), Iterate, Iterline, IterlineF, Madrid, Motor, Pulser, PulserMulti, Repeater (typed, no graph), Repetitions (level, source clock), Rotor, RTX EnvSpeak (source clock), RTX IterlineF, SFEcho, Sorter (esiz on source clock, opch on output clock), Stutter, Userbank (Q, source clock), Variable (acuity, frq, source clock), Wave (frequency and amplitude, output clock), Impulse, Multiosc, Newsynth, PulserSynth, RTX Pulser Synth, Spectra, Synfilt, Synspline, TsOscil, TsTrace |
| **Repetition stream table** | `defs/rtxceracu.js` (`ceracu`, process-specific) | `modules: [{use: 'ceracu'}]` | RTX Ceracu, RTX Ceracu 2 |
| **Seeded event lanes** | `defs/rtxceracu.js` (`ceracu`, process-specific) | Part of the `ceracu` module | RTX Ceracu, RTX Ceracu 2 |
| **Output events** | `CDP.score` in `cdp-lib.js`; `defs/repetitions.js`, `defs/sequence.js` (process-specific) | `CDP.score({key: 'sequence2', score: {…}})` for a full score page; otherwise `modules: [{use: 'sequenceEditor'}]` | Repetitions, Sequence (pitch and gain), Sequence2 (slot, pitch, gain) |
| **Duration handle** | `CDP.score` in `cdp-lib.js`; `defs/sequence.js` | Part of the score editor | Sequence (read-only), Sequence2 |
| **Source regions** | `defs/repeater.js` (`repeaterRegions`, process-specific) | `modules: [{use: 'repeaterRegions'}]` | Repeater |
| **Ordered source bank** | `cdp-lib.js` shell (`input: 'bank'`), `CDP.score` | `input: 'bank'`; read the slots as `ctx.bank` in hooks | Madrid, Motor (modes 3, 6, 9), PulserMulti, Sequence2, Tesselate |
| **Type 2 curve · source point** | `cdp-lib.js` (curve editor + source player) | `timeline: {…, sourceLocation: 'loc'}` with `{id: 'loc', type: 'curve', unit: 's', …}` | Drunk (loc), Hover (loc), Hover2 (loc) |
| **Type 3 curve · source span** | `cdp-lib.js` (`sourceWindow`, `hoverWindow`) | `modules: [{use: 'sourceWindow', loc: 'loc', radius: 'ambitus'}]` or `[{use: 'hoverWindow', loc: 'loc', frq: 'frq'}]` | Drunk (ambitus around loc), Hover (frq as read width), Hover2 (frq as read width) |
| **Output timeline** | `cdp-lib.js` (curve editor) | `timeline: {native: 'dur', desc: 'Output duration', unit: 's', range: [.02, 32767], init: 4}` | Drunk, Freeze, Hover, Hover2, Iterate, Iterline, IterlineF, Madrid, Motor, Pulser, PulserMulti, Repetitions, Rotor, RTX IterlineF, Sequence, Sequence2, SFEcho, Sorter (second timeline for opch), Stutter, ZigZag (mode 2), Wave, Impulse, Multiosc, Newsynth, PulserSynth, RTX Pulser Synth, Spectra, Synfilt, Synspline, TsOscil, TsTrace |
| **Fixed number** | `cdp-lib.js` | `{id: 'tail', native: 'tail', flag: '-t', type: 'number', desc: 'Decay tail', unit: 's', range: [0, 20], init: 1}`; `common: 'gain'` places it in Common settings | Baktobak, Bounce, Ceracu, Drunk, EnvSpeak, Freeze, Hover, Iterate, Iterline, IterlineF, Loop, Motor, Pulser, PulserMulti, Rotor, RTX Ceracu, RTX Ceracu 2, RTX EnvSpeak, RTX IterlineF, Scramble, Scrub, Sequence, SFEcho, Shifter, Shrink, Sorter, Stutter, Tesselate, ZigZag, Userbank, Variable, Chord, Multiosc, Multisynth, Newsynth, PulserSynth, RTX Pulser Synth, Spectra, Synfilt, Tsconvert, TsOscil, TsTrace |
| **Integer** | `cdp-lib.js` | `{id: 'count', native: 'count', type: 'integer', desc: 'Bounces', range: [1, 100], init: 8}` | Bounce, Ceracu, Doublets, Drunk, EnvSpeak, Freeze, Iterate, Iterline, IterlineF, Loop, Madrid, Motor, Pulser, PulserMulti, Rotor, RTX Ceracu, RTX Ceracu 2, RTX EnvSpeak, RTX IterlineF, Scramble, Shifter, Sorter, Stutter, ZigZag, Chord, Impulse, Multisynth, Newsynth, PulserSynth, RTX Pulser Synth, Synfilt, Synspline |
| **Choice** | `cdp-lib.js` | Modes: `modes: [{label: 'Pitches in Hz'}, {label: 'Pitches as MIDI values'}]`. Options: `{id: 'order', type: 'choice', options: ['In bank order', 'Random (-r)'], args: ['', '-r'], init: 0}` | Drunk (modes), EnvSpeak (25 modes), Freeze (modes), Iterate (modes), Iterline (modes), IterlineF (modes), Loop (modes), Madrid (modes, order), Motor (9 modes), Pulser (modes), PulserMulti (modes), Repeater (modes), Rotor (modes), RTX Ceracu (layout), RTX Ceracu 2 (layout), RTX EnvSpeak (25 modes), RTX IterlineF (modes), Scramble (modes), Shifter (modes, subdiv, order), Shrink (6 modes), Sorter (modes, opch, pch), Tesselate (routing type), ZigZag (modes), Userbank (Hz or MIDI), Variable (4 modes), Chord, Impulse, Multiosc, Newscales, Newsynth, PulserSynth, RTX Pulser Synth, Synfilt |
| **Boolean** | `cdp-lib.js` | `{id: 'double', flag: '-d', type: 'switch', desc: 'Double filtering'}` | Bounce, Ceracu, Doublets, EnvSpeak, Hover2, Iterate, Iterline, IterlineF, Loop, Madrid, Motor, PulserMulti, Rotor, RTX EnvSpeak, RTX IterlineF, Scramble, Scrub, Shifter, Shrink, Sorter, Stutter, Userbank, Chord, Multisynth, Newsynth, Spectra, Synfilt, Synspline, Tsconvert, TsOscil, TsTrace |
| **Ordered list** | `cdp-lib.js` (`sourceSequence`); `defs/ceracu.js`, `defs/zigzag.js` (process-specific) | `modules: [{use: 'sourceSequence', modes: [2], file: '/sequence.txt', label: '…', init: '1 2'}]` | Ceracu (cycle counts), Madrid (source sequence, mode 2), ZigZag (route, mode 2) |
| **Source interval** | `cdp-lib.js` (`markers`) | `markers: [{id: 'start', get: s => s.start, set: (s, t) => { s.start = t; }, scale: (s, k) => { s.start *= k; }}]` | Baktobak (join, one handle), Freeze (start, end), Loop (start, span end), Scrub (early, late), Shrink (centre, mode 4, one handle), ZigZag (start, end, mode 1) |
| **Marker sequence** | `defs/zigzag.js` (`zigzagRoute`, process-specific) | `modules: [{use: 'zigzagRoute'}]` | ZigZag (mode 2) |
| **File or auxiliary table** | `cdp-lib.js` (module `argument(tables)` or `CDP.modules.textFile`) | A module writes `tables['/bank.txt'] = text` in `argument()` and returns the name; put `'@module:filterBank'` in `argv`. For raw text use `modules: [{use: 'textFile', file: '/clickfile.txt', label: 'Click score (clickfile, numbered lines from 1)', init: '1 1=120 4:4 1'}]` and `argv: ['@module:textFile', …]`. With `key: 'score'`, use `'@module:score'` and the preset stores `score` | Ceracu (counts), Clicks (plain-text clickfile), Doublets (segdur from markers), EnvSpeak (cut list), Madrid (seqfile), Motor (cuts), Pulser (spacedata), PulserMulti (spacedata), Repeater (datafile), Repetitions (timesfile), Rotor (env), RTX EnvSpeak (cut list), Sequence (score), Sequence2 (score), Shifter (cycles), Shrink (peaktimes), Stutter (cuts), Tesselate (datafile), ZigZag (timefile), Userbank (datafile), Chord, Multisynth, Newscales, Newsynth, PulserSynth, RTX Pulser Synth, Synfilt, Tsconvert, TsOscil, TsTrace |
| **Segment boundaries** | `cdp-lib.js` (`sourceCuts`, `syllables`) | `modules: [{use: 'sourceCuts', modes: [1], file: '/data.txt', gap: .016, inclusive: true, label: '…'}]` | Doublets (segment starts), EnvSpeak (detected or cut list), Motor (source cuts, modes 2, 5, 8), RTX EnvSpeak (detected or cut list), Shrink (peak positions, mode 6), Sorter (predicted cuts, display only), Stutter (source cuts) |
| **Per-segment curve reading** | `cdp-lib.js` (`syllables`) | `modules: [{use: 'syllables', faults: ENVSPEAK_FAULTS}]` with `timeline: {sourceClock: true, snap: true}` | EnvSpeak, RTX EnvSpeak |
| **Monophonic roll** | `cdp-lib.js` (curve editor) | Add `pitch: 'midi'` `pitch: 'st'`, or `pitch: 'hz'` to a curve param: `{id: 'pitch', type: 'curve', unit: 'MIDI', range: [24, 96], init: 60, pitch: 'midi'}`. A generator supplies `rollLookupRate(ctx)` for the native breakpoint reader. | Iterline (pitch, st), IterlineF (pitch, st), Pulser (pitch, MIDI), PulserMulti (pitch, MIDI), Rotor (minp and maxp, MIDI), RTX IterlineF (pitch, st), Wave (frequency in Hz), Impulse, Multiosc, Newsynth, PulserSynth, RTX Pulser Synth, Spectra, Synfilt, Synspline, Variable (frq in Hz, step at 128-sample blocks) |
| **Glissando curve** | `cdp-lib.js` (`CDP.curveEditor`) | Add `glissando: true` to a Type 1 pitch parameter, for example `{id: 'freq', native: 'freq', type: 'curve', desc: 'Oscillator frequency', unit: 'Hz', range: [.1, 22000], init: 440, pitch: 'hz', glissando: true}`. Add `'freq'` to `argv`. | Wave (frequency), Impulse, Multiosc, Newsynth, PulserSynth, RTX Pulser Synth, Spectra, Synfilt, Synspline, Variable (frq) |
| **Click onset table** | `defs/clicknew.js` (`clickOnsets`, process-specific) | `modules: [{use: 'clickOnsets'}]`, `argv: ['@module:clickOnsets', 'sr']`. The preset stores `clickOnsets` in seconds. | Clicknew |
| **Event envelope** | `defs/rotor.js` (`rotorTable`, process-specific) | `modules: [{use: 'rotorTable'}]` | Rotor (env) |
| **Wave-table cycle** | `defs/rotor.js` (`rotorTable`, process-specific) | Part of the `rotorTable` module | Rotor (infile) |
| **Focus stream table** | `defs/shifter.js` (`shifterStreams`, process-specific) | `modules: [{use: 'shifterStreams'}]` | Shifter (cycles) |
| **Event prediction** | `defs/rotor.js`, `defs/shifter.js` (process-specific) | Inside `rotorTable` and `shifterStreams`; each needs its own port of the engine schedule | Rotor (predicted events), Shifter (beat map, placement) |
| **Speaker sets** | `cdp-lib.js` (`speakerSets`) | `modules: [{use: 'speakerSets', modes: [3], choices: ['Mono / stereo by width', 'Fixed eight-channel set', 'Timed eight-channel sets']}]` | Pulser (mode 3), PulserMulti (mode 3) |
| **Transposition set** | `cdp-lib.js` (`transpositionSet`) | `modules: [{use: 'transpositionSet'}]` | IterlineF (25 WAVs), RTX IterlineF (generated from one WAV) |
| **Result file set** | `cdp-lib.js` (`syllables`, `numberedWavs`); `defs/shrink.js` (`shrinkFiles`) | `modules: [{use: 'shrinkFiles'}]`; EnvSpeak gets it from `syllables`. Use `modules: [{use: 'numberedWavs'}]` for numbered WAVs | EnvSpeak (modes 10, 22), RTX EnvSpeak (modes 10, 22), Shrink (modes 5–6, full mix, ZIP), Newscales |
| **Cycle phase editor** | `defs/tesselate.js` (`tesselatePhase`, process-specific) | `modules: [{use: 'tesselatePhase'}]` | Tesselate |
| **Filter-bank table** | `cdp-lib.js` (`CDP.modules.filterBank`) | `modules: [{use: 'filterBank', file: '/bank.txt', midiModes: [2], q: 'q', gain: 'gain', double: 'double', label: '…'}]`, `argv: ['@module:filterBank', 'q', 'gain', …]` | Userbank (datafile) |
| **Chord view** | `cdp-lib.js` (`CDP.chordView(adapter)`) | Not a def entry: a module builds it over its own rows. `const v = CDP.chordView({id: 'xNotes', readOnly (optional), notes, selected, select, set, add, done, snap, pitchRange, label, describe, readout})`; put `v.html()` in the markup, call `v.wire()` after mounting and `v.draw()` on change. See `filterBank` | Userbank (filter bands), Bank and Bankfrqs (read-only) |
| **Filter bank preview** | `cdp-lib.js` (`CDP.modules.bankPreview`) | `modules: [{use: 'bankPreview', bands: ctx => BANK_FRQS(ctx.mode, ctx.state.lof, ctx.state.hif, param), q: 'q', double: 'double', relative: true, handles: [{id: 'lof', name: 'lofrq'}, {id: 'hif', name: 'hifrq'}], qAtEnd: 'BANK-007', caption: ctx => '…'}]`; `bands` returns `{hz: [...], problem: ''}`; `qAtEnd` draws the Q the engine really uses when it ignores a Q curve | Bank, Bankfrqs |
| **Text result** | `cdp-lib.js` (`CDP.modules.textResult`, shell option `textResult`) | `textResult: true, outputPath: () => '/out.txt', outPattern: '^out\\.txt$'` and `modules: [{use: 'textResult', name: 'bankfrqs.txt', userbank: true, summary: text => '…'}]` | Bankfrqs, Tsconvert (converted text), Synfilt (native script) |
| **Filter response plot** | `cdp-lib.js` (`CDP.modules.responsePlot`; `freqPlot` helper) | `modules: [{use: 'responsePlot', response: (f, ctx) => magnitude, gain: ctx => ctx.state.gain, markers: ctx => [{f, label}], info: ctx => '…'}]`. Inside a module: `freqPlot.backdrop`, `freqPlot.curve`, `freqPlot.controls(prefix)`, `freqPlot.wire(prefix, canvas, view, redraw)` | Userbank, Variable |
| **Engine-fault layer** | `defs/<key>-faults.js` (one per process) | Load `defs/variable-faults.js` before `defs/variable.js`; call it from `check: (s, c) => VARIABLE_FAULTS.check(c)` or pass it to a module (`faults: ENVSPEAK_FAULTS`) | EnvSpeak (ENVSPEAK-001, -002), Variable (VARIABLE-002), Wave (WAVE-001), Noise and Silence (WAVE-001, SILENCE-001), Clicknew (CLICKNEW-001, -002), Clicks (CLICKS-001, -002, -004), Chord, Impulse, Multiosc, Newscales, Newsynth, PulserSynth, RTX Pulser Synth, Synspline, Tsconvert, TsOscil (TSOSCIL-001) |
| **Derived readout** | `cdp-lib.js` (`readout`) | `readout: (s, c) => n + ' bands · Q at cursor ' + CDP.util.fmt(c.curves.atCursor('q'), 5)` | Baktobak, Bounce, Ceracu, DVDWind (clip count), Freeze, Hover (splice limit), Iterate, Loop, Motor (pulse diagram), Rotor (table length), Scrub, ZigZag (travel time) |
| **Process preset** | `cdp-lib.js` shell | `processId: 'cdp.filter.userbank'`; `importPreset` converts older preset formats | every page (page shell) |
| **Render record** | `cdp-lib.js` shell | Always present; `notes: [{id, text}]` adds Engine notes | every page (page shell) |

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
| UI-005 · REPEATER render-log progress | Rerender the two-region Mode 3 example below in Safari. The Render record joins `0 min  5.47 sec` and `0 min  8.46 sec` in the displayed stdout. CDP emits carriage returns for terminal progress. | Proposed display repair: render carriage-return progress updates on separate lines or show the final update as output-audio time. Preserve the captured stdout in the Render record. |
| UI-006 · TESSELATE routing | The first page fixed the command at two channels and type 0 and offered an unrequested demo-sound button. | Removed demo generation and exposed output channels, routing type and the selected source’s actual channel assignments. |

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

### FILTER · findings of 26 November 2026

Checked against the CDP8 source and cdp-wasm 0.7.0. Plan and process list: [FILTER family plan](https://claude.ai/artifact/EGESNFb758MtNsMMC2RHmo).

- **VARIABLE-001 · Mode names and outputs crossed (FILTER VARIABLE, FILTER SWEEPING).** `modeno.h` names modes 1–4 high, low, band, notch, and the HTML manual follows those names. `multifilter()` is called with its state arguments in a different order from its signature (`filters0.c`), so each mode receives another filter's output: 1 notch, 2 band-pass, 3 low-pass, 4 high-pass. The usage text describes this behaviour. Reproduce: white noise through `filter variable 1 in.wav out.wav 0.3 1 1000`; the 1 kHz region drops while low and high bands stay.
- **VARIABLE-002 · Instability (FILTER VARIABLE, likely SWEEPING).** The state-variable filter uses c = 2π·frq/srate and damping = acuity; its poles leave the unit circle when c² + 2·acuity·c ≥ 4 (about 14 kHz at 44.1 kHz for small acuity, 8.7 kHz for acuity 1). CDP then writes NaN samples. Boundary confirmed with cdp-wasm 0.7.0 (acuity 1: 8600 Hz runs, 8750 Hz fails). The VARIABLE page blocks such settings in its fault layer `defs/variable-faults.js`.
- **VARIABLE-003 · Breakpoint interpolation.** frq and acuity move geometrically between breakpoints, per 128-sample block.
- **VARIABLE-006 · Weak notch.** Because of the update order in `multifilter()`, mode 1 (notch) has no true zero: at acuity 0.3 the centre is cut by 6.5 dB, at acuity 0.05 it rises by 2 dB. Measured and computed responses agree within 0.02 dB.
- **VARIABLE-007 · Glissando and note roll on frq (VARIABLE).** Both write ordinary frq breakpoints. CDP moves frq by a constant ratio per 128-sample block (a straight line in pitch) and sets the coefficient only at block starts, so a roll note starts at the next block boundary (2.9 ms at 44.1 kHz).
- **ITERATED-001 · Sources over about 87,000 samples fail (FILTER ITERATED).** `create_fltiter_buffer()` (`ap_filter.c`) subtracts the buffer needs from an unsigned `size_t` taken from `CDP_MEMORY_BBSIZE` (default 1 MB); below zero it wraps, the minimum check is skipped and the read fails with "Failed to read all of source file". 70,000 samples run, 100,000 fail. The same code is in native CDP; not yet run on the Mac binaries. The faithful page will set `CDP_MEMORY_BBSIZE` in its worker, as the manual advises (decision of 26 November 2026).
- **USERBANK-001 · Pitch range.** Usage text: 0 Hz to sample rate / 3; manual: 10 Hz to sample rate / 3. Engine: 0.1 Hz to nyquist (mode 1), −76.24 to 127 (mode 2; the editor allows from −76.23).
- **USERBANK-002 · Q between breakpoints.** The engine moves Q by a constant ratio per 128-sample block (geometric), not linearly.
- **USERBANK-003 · Gain on overflow.** Each sample beyond ±1 multiplies the gain by 0.9999 and is counted as an overflow.
- **USERBANK-004 · Decay tail.** `-t` (0–20 s, default 1 s) is accepted by FIXED, LOHI, VARIABLE, SWEEPING, BANK, USERBANK, VARIBANK, VARIBANK2 and PHASING, but documented only for VARIBANK2. The output ends where the tail falls below −96 dB.
- **BANK-001 · Gain has no effect (FILTER BANK).** Since May 2012 `filter_process()` (`filters0.c`) runs BANK twice: once to measure the output peak, then with gain × (input peak ÷ that output peak). The measured peak already includes the gain, so it cancels: gains 0.5, 1 and 2 write identical samples in cdp-wasm 0.7.0. The output peak lands near the input peak, not on it, because the filters keep ringing from the measuring pass into the real one (input 0.424; output 0.457 at Q 20, 0.519 at Q 200, 0.391 at Q 2000). The page draws the response as a shape only.
- **BANK-002 · Mode 4 offset skips the first band (BANK, BANKFRQS).** `calc_frqs()` (`fltprepro.c`) sets band 1 to lofrq and adds the offset from band 2 on (lofrq × n + offset). The count stops when lofrq × n + offset reaches hifrq, so lofrq + offset at or above hifrq gives “Too few filters”.
- **BANK-003 · Mode 4 negative offset (BANK, BANKFRQS).** An offset below −2 × lofrq gives bands below 0 Hz. BANK filters them with an unstable resonator and writes clipped noise (312,090 overflows for lofrq 100, offset −250); the BANK page blocks it (`defs/bank-faults.js`). BANKFRQS writes the negative values into the file.
- **BANK-004 · Scatter is not repeatable (BANK).** `initrand48()` seeds from the clock in seconds and there is no seed option, so renders with `-s` differ. The first and last bands are never scattered.
- **BANK-005 · Tail 0 (all FILTER processes with -t).** `-t0` is not “no tail”: CDP writes until the output falls below −96 dB, checking a buffer at a time. With BANK this gave 4 s of tail at Q 20 and about 10 s at Q 2000 (2 s mono source); USERBANK with one band at Q 20 gave 1.4 s. A value above 0 adds exactly that many seconds. The earlier wording of USERBANK-004 (“ends where the tail falls below −96 dB”) was wrong for values above 0 and is corrected on the pages.
- **BANK-006 · Frequency limits (BANK, BANKFRQS).** Usage: 0 to sample rate / 3; manual: 10 Hz to sample rate / 3; engine: 0.1 Hz to nyquist. hifrq is never a band, and in mode 5 the top band is one step below hifrq. An inverted range is swapped. At most 2000 bands.
- **BANK-007 · Time-varying Q (BANK).** CDP reads the Q breakpoint table on three passes (input level, output level, real pass) and never rewinds it, so a plain Q file gives the whole output the last Q. Not in USERBANK or VARIABLE. Solved in the faithful page when Decay tail is above 0: the Q file holds one copy of the curve per pass (at 0, at the duration and at 2 × duration + tail; `tableRows` option, `defs/bank-faults.js`). Checked against USERBANK with the same bands and Q curve: residual −45 to −52 dB. With -t0 the real pass start depends on the sound, so the page writes the plain curve and shows the single Q CDP uses.
- **BANK-008 · Q table runs out (BANK).** With a Q breakpoint file, long sources or tails stop CDP with “Ran out of Q values: do_qvary_filters()”. Solved in the faithful page: the Q file repeats the last value far past the end (identical output where CDP worked before).
- **BANKFRQS-001 · Scatter and tail rejected.** The manual lists `-sscat`; the engine rejects `-s` and `-t` (“Unknown flag”). The usage text has `-s` commented out (RWD, April 2011).
- **USERBANK-005 · Comments.** Only whole-line comments are accepted; a comment after the values gives "Too many values".
- **Manual errors found while planning:** BANKFRQS rejects `-s`; VARIBANK2 rejects `-h` (the manual's example command fails); ITERATED takes Q as a fixed value only; VARIBANK also accepts the undocumented flags `-o` and `-n`, VARIBANK2 `-n`.

### SYNTH WAVE

- **WAVE-001** · Native sample-count overflow. `do_synth()` assigns `round(sampleRate × duration) × channels` to a signed `int`. Individual legal settings can exceed 2,147,483,647 interleaved samples. The removable fault layer `defs/wave-faults.js` rejects that combination before a render.
- **WAVE-002** · Help discrepancy. The bundled CDP engine accepts 16,000, 22,050, 24,000, 32,000, 44,100, 48,000, 88,200 and 96,000 Hz. Mode 3 is triangle and mode 4 is a descending ramp. For float output the engine accepts `-f` attached to the output name.
- **WAVE-003** · Breakpoint timing. The engine looks up frequency and amplitude every `round(0.01 × sampleRate)` frames. Within a block, amplitude interpolation is linear and frequency interpolation is geometric. The roll places its changes between those lookup times. A 256-frame fade shapes each end, and each channel receives the same samples.

[CDP8 engine source](https://github.com/ComposersDesktop/CDP8/blob/main/dev/synth/wave.c#L75) · [CDP Release 8 manual](https://www.composersdesktop.com/docs/html/cgrosynt.htm#WAVE)

### SYNTH NOISE, SYNTH SILENCE and CLICKNEW

- **WAVE-001** also affects NOISE and SILENCE through the shared `do_synth()` sample-count conversion.
- **SILENCE-001** · A legal short duration can round to zero frames while CDP returns success. The editor requires a duration that rounds to at least one frame at the chosen rate.
- **CLICKNEW-001** · The native float path writes NaNs and 16-bit-scale amplitudes in the float file. Its marked fault layer blocks float output. The PCM16 command runs unmodified.
- **CLICKNEW-002** · Pulses occupy 21 frames. Onsets closer than that can overwrite a pulse and may address a buffer that has already been flushed. The fault layer validates spacing in rounded sample frames before the run.
- **CLICKNEW-003** · The engine accepts 44,100 and 48,000 Hz despite the larger set in the manual. Its parser only checks ascending order within a line. The onset table checks the entire list and writes one time per line.
- **CLICKNEW-004** · CDP generates one random pulse per render and reuses it at every onset. The render test compares sample timing, pulse length and silence between clicks in both runs. The pulse waveform can differ between runs.

[CDP8 SYNTH renderer](https://github.com/ComposersDesktop/CDP8/blob/main/dev/synth/wave.c) · [CDP8 CLICKNEW source](https://github.com/ComposersDesktop/CDP8/blob/main/dev/standnew/clicknew.c)

### SYNTH CLICKS

- **CLICKS-001** · A blank or comment-only score can trap the WebAssembly reader. The fault layer requires a data line.
- **CLICKS-002** · Some nonzero starts fail with a memory access error. In a score with three lines of one bar at 120 BPM, in 4:4, 3:4 and 2:4, `-s2 -e3` in time mode reproduces the trap. With `-t`, CDP may also fail if the selected start is after the last score line begins. The render error identifies CLICKS-002 and gives the applicable controls.
- **CLICKS-003** · In line mode, an interior end line marks the boundary before that line. CDP removes one event at that boundary even when the end line starts with a rest, which can discard an intended click. At the last score line, the end includes that line. In time mode, an end before the first click can leave the entire track in the output.
- **CLICKS-004** · The engine uses fixed 200-byte line and accent buffers and uses the music start line as an unchecked array index. The fault layer checks line lengths, meter numerators and the offset against the score.
- **CLICKS-005** · CDP generates an unseeded pulse and scales it for accents. The bundled PCM16 conversion can wrap those amplitudes. The float path writes non-finite samples and uses integer-scale amplitudes. The page emits native mono 44.1 kHz PCM16.

[CDP manual](https://www.composersdesktop.com/docs/html/cgrosynt.htm#CLICKS) · [Score reader and pulse generator](https://github.com/ComposersDesktop/CDP8/blob/main/dev/synth/ap_synthesis.c) · [Click renderer](https://github.com/ComposersDesktop/CDP8/blob/main/dev/synth/wave.c#L717)

### Remaining SYNTH processes

| ID | Engine behaviour |
|---|---|
| CHORD-001 | The bundled SYNTH engine accepts a third mode for MIDI chord sequences. A value below −99 separates chords. |
| WAVE-001 (CHORD), IMPULSE-001, MULTIOSC-001, NEWSYNTH-001 | Signed output counts can overflow. CHORD, IMPULSE, MULTIOSC and NEWSYNTH check their combinations before rendering. IMPULSE also needs enough frames at the requested pitch to calculate each pulse. MULTIOSC checks splice time but its fade code is disabled. |
| SPECTRA-001 | The bundled engine accepts breakpoint tables for centre frequency, spread, both focus bounds and timing variation. |
| MULTISYNTH-001 | Fixed 44.1 kHz output. Instrument and timing generation can depend on engine random state. |
| NEWSCALES-001, -002 | The two columns are frequency and duration. The filename suffix has space for three digits, so the editor allows at most 1000 notes. |
| PULSERSYNTH-001 | WebAssembly mode 1 can divide by zero with a valid fixed spectrum. The faithful page reports the trap. RTX Pulser Synth uses two identical rows in mode 2 and keeps the fixed input and process ID in the preset. |
| SYNSPLINE-001 | The bundled parser accepts up to three optional arguments. Fixed zero-valued options are omitted. |
| TS-001, TSTRACE-001 | TS audio uses 44.1 kHz. TRACE takes a fixed ratio but reads breakpoint values as powers of two. The curve is labelled in octaves. |
| TSOSCIL-001 | The cubic path leaves its pointer at the end after the peak pass and can yield one silent frame. Combining it with forced looping can overrun the buffer, so the editor guards that combination. |
| TSCONVERT-001 | The executable returns 1 on success and accepts at most four optional arguments. |
| SYNFILT-001, -002 | The cdp-wasm 0.7.0 package lacks SYNFILT. The exported script uses the native executable. Some native builds print the tail warning whenever they reach tail handling, while gain reduction depends on the measured tail level. |

[CDP SYNTH manual](https://www.composersdesktop.com/docs/html/cgrosynt.htm) · [Native sources](https://github.com/ComposersDesktop/CDP8/tree/main/dev/science)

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

CDP Time domain › EXTEND › REPEATER. Soundshaper Soundfile › EXTEND/SEGMENT › REPEATER. A score row holds source start, end, count and spacing. Count accepts zero or an integer of at least two. The minimum region length depends on sample rate and channel count because CDP reserves two splices. The player auditions the original interval. Rendering uses every row in score order and carries through the source before, between and after the regions. In modes 1 and 3, an authored zero interval uses the region duration. See REPEATER-001 for the silent lead-in in the engine’s overlap branch. Mode 1 measures the interval between starts, mode 2 measures the gap after the preceding region, and mode 3 starts from the supplied interval and reduces it. Random delay and pitch, plus acceleration, warp and fade in mode 3, accept fixed values or source-time breakpoint pairs. Node presets and four-column region TXT are separate formats.

### REPEATER-001 · Silence before overlapping repeats in Modes 1 and 3

- **Observed in Safari:** The Repeater page rendered the 48 kHz mono source `fricative-real.wav` in 8.4556875 s with `repeater repeater 3 /in.wav /out.wav /regions.txt 3 4 0.33 -r1 -p1`. The two region rows were `0.286773211 0.775868193 8 0.4891041666666667` and `1.249702956 1.715610332 4 0.46589583333333334`. Both spacing fields were set to 0, which the editor resolves to the respective segment lengths. The identical embedded worker produced digital silence from approximately 0.292–0.776 s and 4.892–5.353 s. Native REPEATER 6.1.0 reproduced both long gaps, with small timing differences in the pitch-randomised render. The stdout times report cumulative output samples at successive writes.
- **Reproduce without the source recording:** Use two seconds of a constant nonzero mono signal (amplitude 0.25 at 48 kHz). Put `0.1 0.3 3 0.05` and `0.8 1 3 0.05` in the score. Run Mode 1 with `-r1 -p0`, then Mode 3 with `3 4 0.33 -r1 -p0`. Both engines produce a 45 ms fully silent stretch at approximately 0.105–0.150 s and another before the second repeat group (0.955–1.000 s in Mode 1, 0.904–0.949 s in Mode 3).
- **Cause and proposed correction:** REPEATER copies the source up to each region, including any material before or between regions. In the overlap branch, the repeat buffer starts cleared, and the first copy is written at one delay interval into it. The incoming splice covers only 5 ms. When a group overlaps, start the first copy at the group splice and use delay intervals between successive onsets. Keep the duration estimate and buffer sizing consistent with that schedule. Test adjacent and separated regions in both branches, including a transition across the overlap threshold. The HTML manual should explain how the process carries source material between groups and that Mode 3 uses column four for its initial interval. Status is verified and unsent. [Project fork](https://github.com/ratoci/CDP8/blob/main/dev/science/repeater.c#L1310-L1350) · [WASM fork](https://github.com/cdp-wasm-suite/CDP8/blob/integration/dev/science/repeater.c#L1310-L1350) · [CLI progress calculation](https://github.com/ComposersDesktop/CDP8/blob/28bc42c72c1a7cb0fab933acd1c433be958a787b/dev/cdp2k/writedata.c#L481-L527).

### ENVSPEAK-001 to ENVSPEAK-007 · Syllable processing (EXTEND ENVSPEAK)

Source: CDP8 `dev/standnew/envspeak.c` at rev 28bc42c, tested in cdp-wasm 0.7.0 on 26 November 2026. EnvSpeak.html adapts to 001 and 002 in its `ENGINE_FAULTS` layer and blocks 003, 005 and 007. RTX EnvSpeak avoids 001 and 002. Status: verified in WASM, not yet on the native build, unsent.

| ID | Kind | Reproduction and proposed correction |
|---|---|---|
| ENVSPEAK-001 | Engine defect | Modes 5/6 (17/18) with repet as a breakpoint file. Probe: 1 s mono sawtooth that rises within each 0.2 s segment, cuts at 0.2 0.4 0.6 0.8, `envspeak envspeak 18 in.wav out.wav cuts.txt 15 0 rep.txt 0` with `0 5` / `1 5` in rep.txt, against the same command with repet 5. With the file the first syllable is played once (output 2.865 s against 3.165 s); offset 1 moves the loss to the first processed syllable. Later syllables shrink by len/(previous repet) while counting the current repet, so only min(current, previous) repeats are heard. Cause: `trofdiv` is computed from `iparam[ESPK_REPET]` before `read_values_from_all_existing_brktables`. Fix: compute `trofdiv` after the read. |
| ENVSPEAK-002 | Engine defect | Modes 8/9 (20/21): `ratio = dz->param[ESPK_RATIO]` is taken before the read, so each syllable uses the ratio read at the end of the previous syllable. Fix: copy ratio after the read. |
| ENVSPEAK-003 | Engine defect, matches the manual's "unresolved" note | A cut-list segment shorter than 2 splices + 1 frame loops forever; if it is the last segment CDP stops with "No long-enough segments found". Lowering splice does not help when segments are already that short. Fix: reject or merge short segments in preprocessing. |
| ENVSPEAK-004 | Documentation vs build | Mode 11: the manual says a seed above 0 repeats the same order. In this build the order changes on every run (the permutation does not use the seeded generator). |
| ENVSPEAK-005 | Engine defect | A rand above 0 small enough that round(rand × segment length) is under 2 samples can loop forever in the random-length loops. |
| ENVSPEAK-006 | Documentation vs build | Modes 3/4: the manual lists attencnt and atten as time-variable; the code reads them once. |
| ENVSPEAK-007 | Undocumented constraint | All modes except 25 need more than offset + 2 interior boundaries (at least 4 syllables). Seed (mode 11) and Nwise (mode 12) are stored in the offset slot and pass the same check. Also: default splice is 5 ms in the code, 15 ms in the manual; ratio accepts 0.1–1; the mode 25 times file is one time per gap on an exact zero sample, not start/end pairs. |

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
| LOOP-001 · step scatter is not seeded | `extend loop 1` with `-s` above 0 (for example `-s50` on a 2 s mono WAV, start 0, len 200, step 100). Two renders of the same command give different audio. EXTEND LOOP has no seed option, so a scattered loop cannot be reproduced. The library Loop page shows this in its engine notes. Proposed correction: add a seed flag or seed the generator from a fixed value. |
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

### TESSELATE · Cycle phase editor

Add mono WAVs to the Ordered source bank. Select an even output count from 2 to 16 and a routing type from 0 to the channel count minus one. Type 0 uses odd base channels and even drifting channels. Positive types assign the source's bank position to its base channel and wrap the drifting channel by the selected offset. Bank positions beyond the channel count have only a drifting channel in positive types. The selected source's channel assignments appear beneath the phase diagram. Drag a source entry within the cycle and set its reunion after N drifting periods (approximately N + 1 base periods). Presets store channels and type. Earlier presets reopen in stereo at type 0.
