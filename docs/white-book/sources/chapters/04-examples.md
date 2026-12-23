# Four commented examples

These examples show the complete path from a CDP command to a page. The code is printed as it is in the repository, followed by an explanation. Readers who do not program can go on to [](#The faults). All other files are printed with comments in the two companion documents.

## Example 1: a process with plain parameters (Bounce)

BOUNCE repeats a sound at shorter and shorter intervals. All its values are fixed numbers. The definition contains only data, apart from the last entry.

{{file:library/defs/bounce.js}}

- The first two lines give the CDP command. Every definition begins this way.
- `processId` is the name written into presets. It must never change.
- `output: '-f'` writes the flag for 32-bit float output directly before the output name. This gives `-f/out.wav`.
- In `params`, `native` is the name used by CDP. A parameter with a `flag` is optional for CDP.
- `argv` repeats the names in the order of the command.
- `readout` computes the first onsets and prints them below the fields.

The test of this page is as short as the definition. Each line is a preset. The test loads it into the original editor and into the page and compares command, files and sound.

{{file:library/tests/scenarios/bounce.js}}

## Example 2: a family with shared helpers (Blur)

Many spectral processes differ only in their parameters. The file `spectral-common.js` holds what they have in common: how an analysis file is loaded, how limits follow from the number of windows and channels, how the result is saved and heard. The definition of BLUR BLUR then needs only a few lines.

{{file:library/defs/blurblur.js}}

- `S.process` takes the family, the key, the program and its first word, then the rest of the definition.
- `S.result` adds the analysis result with its buttons for `.ana`, `.pvx` and WAV.
- `S.curve('blurring', …)` makes a curve whose upper limit is the number of windows of the loaded file.
- The mode, the timeline and the labels are filled in by the shared file.

For comparison, this is the part of the shared file that defines the helpers.

{{lines:library/defs/spectral-common.js:1:34}}

## Example 3: a page with its own module and a fault check (Clicknew)

CLICKNEW places clicks at given times. CDP reads the times from a text file. The definition contains a small interface module, a parser for the text, checks and notes.

{{file:library/defs/clicknew.js}}

- `parseTimes` accepts the text a user may bring from elsewhere. It refuses what CDP would refuse.
- `CDP.modules.clickOnsets` is the module. It holds the list `times` and returns the functions the page needs: `mount`, `render`, the check, `save`, `restore` and `argument`.
- `argument(tables)` is the link to CDP. It puts the text into `tables` under a file name and returns this name for the command.
- In the definition, `modules` mounts the module and `argv` places its file in the command.
- `check` asks the fault file first. The float output of CLICKNEW is faulty (CLICKNEW-001), so the page does not allow it and says why.
- `importPreset` reads presets from the time when the page was a separate editor.
- Each entry in `notes` has a register number, which is not shown, and a text, which is.

CLICKNEW makes a new random click at each run. Two renders are therefore never identical, and the usual comparison does not work. The test measures what must be true instead: the clicks stand at the right samples, they are all equal and there is silence between them.

{{file:library/tests/render/clicknew.js}}

## Example 4: an engine fault kept apart from the editor (Iterated)

FILTER ITERATED stops with an error when the source is longer than about two seconds. The cause was found in the source code. CDP subtracts the memory it needs from the memory it has. The result is stored in a number that cannot be negative, so it becomes very large and the check does not work. CDP has an environment variable that gives the program more memory.

The page uses this variable. The rule is in a file of its own.

{{file:library/defs/iterated-faults.js}}

- `floatsNeeded` repeats the calculation of the C program.
- `env` returns the variable only when the normal memory is too small. Short sources run exactly as in CDP.
- `check` handles what cannot be repaired: a source that is too long even for the largest setting, and a delay so short that CDP never finishes.
- `transform` adds the variable to the finished command.

The definition of the page refers to this file in three places: in `check`, in `transformCommand` and in the readout. If the file is removed, the page works as before, with CDP's fault. When CDP is corrected, that is all that has to be done.

The test for this fault (`library/tests/render/iterated.js`) also runs the same command without the variable and expects the CDP error. If a future engine no longer fails, the test will say so, and the layer can be removed.
