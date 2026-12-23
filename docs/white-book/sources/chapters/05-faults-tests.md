{{part:Faults and tests:The project showed where the CDP programs differ from their manual, and where they fail. This part explains how such faults were found and treated, and how the pages themselves are tested.}}

# The faults

## Why there is a register

Each page was checked against the source code and the running program. Differences appeared in almost every family. The register collects them under a number, for example `BANK-001`. At the end of version 1 it had 554 numbers. It is printed in [](#The fault register).

A number does not always mean a bug. The entries are of four kinds:

1. **Faults of the program**: a crash, a wrong result, an option that does nothing.
2. **Differences between manual and program**: another default, another limit, a missing option.
3. **Behaviour worth knowing**: a random process without a seed, a value that is read only at the start of each event.
4. **Limits of this build**: a program that is missing from the engine or shows an error in another way than on the desktop.

## How a fault is examined

1. The effect is reproduced with the shortest possible command.
2. The place in the C source is searched and noted with file and function.
3. A decision is made about the page: explain it, block the setting, or go around it with a means CDP offers.
4. A test scenario is written that contains the fault.

Example 4 in [](#Four commented examples) shows the third and fourth step.

## How the pages treat faults

| Case | What the page does | Example |
|---|---|---|
| CDP crashes or never ends | Blocks the setting and explains it | FILTER ITERATED, delay below half a sample |
| CDP offers a way around | Uses it and mentions it in the notes | FILTER ITERATED, long sources |
| CDP stops after writing the file | Keeps the finished file | SPECFNU, modes 7, 21 and 22 |
| The sound differs from the manual | Leaves the sound, describes it | FILTER VARIABLE, crossed modes |
| An option has no effect | Shows it with a note | FILTER BANK, gain |

## Two lists for the authors

At the end of version 1 the faults of the programs were tested again outside the browser, on a native Linux build of CDP8 (commit 28bc42c), and with cdp-wasm 0.7.0 and 0.8.1. The result is two lists, one for each project. They are dated 23 December 2026. At the time of writing RaToX had not yet reviewed them, and nothing had been sent.

The important result for the engine is that almost all faults are in the original programs and not in their translation to WebAssembly. One confirmed fault belongs to cdp-wasm itself: text files that a program leaves open come out empty.

Both lists keep apart what was confirmed in the native build and what was not. An unconfirmed entry was seen in the browser engine and may have another explanation. The lists are printed in full in [](#The two bug lists).

# The tests

## What is compared

The central test is simple. The page renders a sound. The same command is run directly in cdp-wasm, without the page. The two files must be identical, byte for byte. If they are, the page adds nothing and loses nothing.

There are two test programs:

| Program | For | Reference |
|---|---|---|
| `library/tests/equiv.js` | The 36 pages that began as separate editors | The original editor |
| `library/tests/render.js` | All other pages | A direct run of cdp-wasm in Node |

Both open the page in a real browser (Chromium, controlled by Playwright) and set the values through a preset.

A scenario can check:

- the command, word by word, and the text of every data file;
- the message for a wrong setting, and that Render is disabled;
- the rendered file against the direct run;
- a filter response computed by the page against rendered noise;
- a text result;
- the package handed to another page;
- on spectral pages, the analysis of a WAV and the return to WAV.

Processes with random values that cannot be repeated are compared by length and format, or by a measurement made for that process.

## The three sizes of a run

`node library/tests/run.js` looks at the changed files and chooses:

| Tier | When | What runs |
|---|---|---|
| pages | Files of some pages changed | All scenarios of these pages, one scenario of every other page |
| full | A shared file changed | All scenarios of all pages |
| smoke | Only documentation changed | One scenario per page |

The runner ends with "All passed." or with the list of failures. Its last lines are copied into the pull request.

Some parts have tests of their own: `housekeep.cjs` for the HOUSEKEEP pages, `rtxsynfilt.js`, `rtxmorphworkspace-test.js` and `rtxrepitchgetpitch-test.js` for three RTX pages, `theme.js` for the colours and `wavetable/tests/` for RTX Cycles.

`library/tools/doc-lint.js` opens every page and checks labels and notes: whether each control shows its CDP name and range, whether the same parameter has the same description everywhere, whether the manual is present. Its report is `library/DOC-LINT.md`.

## What the tests do not show

- They do not judge the sound. A page can be exact and the process still be used badly.
- They run in Chromium. Safari and Firefox are tried by hand on a selection of pages.
- They prove agreement with cdp-wasm. Agreement with CDP on a Mac or PC was tried only in single cases.
- They do not show whether a gesture feels right. That is the purpose of the hand tests.
