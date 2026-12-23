{{part:How it is built:The way from a page on the screen to a CDP command and back to a sound. First the structure of the code, then the editors, the CDP families, and four pages shown in full.}}

# The structure

This chapter follows a sound through the project: which files a page consists of, what happens when the user renders, and where a programmer would change something.

## The parts

The project has four layers. Each one only knows the layer below it.

| Layer | Where | Task |
|---|---|---|
| Page | `library/<Name>.html` | Names the files to load |
| Definition | `library/defs/<name>.js` | Describes one process: command, parameters, limits, editor |
| Shared library | `library/cdp-lib/` | Builds the page, edits the values, checks them, writes the command, runs the engine |
| Engine | `library/cdp-lib/engines/` | The CDP programs, compiled to WebAssembly |

A process is added by writing a definition. The shared library changes only when a new kind of editor is needed.

## The folders

```
library/              the application
  index.html          list of all pages, by CDP family
  <Name>.html         524 pages
  cdp-lib/            shared library
    cdp-lib.js        page, editors, render worker (8,679 lines with comments)
    maquette.js       mixfile editor
    texture.js        texture editor
    theme.js          dark and light appearance
    cdp-lib.css       style sheet
    legal.js          licence texts
    engines/          196 engine files and the common core
    manual/           CDP manual text for each page
  defs/               606 definition files
  tests/              test programs, scenarios, test sounds
  tools/              local server, build scripts, documentation check
  test-sounds/        sounds for trying the pages
wavetable/            code of the two RTX Cycles pages
reference/originals/  the 36 first editors, kept for comparison
docs/                 this book, student guides, process list, module catalogue, bug lists
archive/              working papers, superseded files, versions of the note roll
AGENTS.md             rules for anyone who changes the project
README.md             how to run, test and extend it
```

## The page file

A page file is about 600 bytes. It loads scripts in a fixed order: the appearance, the core of the engine, the engine files of the process, the manual text, the licences, the shared library and the definition. They are ordinary scripts and not modules, so that a copy of the page can also be opened from disk.

{{file:library/Bounce.html}}

## What happens from the click to the sound

1. **The page starts.** The definition calls `CDP.process({…})`. The library builds the sections, creates the editors and shows the starting values.
2. **The user loads a sound.** The WAV is read into memory. The page draws it and sets the limits that depend on its length, sample rate or channels.
3. **The user edits.** After every change the page looks for the first problem. A problem is shown as a sentence and Render stays disabled.
4. **The user renders.** The library builds the command from the definition's list `argv` and collects the data files.
5. **A worker starts.** A worker is a separate thread of the browser, so the page stays usable. It receives the engine, the command and the files.
6. **CDP runs.** The engine has its own small file system in memory. The files are written there, the program is called with the command, and the output is read back.
7. **The result appears.** The page plays the sound or shows the text. The render log keeps the command and everything CDP printed.

A new engine is started for each run. CDP programs were written to run once and stop. They leave their variables as they are at the end, so a second run in the same engine would not be reliable.

## The definition

A definition is an object with named parts. Most are data. Some may be functions, when a value depends on the mode or the source. These are the parts that almost every definition has:

| Part | Meaning |
|---|---|
| `title`, `intro`, `paths` | Name, one-sentence description and place in CDP |
| `program`, `argv0`, `engine` | The CDP program, its first word and the engine file |
| `modes` | The modes, with CDP's numbering |
| `params` | The parameters |
| `modules` | The special editors of the page |
| `argv` | The order of the command |
| `check` | Conditions that must be true before a render |
| `notes` | What the user should know about the behaviour of the program |

