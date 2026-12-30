# CDP Frontend

Browser editors for processes of the Composers Desktop Project (CDP Release 8). Each editor page loads a sound or generates one, exposes every parameter of one CDP process as a named control (fixed values, breakpoint curves, pitch rolls, event tables), builds the CDP command from those controls and renders the result in the browser with CDP compiled to WebAssembly. No server-side processing; everything runs in the page.

Version 1 (December 2026) has 524 pages. They cover 479 of the 486 processes in the two CDP manuals, 16 CDP programs that neither manual describes, and a few extensions marked RTX, which go beyond CDP and stand in red in the index. The pages are grouped by CDP's own families.

## Documentation

| Document | For |
|---|---|
| Student guide: [English](docs/student-guide/CDP-Toolbox-student-guide-EN.pdf), [Italian](docs/student-guide/CDP-Toolbox-guida-studenti-IT.pdf) | Using the pages: 50 processes with suggested settings |
| [**White book**](docs/CDP-Frontend-white-book.pdf) (PDF) | How the project is made and why: principles, structure, interfaces, faults, tests, how to repeat the work |
| [Commented library](docs/white-book/CDP-Frontend-commented-library.pdf) (PDF) and [commented process definitions](docs/white-book/definitions/READ-ME-FIRST.txt) (text) | Reading the code |
| [All documents](docs/README.md) | Process list, interface module catalogue, bug lists |

The rest of this file is for people who run, test or extend the code. Contributors and coding assistants also read [AGENTS.md](AGENTS.md). The folder [`archive/`](archive/README.md) holds working papers from the time of building; they are not documentation.


## Layout

```
library/                 the application
  index.html             index of all pages, grouped by CDP family (page list from serve.py)
  <Name>.html            thin pages, one per transformation (about 600 bytes each)
  cdp-lib/
    cdp-lib.js           shared editor library: page shell, interface modules, curve editor,
                         score editor, presets, worker that runs CDP
    cdp-lib.css          shared stylesheet
    engines/core.js      CDP WebAssembly core (Emscripten glue + cdp-core.wasm, base64)
    engines/<mod>.js     CDP side modules (extend, modify, envspeak …), base64
    manual/<key>.js      the CDP manual page shown in each editor
    legal.js             licence notices shown in the page footer
  defs/<key>.js          one definition per process: parameters, ranges, argv order, modes, hooks
  tests/equiv.js         equivalence test: original editor against the library page
  tests/render.js        render test for pages with no original editor: page render
                         against a direct cdp-wasm run, computed response against a noise render
  tests/midi.js          MIDI import: file reader, Monophonic roll, Sequence, Sequence2
  tests/render/          render-test scenarios per page
  tests/scenarios/       test cases per page
  tests/wav/             test sounds
  tests/report-*.json    last test report per page
  tools/build-single.py  builds library/single/ (self-contained copies; not committed)
  tools/build-folder-edition.py  builds a file:// folder edition of chosen families (not committed)
  tools/build-home-edition.py    builds the whole frontend as one file:// folder + ZIP (not committed)
  tools/make-engine-source.py    collects the source code of the CDP engines into the ZIP the home edition includes
  tools/doc-lint.js      checks labels and notes on every page, writes DOC-LINT.md
  tools/extract.py       one-off: extracted the shared assets from the original pages
  tools/manual-filter.py writes cdp-lib/manual/<key>.js for FILTER pages from the CDP manual (cgrofilt.htm)
  tools/manual-distort.py the same for DISTORT pages (cdistort.htm)
  tools/manual-modify.py  the same for MODIFY pages (cgromody.htm)
  tools/manual-group.py   the same for any manual page and list of keys (SFEDIT: cgroedit.htm)
  tools/build-engines.md how the LOGISTIC and EXTSPEAK engines (not in cdp-wasm) are compiled from the CDP8 source
  PILOTS.md              migration record and accepted differences
  DOC-LINT.md            latest doc-lint output
reference/originals/     the original single-file editors (test reference, do not edit)
docs/                    official documentation: white book, student guides, process list, interface module catalogue and map, bug lists
archive/                 working papers and superseded files, kept for the record
```

## Architecture

A thin page contains only script tags:

```
cdp-lib.css → engines/core.js → engines/<side module>.js → manual/<key>.js → legal.js
           → cdp-lib.js → defs/<key>.js
```

The definition calls `CDP.process(def)` (or `CDP.score(def)` for the score editors). The library builds the page from the definition: header with the CDP command name, source section, process fields, curve lanes, Common settings, presets, manual, render section and log. On Render, `cdp-lib.js` writes the input WAVs and any breakpoint or table files into the WebAssembly file system, runs the CDP program with the generated argument list in a Worker, and returns the output WAV.

A definition is mostly data. Example (`defs/bounce.js`, shortened):

