# The interface modules

A CDP process is a list of arguments. An interface module is a way to edit one of them, or several together. This chapter explains the main modules and why they have their form. The complete catalogue, with the way each one is used in a definition, is [](#Catalogue of the interface modules).

## The page

{{fig:page-envspeak.png:An editor page (EnvSpeak). From top to bottom: presets and manual, source, mode and parameters, timeline, data files, render.}}

All pages have the same order: header, preset row, source, parameters, timeline, data files, render, notes. A user who knows one page finds everything on the next. The header shows the place of the process in CDP and the program name. The CDP manual opens over the page.

## Simple values

Four modules cover most parameters: fixed number, integer, choice and switch. Their label always carries the CDP name, the range and the unit. When a range depends on the sound, the text says so ("0 s to file length") and the limit follows the loaded sound.

A mode menu uses CDP's numbering. Values set in one mode are kept when the user looks at another.

## Curves

Most CDP parameters that change over time read a breakpoint file. The curve editor draws it.

- A parameter starts as a fixed value and can be turned into a curve.
- A click adds a timepoint and a drag moves it. Selected points can be typed.
- Between two points the line can be a step, a straight line or a curve.
- Several curves can be shown on top of each other, one below the other, or in groups that belong together musically.
- Each curve keeps its own vertical scale. The visible range can be narrowed without changing the limits.
- Time can be shown in seconds or in beats, with a grid.
- The grip under a graph changes its height.

The catalogue distinguishes three kinds of curve by what their values mean:

| Type | Value | Example |
|---|---|---|
| 1 | A number: level, frequency, density | Filter Q |
| 2 | A position in the source. A click on the waveform sets it | DRUNK, where to read |
| 3 | A width around such a position, drawn as a shaded area on the source | DRUNK, how far to stray |

The time axis can be the output or the source. Which one is right depends on the program, and it was checked for each process.

{{fig:curves-brownian.png:Curves in Brownian, shown in musical groups.}}

## Notes instead of curves

Pitch is often thought of as notes and not as a line. On pitch parameters the curve editor offers a monophonic roll: held notes on a pitch axis, with a semitone snap that is independent of the time grid.

CDP has no notes. A held note must be written as breakpoints that change value within a very short time. How short depends on the program:

- Some programs read the pitch at every sample. The step is made inside one sample.
- Others read it every 128 samples or at each event. The step is placed on the reading time.
- SPEED refuses points that are too close together (SPEED-002). There, each note has a real transition into the next.

### Five versions of the note roll

The roll with transitions changed five times in response to use. The versions are kept in `archive/roll-versions/` as a small library, each file being the whole curve editor of that day.

| Version | Behaviour |
|---|---|
| v0 | A note holds until the next one. The change happens within one sample. SPEED refuses this |
| v1 | Every note can have a transition into the next: Step, Linear or Curved. Its shape and length are set in fields. A new note takes over the last settings |
| v2 | A new note is always flat and joined by a step. Slides are made only through the fields |
| v3 | A round handle at every change of note. Dragging it makes a slide |
| v4 | No fields and no permanent handles. Option-click on a change of note makes a slide, whose end sets the length and whose middle sets the bend |
| v5 | As v4. In addition a note can be moved by its head and shortened by its end |

The final version, v5, was accepted. The differences between the versions are small in code and large in the hand. In v1 the settings of the last slide were applied to new notes. In v3 a handle was visible at every change of note, which filled the view with controls that were rarely needed. In v4 the handle is hidden until the user asks for a slide with Option-click.

To compare the versions, copy one of the files over the `CDP.curveEditor` block of `cdp-lib.js`. Presets work in all of them. The code that changed from version to version is printed in [](#The versions of the note roll).

{{fig:roll-speed.png:The monophonic roll on MODIFY SPEED, version 5: flat notes and one slide.}}

## Working on the source

Many processes need positions in the sound. They are edited where they are heard.

- **Source interval**: two handles on the waveform (LOOP, FREEZE, SCRUB).
- **Source regions**: several start and end pairs, drawn by dragging (SFEDIT CUTMANY, EXCISES, MASKS). The module writes them in the form the program wants: seconds, samples, pairs or groups.
- **Source cuts**: the points where the sound is divided (STUTTER, MOTOR, SHRINK).
- **Syllables**: the segments that ENVSPEAK finds by itself, computed on the page with the same method, so that they can be seen and corrected before the render.
- **Source bank**: several sounds in numbered places. An event refers to the sound and not to the number, so the order can change without breaking the score.

## Lists and tables

A filter bank, a chord or a set of harmonics is a table: pitch and level, one row per item. The tables have a picture beside them. A drag in the picture changes the row, and typing in the row moves the picture.

{{fig:filter-userbank.png:Filter-bank table and computed response in FILTER USERBANK.}}

The response of the filters is computed before the render from the formulas in the CDP source. White noise was rendered through CDP to check it. In several cases the check showed that the filter does something other than the manual says. LOHI, for example, prints that it uses a filter of high order, but the sound passes through one section of 12 dB per octave only.

The **spectrum editor** (NEWSYNTH, DISTORT PULSED) shows partials as bars, at one moment or at several timepoints. In all these editors the data file is always visible and can be replaced by a pasted one.

## Events in time

SEQUENCE and SEQUENCE2 place whole sounds on a plane of time and pitch. Each onset is one event with its own identity. A change of the time axis asks whether the events should keep their times or be scaled.

**Clicks** and **tap delays** are events without pitch. TAPDELAY shows three lanes (time, gain, pan), and below them the echoes that will be heard after feedback.

## What CDP finds in a sound

Some programs search the source for grains, pulses or syllables before they process it. If the search fails, the result is wrong, and the user does not see why.

- The **grain map** (GRAIN) marks the grains that CDP's settings will find.
- The **pitch trace** (PSOW) is made by the CDP programs themselves and can be corrected by hand.
- The **FOF map** (PSOW) shows the single pulses of a voice-like sound. It uses a small addition to the PSOW program that prints its cut list.

## Pitch data

REPITCH, PITCHINFO and related pages read files that hold one pitch per analysis window. They share one **pitch view**: the input trace in grey, the result in colour, unpitched and silent windows marked in a strip below. Each page adds its own gesture to this view: a line to turn around (INVERT), a grid of allowed pitches (QUANTISE), vowels on the time axis (VOWELS).

## Bands and formants

HILITE BAND, STRANGE SHIFT and SPECFNU+ draw their parameters over the spectrum of the loaded sound.

In **SPECFNU+** the page first runs CDP's own formant analysis and draws the four formants as lines. The user then works on these lines: click a formant to remove it, drag it to move it, draw a new path. After the render the same analysis is made of the result, and both can be shown together.

{{fig:specfnu-plus.png:Formant map in Specfnu+.}}

## Loudspeakers

### The ring and the spiral

MCHANPAN moves a sound around a ring. The module has three linked views: the ring, a curve of position over time, and a table. A path can be drawn on the ring with the mouse. Because a second turn would cover the first, the default view is a spiral. It begins on the speakers and moves inward by a fixed step at every turn. The radius shows the order of the turns, not the distance of the sound.

{{fig:mchanpan-spiral.png:MCHANPAN: path of a sound as a spiral, with the position curve.}}

### The monitor

Few users have eight loudspeakers. The multichannel monitor plays the rendered file in stereo, with a level meter per channel. The file for download is unchanged.

### Crystal, Transit, Brownian

- **CRYSTAL ROTATE** plays a group of sounds given by points in a sphere. The horizontal position is the onset, the vertical one the pitch, the depth the filtering. The page draws the solid, lets the user move its vertices and turns it with the time cursor. The source is read as a single cycle of a wave, so a zoomed picker helps to choose a clean one.
- **TRANSIT** sends repetitions of a sound along a straight line past the listener. The page shows the line from above. Turning it sets the direction, pulling it in or out sets one of five distances.
- **BROWNIAN MOTION** makes a random walk in pitch and space. CDP's random generator is known, so the page can compute the walk for a given seed and show it before the render.

{{fig:walk-brownian.png:BROWNIAN MOTION: the walk on the speaker ring and in pitch, computed before the render.}}

{{fig:crystal.png:CRYSTAL: solid, front view and predicted events.}}

### The pages with a plus sign

Seven processes have a plain page and a second page with its own picture:

| Page | Picture | What is edited in it |
|---|---|---|
| Tangent+ | A sound flying past the ring | Direction, focus, end point, skew |
| Spin+ | A turning bar with a sound at each end | The rate of rotation, by turning it by hand |
| Crumble+ | A plate that breaks into 2, 4, 8 pieces | The times of the breaks, the first crack |
| Fracture+ | Cards with small envelopes, spread over the speakers | The envelope of each fragment |
| Cascade+ | A staircase of echoes | The segments and their echoes |
| Mchzig+ | A ribbon that zigzags through the source | The turning points |
| FrameShift+ | A numbered route through the speakers | The route and its changes |

{{fig:spin-plus.png:Spin+: the turntable view.}}

Where the plan of the program can be computed exactly, the picture shows it before the render. Where it depends on random choices, the page shows measured levels afterwards and says so.

## The mixfile editor

A CDP mixfile is a text with one line per sound: name, time, channels, levels and positions. The mixfile editor (`maquette`) shows these lines as blocks in time.

{{fig:maquette.png:The mixfile editor in SUBMIX MIX.}}

- The horizontal axis is time. The vertical axis can be pan, level or free. The same blocks are laid out again when the view changes.
- Blocks are not tied to tracks. They may overlap.
- A block can show a waveform or a spectrum.
- Every edit changes one line of the text, and only the words concerned. Spacing, comments and order are kept.
- Muting a block puts a semicolon in front of its line, as CDP's own Sound Loom does.
- For multichannel mixfiles the selected line shows its routes on a speaker ring.

SUBMIX programs that change a mixfile show the result in the same editor, read-only, with a button that opens it in SUBMIX MIX together with its sounds.

## The texture editor

TEXTURE makes a stream of events from a few sounds. Its eight kinds differ in what the user writes: nothing, a line, a rhythm, motifs, ornaments or groups. One editor serves all of them.

{{fig:texture.png|13.8:The texture editor: rule diagram, line and harmony.}}

- The **diagram** shows the rules of the texture: the pitch band, the density, the written line and its repetitions, the area in which decorations may fall.
- The **line** is a roll with chords, a grid and MIDI file import.
- The **harmony** tab holds chords on a time strip. CDP uses them as a field, in every octave, or as a set, at fixed pitches.
- The **sounds** tab gives each source the pitch CDP should assume for it.

CDP reads all this from one text file. The page writes it and also reads it back.

## Extensions outside CDP

| Page | What it does |
|---|---|
| RTX Ceracu, RTX Ceracu 2 | Cycles with several repetition streams, with an engine written for the page |
| RTX EnvSpeak | Runs ENVSPEAK once for each set of values and joins the syllables, which avoids two faults |
| RTX IterlineF | Makes the 25 transpositions that ITERLINEF needs from one sound |
| RTX Chord | Chord sequences, one CDP run per chord |
| RTX Synfilt | The SYNFILT data with a resonator bank of its own |
| RTX Tapdelay | The tap editor with corrections to gain and level |
| RTX Getpitch | Three pitch detectors, a trace that can be edited, export as a CDP pitch file |
| RTX Cycles, RTX Cycles+ | Extract single cycles and write wavetables |
| RTX Morph Workspace | Tune, cut and prepare two sounds, then morph them with CDP |

# The families

CDP divides its manual into two parts: GROUCHO, for the time domain, and SPECTRAL, for analysis files. The Frontend keeps this division and the family names. This chapter says what each family is for and what was particular about building it. All pages with their commands are listed in [](#The pages).

## Time domain

**EXTEND** lengthens and repeats: loops, iteration, scrambling, streams. It is the family with which the project began. Its pages use most of the general modules.

**FILTER** ranges from a single filter to banks with moving pitches. The pages show the computed response. This family has many entries in the fault register, because responses can be measured exactly.

**SYNTH** and **GENERATORS** make sound without a source. NEWSYNTH uses the spectrum editor, CHORD the chord view. MULTISYNTH was left unfinished by its author and has a plain page. LOGISTIC and EXTSPEAK are compiled for this project.

**MODIFY** contains different things under one name: level, speed, panning, delay, brassage. Its transposition curves led to the fifth version of the note roll.

**DISTORT** works on wavesets, the stretches between zero crossings. The difficulty was to explain in one sentence what each of its 38 pages does.

**ENVEL** and **ENVNU** extract, change and apply loudness contours. CDP keeps envelopes as text or as binary files. The pages read both.

**REVERB** includes the tap editor. Files of early reflections can be written by one page and read by another.

**SFEDIT** cuts and joins. The regions module was made for it.

**GRAIN** and **PSOW** act on grains and on single pulses of the voice. Their maps show what CDP finds in the source.

**SUBMIX** mixes. Most of its processes read or write mixfiles and use the maquette. **HOUSEKEEP**, **SNDINFO** and **SYSUTILS** inspect and convert files. Their results are often text.

**MULTICHANNEL** and **M-C TOOLKIT** are kept apart, as in CDP. The first makes musical movement in space. The second holds tools for channels and Ambisonic files.

**TEXTURE** makes textures from a group of sounds, as described in the previous chapter.

## Spectral

**PVOC** converts sound to analysis files and back. **SPECINFO**, **SPEC**, **BLUR**, **FOCUS**, **HILITE**, **STRANGE** and **STRETCH** inspect and transform analysis files. Their pages are alike and share one definition file, `spectral-common.js`. HILITE BAND and STRANGE SHIFT have their own graph.

**REPITCH** and **PITCHINFO** treat pitch as separate data: extract it, change it, apply it to the same or another sound. **PITCH** and **COMBINE** work on harmonics and on pairs of sounds.

**FORMANTS** and **ONEFORM** separate the spectral envelope from the pitch. **MORPH** moves from one sound to another. **SPECNU** contains later programs. **SPECFNU** has 23 modes in one program and has both a plain page and the formant map.

## Outside the manuals

**MISC** collects 17 pages for programs that exist in CDP8 but have no manual entry. Their usage text was the only documentation, so the source was read in full. **WAVETABLE** holds the two RTX Cycles pages.