All other parts are listed in [](#The parts of a definition).

### Parameters

Each entry of `params` describes one control:

| Part | Meaning |
|---|---|
| `id` | Name used inside the page and in presets |
| `native`, `flag` | CDP's name, and the flag if the value needs one |
| `type` | `curve`, `number`, `integer`, `choice` or `switch` |
| `desc`, `unit`, `note` | Text of the label |
| `range` | Lowest and highest value CDP accepts. A limit can be a function of the source |
| `init` | Starting value |
| `modes` | The modes in which the parameter exists |
| `common` | Places the control among the common settings |

The label is assembled from these parts. The writer of a definition never writes it as a whole, so all pages have the same form.

### From the controls to the command

The list `argv` gives the order of the command. An entry can be:

| Entry | Becomes |
|---|---|
| the id of a parameter | its value, after its flag if there is one |
| the id of a curve | a number when the value is fixed, otherwise the name of a breakpoint file |
| `@module:name` | what the module supplies, often the name of a data file |
| `@duration` | the output duration of the timeline |
| `@out` | the output file, when it does not stand directly after the inputs |

For Bounce with its starting values the command is:

```
bounce bounce /in.wav -f/out.wav 8 1 0.92 0.05 1 -s0.02
```

A switch that is off and an option left empty write nothing.

## The state of a page

Three kinds of information are kept apart:

1. **What the composer wrote**: values, curves, notes, regions. Points that lie beyond the present duration are kept. The rows that the page adds for CDP are never mixed with the points the composer drew.
2. **How it is shown**: zoom, grid, grouping, height of the graphs. These settings do not change the sound.
3. **What was rendered**: the sound, the exact command, the data files and the messages of CDP. An edit does not delete the last result. The page says that it belongs to earlier settings.

A preset is a JSON file with the first two kinds, the mode, and the length and rate of the source it was made for. If it is loaded with a source of another length, the page asks whether positions should be scaled or kept in seconds.

## The interface module

An interface module is a function that receives the page (`ctx`) and its options and returns a set of functions. The page calls them at fixed moments.

| Function | When it is called | What it does |
|---|---|---|
| `mount` | Once, at the start | Builds the module's part of the page |
| `update` | After each change | Redraws it |
| `problem` | After each change | Returns the first reason why the data is not valid |
| `argument` | When the command is built | Returns command text and adds data files |
| `save`, `restore` | With presets | Writes and reads the module's own data |
| `inputFiles` | Before a render | Supplies input files, if the module has its own |
| `renderJob` | At render | Replaces the single CDP run by several steps |
| `rendered` | After a render | Receives the result |

No module needs to know the others. A new editor can therefore be added to one page without changing any other.

Modules that serve several pages are in `cdp-lib.js`. A module that serves one process stays in its definition. If a second page needs it, it moves to the library under the same name.

## Files and formats

| File | Content | Where it is used |
|---|---|---|
| WAV | PCM of 8 to 32 bits, or 32-bit float | Time-domain pages, and the sound input of spectral pages |
| Breakpoint file | Lines of time and value | Every curve |
| `.ana`, `.pvx` | Spectral analysis, in CDP's format or PVOC-EX | Spectral families |
| `.frq`, `.trn` | One pitch or transposition value per analysis window | REPITCH, PITCHINFO and others |
| `.for` | Formant envelopes | FORMANTS, ONEFORM, COMBINE |
| `.mix` | Mixfile: name, time, channels, levels, positions | SUBMIX |
| `.mmx` | Multichannel mixfile, with routes from input to output | NEWMIX, MULTIMIX, TANGENT, TRANSIT |
| Note data | Assumed pitches, then lists of notes | TEXTURE |
| Preset (`.json`) | The settings of one page | Every page |

### How a curve becomes a breakpoint file

CDP joins breakpoints with straight lines. The page can also hold a value (Step) or bend a line (Curved). It then writes more points: two or more close together for a step, a series of points for a curve. Some programs join points in another way, for example along a straight line in pitch. The definitions of those pages account for it, and the register says which they are.

CDP does not accept numbers in exponent form such as `1e-7`. The library writes all numbers as plain decimals.

### WAV on the spectral pages

CDP's spectral programs read analysis files. Every spectral page also accepts a mono WAV. It is analysed on the page by CDP's own `pvoc anal`, with the number of points and the overlap shown and editable. Pitch, formant and envelope files can be made from the same sound with the CDP programs meant for this. A result can be saved as `.ana` or `.pvx`, or turned back into a WAV.

### Passing files between pages

Every "Open in …" button uses one object, `CDP.package`. It contains the files with their real names, the place each file takes on the next page, which file mentions which, and the settings both pages share. It also lists what is missing, so that the next page can say it. The package is kept in the browser for a day, so a reload does not lose it.

## The engine

### Where it comes from

The engine is cdp-wasm version 0.7.0, a package published by Oliver Larkin on npm. It contains a core, with the C library and the parts shared by all CDP programs, and one small file per program. A page loads the core and only the programs it needs. Each file is stored as text inside a script (`CDP_ENGINE['bounce.wasm'] = "…"`), because a page opened from disk may not fetch other files.

Exceptions to this rule:

| Engine | Origin | Reason |
|---|---|---|
| `synfilt` | cdp-wasm 0.8.0 | Contains Oliver Larkin's corrections |
| `logistic`, `extspeak`, `distwarp` | Compiled for this project from the CDP8 source | CDP8 has the source but does not build them |
| `psowcuts` | `psow` with a small addition | Prints the list of grains, for the map on the PSOW pages |

How the three programs were compiled is described in [](#How to replicate the work), section D.

### Replacing an engine

The call to the engine is kept in one place so that a corrected program can be used later. The filter pages take their engine from `defs/filter-kernel.js`, the DISTORT pages from `defs/distort-kernel.js` and Synfilt from `defs/synfilt-kernel.js`. To use another build, the new file is added to `engines/`, its name is changed in that one definition, and the tests of the family are run. The tests show how the results differ.

## The appearance

All colours are variables in `cdp-lib.css`. The dark theme replaces the variables and nothing else. A drawing on a dark ground looks the same in both themes. A drawing made with dark ink on light paper is inverted by the style sheet, so drawing code does not ask which theme is active. Dark is the default, and the browser remembers the choice.

## Ways to use the pages

| Form | How to make it | Use |
|---|---|---|
| Local server | `python3 library/tools/serve.py` | Daily work and tests |
| Home edition | `python3 library/tools/build-home-edition.py --zip file.zip` | All pages in one ZIP of about 6 MB, opened from disk |
| Folder edition | `python3 library/tools/build-folder-edition.py --families EXTEND,FILTER` | A few families for one person |
| Single files | `python3 library/tools/build-single.py Loop` | One page in one file; needs a server |

A browser does not start a module worker from a page opened from disk. The home and folder editions therefore change two things in their copies: the worker is started in the older form, and the engine is told its address in another way. The build scripts stop if these changes no longer fit the source.