```js
CDP.process({
  key: 'bounce', program: 'bounce', argv0: 'bounce', title: 'BOUNCE', processId: 'cdp.bounce.bounce',
  manual: 'bounce', engine: ['bounce'], output: '-f',
  params: [
    {id: 'count', native: 'count', type: 'integer', desc: 'Bounces', range: [1, 100], init: 8},
    {id: 'gap', native: 'startgap', type: 'number', desc: 'Initial gap', unit: 's', range: [.04, 10], init: 1},
    {id: 'trim', flag: '-e', type: 'switch', desc: 'Trim from the start'}
  ],
  argv: ['count', 'gap', 'trim']
});
```

The library's features available to definitions (modes, curve domains, modules, custom worker jobs, second timelines, preset converters) are listed in `library/PILOTS.md` under "Library additions".

Engine faults: a faithful page documents CDP's behaviour in its Engine notes and, where needed, adapts to a fault in a separate layer (`defs/envspeak-faults.js`). Workarounds using CDP-supported modes or data belong in the faithful page as marked options. RTX pages extend CDP behaviour, for example by stitching ENVSPEAK renders at the syllable joins. See AGENTS.md.

## Opening the pages

Serve the repository from a local web server and open a page in Chrome, Firefox or Safari:

```
python3 library/tools/serve.py
# then open http://localhost:8000/  (index of all pages, grouped by CDP family)
# or a single page, for example http://localhost:8000/library/Loop.html
```

`serve.py` turns browser caching off. With `python3 -m http.server`, Safari can keep an old `cdp-lib.js` after you pull or switch branches, and a page that needs the newer library stays blank (empty the cache with Develop › Empty Caches, or Option-Command-E, then reload). If a page cannot start, it now shows the error in place of the editor.

Opening a thin page directly from disk (`file://`) fails, because the browser blocks the render Worker there. The self-contained copies in `library/single/` still start the engine as a module Worker, so they also need a server; tested in Chromium, they fail to render from `file://`. Build them with:

```
python3 library/tools/build-single.py            # all pages
python3 library/tools/build-single.py Loop Sorter  # selected pages
```

The build only moves the stylesheet and scripts inline; it does not change them. A rebuild of the current sources reproduces the previous `single/` files byte for byte.

### Folder edition (open from disk, no server)

To hand pages to someone without a server (for example a student), build a folder edition of one or more CDP families:

```
python3 library/tools/build-folder-edition.py --families EXTEND,FILTER --zip ~/Desktop/CDP-EXTEND-FILTER.zip
```

It writes self-contained copies of every page in those families (grouped as `library/index.html` groups them, RTX pages included), a static `index.html`, and a `README.txt` for the recipient, into `library/folder-edition/<name>/` (not committed), and optionally a ZIP. Only the copies change, in two places: the engine runs as a classic Worker instead of a module Worker, and the engine glue's `import.meta.url` becomes `self.location.href`. The WASM stays embedded as base64, and the definitions and kernels (`defs/filter-kernel.js` …) are copied unchanged. The script checks each copy for anything left that would load from the network. Tested in Chromium from `file://`: every page loads with no network request and renders.

### Home edition (the whole frontend, open from disk)

To hand out every page at once, as one folder that works from disk:

```
python3 library/tools/make-engine-source.py /tmp/engine-source.zip
python3 library/tools/build-home-edition.py --version 1.0 --engine-source /tmp/engine-source.zip --zip ~/Desktop/CDP-Toolbox-1.0.zip
```

It copies the pages, `index.html`, `cdp-lib/`, `defs/`, `test-sounds/` and `wavetable/` into `library/folder-edition/CDP-Toolbox/` (not committed) with the normal layout, so the shared engines are stored once (ZIP about 13 MB with the source). It adds `Open CDP Toolbox.html` (forwards to the index), a `README.txt` for the recipient, the student guides from `docs/student-guide/` (PDF exports of the two Claude Docs), and `LICENCES/` with the licence texts and the source code of the CDP engines, which the LGPL requires when the engines are given to other people. The copy gets the same two engine changes as the folder edition, plus: the index carries its page list inline (no `pages.json`), `wavetable/` moves inside `library/` (Safari does not let a `file://` page load from a parent folder), and RTX MORPH WORKSPACE's test sounds also come as `test-sounds/<name>.js`. The script stops if a patch no longer applies. Tested from a fresh unzip in Chromium (every page, compared with the served pages) and in Safari on macOS (index and 15 pages render).

The ZIP is not committed. Each version given to students is a GitHub Release of this repository (tag `toolbox-v1.0` and so on) with the ZIP attached. While the repository is private, students cannot open the Release: send them the ZIP.

