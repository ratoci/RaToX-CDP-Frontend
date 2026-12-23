{{part:Continuing the work:Practical instructions: how to run the project, add to it, or start a similar one, and which questions version 1 leaves open.}}

# How to replicate the work

This chapter gives the steps in order. Part A runs the existing project. Part B adds a page. Part C adds a new interface. Part D builds the engine. Part E starts the whole project again from nothing.

## What is needed

| Tool | For |
|---|---|
| The repository `RaToX-CDP-Frontend` | Everything |
| A current browser: Chrome, Safari or Firefox | Using the pages |
| Python 3 | Local server and build scripts |
| Node 18 or later, with npm | Tests |
| Git | History and branches |
| The source code of CDP8 | Reading arguments, limits and behaviour |
| The CDP Release 8 manual | The text shown on the pages |
| Emscripten 6.0.2 | Only for compiling engines |

## A. Run it

1. Get a copy of the repository.
2. In a terminal, go to its folder and start the server:

```
python3 library/tools/serve.py
```

3. Open `http://localhost:8000/`. The index appears.
4. Open a page, load a sound from `library/test-sounds/` and press Render.

The server switches off the browser's cache. Another server may show an old version of the library after an update.

To run the tests:

```
npm install
npm install --no-save cdp-wasm@0.7.0
npx playwright install chromium
node library/tests/run.js --pages Bounce,Userbank
```

The last line should read "All passed."

## B. Add a page for a CDP process

1. **Read.** Find the program in the CDP8 source. The family programs are in `dev/<family>/`, the later ones in `dev/science/`, `dev/standalone/`, `dev/standnew/` and `dev/new/`. For the family programs the number of modes, the limits and the defaults are in `dev/cdp2k/tklib1.c`, and the order of the flags in `dev/cdp2k/parstruct.c`. The other programs contain all of this themselves.
2. **Try.** Run the command in cdp-wasm with a short sound. Try the lowest and the highest value of each parameter. Note every difference from the manual.
3. **Engine.** Look for the program in `library/cdp-lib/engines/`. If it is missing, take the `.wasm` file from the npm package and store it as text:

```
P=crystal
printf "window.CDP_ENGINE=window.CDP_ENGINE||{};\nCDP_ENGINE['%s.wasm']=\"%s\";\n" \
  $P "$(base64 -w0 $P.wasm)" > library/cdp-lib/engines/$P.js
```

4. **Manual.** Make `library/cdp-lib/manual/<key>.js` with `library/tools/manual-group.py`.
5. **Definition.** Write `library/defs/<key>.js`. Begin with a definition of the same family. Take the parts from the table in [](#The parts of a definition).
6. **Page.** Copy a page file of the same family and change the title, the engine, the manual and the definition.
7. **Test.** Write `library/tests/render/<key>.js` with at least one scenario per mode, one with a curve and one for each error message.
8. **Notes.** Enter each difference in `notes`, and in the register in `docs/CDP-interface-modules.md`.
9. **Run** `node library/tests/run.js`, then `node library/tools/doc-lint.js`.
10. **Use it.** Open the page, load three different sounds and try every control.

## C. Add a new interface module

First look in the catalogue ([](#Catalogue of the interface modules)) for a module that fits or almost fits. An option added to an existing module is better than a second module.

If a new one is needed:

1. Describe the process in one sentence without using the names of its parameters. If this sentence contains a picture, begin there. TRANSIT: "repetitions of a sound travel along a straight line past the listener".
2. Read in the source which numbers the program computes from the parameters: times, positions, levels.
3. Decide which of them can be shown exactly before the render.
4. Draw the page in plain text. Say what each drag changes. Show the note to the person who will use the page.
5. Write the calculation as a separate function without drawing. Compare it with the output of CDP for many random settings. For TRANSIT 1,494 cases were compared, for TANGENT 400.
6. Add the drawing and the gestures. Keep fields for every value.
7. Return the functions `mount`, `update`, `problem`, `argument`, `save` and `restore`.
8. Enter the module in the catalogue and in the module map.

Keep the plain page. The new interface becomes a second page with the same `processId`, so that presets can move between them.

## D. Build or correct an engine

These are the commands with which the three programs missing from cdp-wasm were compiled.

{{section:library/tools/build-engines.md:Build}}

To use a corrected CDP program:

1. Change the C source in a branch of CDP8.
2. Compile the one program as a side module.
3. Store it under a new name in `library/cdp-lib/engines/`.
4. Name it in the definition or in the kernel file of the family.
5. Run the tests of these pages. Look at each difference and decide whether it is the correction.
6. Remove the fault layer that is no longer needed.

A side module must fit the core with which it is loaded. The pages use the core of cdp-wasm 0.7.0.

## E. Start again from nothing

The project could be rebuilt for CDP or for another collection of command-line programs. This is the order that would save the most time, given what is now known.

1. **List the processes** with their arguments, modes and file types. Mark which data types each one reads and writes.
2. **Make one program run in a browser worker**, with an input file, an output file and its printed text.
3. **Write the shared library at once**, for three processes: one with plain values, one with curves, one with a table. In this project the library came after 36 pages, and all of them had to be rebuilt.
4. **Write the comparison test before the fourth page.** It made all later changes safe.
5. **Fix the rules**: labels, order of controls, names, treatment of faults. Write them in one file that everybody reads first.
6. **Build plain pages for all processes**, family by family. This gives a usable whole early and shows which processes need more.
7. **Decide about files between pages early.** Links added one at a time had to be replaced later.
8. **Design the special interfaces last**, one at a time, on top of the plain pages.
9. **Test by hand continuously**, with sounds that are really used.

The effort is not in the number of pages. It lies in reading the source of each program and in the few interfaces that cannot be copied.

## Working with AI assistants

These habits proved useful:

- Give the assistant the rules file first, then the catalogue, then one brief.
- Ask for facts from the source, with the file name, before asking for a design.
- Ask for one pull request per family, and for stop rules instead of improvised solutions.
- Let one assistant review the work of another.
- Accept only results that were run. A statement about a program is not a test of it.
- Keep decisions in a file. An assistant does not remember the last session.
- Do not let two of them change the shared code at the same time.

# What is open

## Known gaps in version 1

- Seven processes of the manual have no page, as explained in [](#The project in brief).
- The dark appearance, the WAV input of the spectral pages and the last check of all pages were tested in Chromium. The hand test in Safari was still open on 23 December.
- About 220 of the 524 pages are marked as checked by hand in the process list.
- The bug lists have not been reviewed or sent.
- The CDP manual text shown on the pages belongs to the Composers Desktop Project. No licence text for it was found, and the LGPL of the Frontend does not cover it.

## Version 2

In version 2 the pages become objects that can be connected. A result will flow into the next process through a cable, and extracted data such as pitch, formants or envelopes will be routed in the same way as sound.

What exists already for this:

- `CDP.package` describes files with types and names.
- Every module can supply and receive its data as text.
- The command of each page is complete and can be run without the page.

What is missing:

- Each page must declare which files it reads and writes in each mode. This was postponed to version 2, so that version 1 stays simple.
- Pages with several inputs cannot yet receive a package for each of them.
- A place where the objects are arranged and their connections saved.

Other ideas noted during the work: a pitch trace that can be sent to every pitch parameter, a staff for the chords of the texture editor, a tool for shifting parts of a spectrum by hand in RTX Morph Workspace, the interpolation between frames in RTX Cycles.