Pages do not work inside sandboxed file previews that block Workers (for example the Claude app's file preview).

## Testing

Requirements: Node 18 or later, and Playwright with Chromium.

```
npm install
npx playwright install chromium
```

Run the tests for a branch (automatic choice of what to test, several pages at the same time):

```
node library/tests/run.js              # picks the tier from the files changed against origin/main
node library/tests/run.js --smoke      # one scenario on every page (a few minutes)
node library/tests/run.js --full       # every scenario on every page
node library/tests/run.js --pages Loop,Sorter
node library/tests/run.js --dry-run    # show what would run
```

The tiers and the rules for when to run what are in AGENTS.md ("Test routine"). The runner calls the two test scripts below, one process per page, and judges an equivalence test against the committed `report-<page>.json`: a scenario must give the same result as recorded there.

Run the equivalence test for one page:

```
node library/tests/equiv.js Bounce --render
node library/tests/equiv.js Bounce --render --out library/tests/report-bounce.json
node library/tests/equiv.js Loop --only "scatter"      # run matching scenarios only
```

For each scenario in `library/tests/scenarios/<page>.js` the test opens the original editor (`reference/originals/<Page>.html`) and the library page in headless Chromium, applies the scenario to the original through its own preset functions, loads that preset into the library page, and compares the CDP argument list, the breakpoint and table files, the validation message, the visible controls per mode and, with `--render`, the rendered audio (fmt and data chunks and PEAK values). Lines marked `DIFF` are differences; the accepted ones are listed in `library/PILOTS.md`. A few scenarios use unseeded randomness in CDP (EXTEND LOOP `-s`, SCRUB); for those only the command is compared.

Options: `EQUIV_NEWPAGE=single/Loop` tests a single-file build in place of the thin page; `EQUIV_ORIG=<folder>` uses another folder of originals.

All pages, with the reports stored as the new committed baseline: `node library/tests/run.js --full --save-reports`.

Pass the page name as the page file is spelled (`PulserMulti`); the scenario file is the lower-case form (`pulsermulti.js`).

Pages without an original single-file editor use the render test instead:

```
node library/tests/render.js Userbank --out library/tests/report-userbank.json
node library/tests/render.js Wave
```

For each scenario in `library/tests/render/<page>.js` it loads the scenario into the page through its preset, checks the validation message, the argument list and table files, renders in the page and runs the same command directly in cdp-wasm 0.7.0 under Node (`npm install` provides it). The tests compare the audio byte for byte for repeatable processes. For Clicknew and Clicks they verify the onset positions, pulse lengths and silence between clicks in both runs. The runner also compares TSCONVERT text and NEWSCALES numbered WAVs. The SYNFILT test prepares a script in the browser and runs it with the installed desktop executable when available. Without it, the suite verifies the script export and reports the native run as skipped. Scenarios with `response` render white noise and compare the measured magnitude response with the page's computed one.

Documentation lint: `node library/tools/doc-lint.js`.

## Adding a transformation

1. **Engine.** Check whether the CDP program is already in a side module in `library/cdp-lib/engines/` (`extend.js` covers most EXTEND processes). A new side module is the base64 of the compiled `.wasm`, assigned as `CDP_ENGINE['<mod>.wasm']="…"`, in the same form as the existing files.
2. **Manual.** Add `library/cdp-lib/manual/<key>.js` with `CDP_MANUAL['<key>']="…"`: the HTML of the process's page in the CDP Release 8 documentation.
3. **Definition.** Write `library/defs/<key>.js`. Take the argument order, flags, ranges and modes from the CDP usage text, and check them against the engine (render the limits; the manual is not always right). Follow the label and layout rules in AGENTS.md.
4. **Page.** Copy a thin page (for example `library/Bounce.html`), change the title, the side module, the manual and the definition script.
5. **Interface modules.** First look for an existing module in `docs/CDP-interface-modules.md` ("Using a module in a definition" has an example for each). If the page needs a new reusable editor, add it to `cdp-lib.js` and register it in the catalogue and in `docs/Interface-module-map.md`/`.html` in the same pull request (see AGENTS.md).
6. **Checks.** Run `doc-lint.js`. `equiv.js` needs an original editor to compare with, so it does not cover a new page; check the generated commands and renders by hand (or against native CDP) and record the checks in `library/PILOTS.md`.

## Credits and licences

CDP, its programs and its manual are the work of Trevor Wishart, Richard Dobson and the other contributors of the [Composers Desktop Project](https://www.composersdesktop.com/). The programs run in the browser thanks to [cdp-wasm](https://github.com/cdp-wasm-suite/cdp-wasm) by Oliver Larkin. CDP Frontend is an independent, non-profit project by RaToX and is not a CDP product.

The CDP Frontend code (the pages, `library/cdp-lib/cdp-lib.js` and the other shared code, `library/defs/`, `wavetable/`, tools and tests) is Copyright (c) 2026 RaToX and licensed under the GNU Lesser General Public License, version 2.1 or later. The full text is in [`LICENSE`](LICENSE). Some of this code is translated from the CDP8 C source, which has the same licence.

This licence does not cover:

- **The CDP manual texts**: `library/cdp-lib/manual/`, and the copies inside `reference/originals/`. They are copied from the CDP Release 8 documentation, are shown on the pages with a link to the original, and belong to the Composers Desktop Project and their authors. The LGPL does not apply to them, and no licence for them was found: anyone who wants to reuse them should ask the Composers Desktop Project.
- **The test sounds**: `library/test-sounds/` and `library/tests/wav/`.
- **The engines and their glue**, which keep their own licences:

The CDP programs (compiled to WebAssembly in `library/cdp-lib/engines/`) are licensed under the GNU LGPL 2.1 or later. The JavaScript glue around them comes from an MIT-licensed CDP WebAssembly package; its notices are in `library/cdp-lib/legal.js` and are shown in every page footer.
