TASK: SUBMIX pilot, 4 pages, for the CDP Frontend

You are working in the git repository in the current folder (~/Documents/ChatGPT/CDP Frontend RATOX/RaToX-CDP-Frontend). It is a browser frontend for the Composers Desktop Project (CDP Release 8): one editor page per CDP process, rendered in the browser with CDP compiled to WebAssembly. Your task is to add the first four pages of the CDP family SUBMIX. This is a pilot: the owner will judge from it whether you build the remaining 20 SUBMIX pages.

1. GIT RULES (follow exactly)

- Work only in this folder. Do not touch any other clone on this computer. Do not switch branches here except to create your own.
- Start with:
    git checkout main
    git pull
    git checkout -b chatgpt/submix-pilot
- Commit only on chatgpt/submix-pilot. Never switch to another branch, never merge, never rebase, never force-push, never commit to main.
- Commit in small steps with plain commit messages (for example "SUBMIX: MERGE page").
- Push only your own branch: `git push -u origin chatgpt/submix-pilot`. Then open a pull request to main. Never merge it: Claude reviews before merge.
- Use the pull request description from section 8. Do not commit it as a file.

2. READ FIRST, IN THIS ORDER

1. AGENTS.md: the project rules. They win over anything older in docs/.
2. README.md: layout, how pages are built, "Adding a transformation".
3. docs/CDP-interface-modules.md: the "Named modules" table and "Using a module in a definition". Reuse modules; do not build new ones (see section 5).
4. Model pages, read them fully before you write anything:
   - library/SfeditJoin.html, library/defs/sfedit-common.js, library/defs/sfeditjoin.js, library/tests/render/sfeditjoin.js (several input sounds with Labelled sources; shared family file; fault notes).
   - library/defs/modify-common.js and two MODIFY definitions with modes and curves, for example library/defs/loudness.js and library/defs/convolve.js.
   - library/PILOTS.md, the SFEDIT and MODIFY sections, for how a family is recorded.

3. THE FOUR PAGES

Build these SUBMIX processes (program `submix`), one page each:

| CDP process | Page | Definition | Why it is in the pilot |
|---|---|---|---|
| SUBMIX MERGE | library/SubmixMerge.html | library/defs/submixmerge.js | two input sounds, numeric options (-s stagger, -j skip, -k skew, -b start, -e end) |
| SUBMIX CROSSFADE | library/SubmixCrossfade.html | library/defs/submixcrossfade.js | two inputs, 2 modes |
| SUBMIX BALANCE | library/SubmixBalance.html | library/defs/submixbalance.js | two inputs, a time-varying balance function (breakpoint curve and its file) |
| SUBMIX INTERLEAVE | library/SubmixInterleave.html | library/defs/submixinterleave.js | any number of mono inputs, multichannel output |

Do NOT build SUBMIX MIX or any process that reads or writes a mixfile in this pilot. A mixfile editor is a new interface module and will be designed separately.

Shared family file: library/defs/submix-common.js, modelled on defs/sfedit-common.js: SUBMIX_KERNEL (program to engine side module, here submix → ['submix']), SUBMIX_CMD(program, argv0), and SUBMIX_COMMON with note(id, text) and paths(name, command) (the CDP path is "Time domain › SUBMIX › <NAME>"). Every SUBMIX page takes program, argv0 and engine from SUBMIX_CMD, so a corrected engine can be swapped in at one place later.

Each thin page: copy library/SfeditJoin.html and change the comment, the title (for example "SubmixMerge · CDP Toolbox"), `<meta name="cdp-family" content="SUBMIX">`, the engine script (cdp-lib/engines/submix.js), the manual script and the two defs scripts. Editor title in the definition is upper case: 'SUBMIX MERGE'. processId: 'cdp.submix.merge' and so on.

4. ENGINE AND MANUAL

- Run `npm install` once (it installs cdp-wasm 0.7.0 and Playwright). If the tests later say a browser is missing, run `npx playwright install chromium`.
- Engine: check whether library/cdp-lib/engines/submix.js exists. If not, find submix.wasm inside node_modules/cdp-wasm and write library/cdp-lib/engines/submix.js in exactly the form of library/cdp-lib/engines/sfedit.js: first line `window.CDP_ENGINE=window.CDP_ENGINE||{};`, second line `CDP_ENGINE['submix.wasm']="<base64 of the file>";`. Use the file from cdp-wasm 0.7.0 unchanged.
- Manual: the SUBMIX chapter of the CDP manual is cgromixr.htm, in the owner's CDP installation under /Users/ratox/cdpr8 (find it with `find /Users/ratox/cdpr8 -iname cgromixr.htm`). Write the four manual files with
    python3 library/tools/manual-group.py <path>/cgromixr.htm submixmerge=MERGE submixcrossfade=CROSSFADE submixbalance=BALANCE submixinterleave=INTERLEAVE
  The anchors are the ids of the <h2> entries in that file; check them first and adjust if they differ. If you cannot read the file, stop and ask the owner.

5. HOW TO BUILD EACH DEFINITION

- Take the argument order, flags, modes and ranges from the CDP usage text (run the engine with no arguments or wrong arguments to see it, as the render tests do) and from the CDP8 source if needed (github.com/ratoci/CDP8, folder dev/submix/, or ask the owner). Check every limit against the engine by rendering at and beyond it. The manual is not always right.
- Labels: every CDP parameter gets a named control with the exact native name or flag and its engine-accepted range in parentheses, for example `Second sound entry (-s stagger, 0 s to length of sound 1)`. Units, mode-dependent bounds and meaningful states included. No free-text field for extra flags.
- Several input sounds: use the Labelled sources module (see defs/sfeditjoin.js). Give each role its CDP name (for example 'First sound (sndfile1)', 'Second sound (sndfile2)'). Add a `check` that blocks rendering with a clear message where CDP needs matching channel counts or sample rates.
- INTERLEAVE: the list form of Labelled sources (`more`, `min`), mono inputs only, with a check; the output has one channel per input.
- BALANCE: the balance function is a number or a breakpoint file. Use the existing curve lane (Type 1 breakpoint curve) on the source clock, the same way other pages expose a parameter that can be fixed or time-varying. Set `dataPanel: true` so the Data files panel before Render shows the breakpoint file exactly as CDP reads it and accepts a pasted file.
- Any page that writes a data file sets `dataPanel: true`.
- Recurring controls (duration, channels, gain, splice, seed) go in the Common settings block, in the same order as on other pages.
- Process-specific code stays in defs/. Do not edit cdp-lib/cdp-lib.js, cdp-lib.css, engines/core.js, legal.js, index.html, serve.py, the test runners or the test sounds. If a page cannot be built without such a change, stop that page, describe what is missing and why in your final answer, and continue with the others.
- If an existing module almost fits, do not change it in this pilot. Describe what it would need instead.

6. FAITHFULNESS AND FAULTS

- These pages are faithful CDP pages: they expose what the CDP engine does, including its faults. Do not "fix" CDP behaviour in the page.
- When the engine misbehaves (wrong output, a crash, a range that differs from the manual, a manual that is wrong), record it with an ID SUBMIX-001, SUBMIX-002, … in two places:
  a) in the page's notes, via SUBMIX_COMMON.note('SUBMIX-001', '<category>. <plain description: what you ran, what CDP did, what the page does about it>'), as in defs/sfeditjoin.js (SFEDIT-007);
  b) in docs/CDP-interface-modules.md, in a new section "SUBMIX · engine observations", placed and formatted like the existing family sections (for example the HOUSEKEEP or SYSUTILS ones).
- A workaround that uses a CDP-supported option or mode may go in the page as a marked option that names the fault it handles and the command it sends. Anything beyond CDP is not part of this task.
- Never remove or weaken a working control to avoid a fault.

7. TESTS AND CHECKS

- Add one render-test scenario file per page in library/tests/render/<key>.js, modelled on library/tests/render/sfeditjoin.js: the default case, every mode, each option at a non-default value, limits, and at least one blocked case (`problem: '<exact message>'`). Use the test sounds in library/tests/wav/ (mono-a.wav, mono-b.wav, stereo.wav, gaps.wav …). A page without scenarios is not tested.
- Run, from the repository root:
    git fetch
    node library/tests/run.js
  It must end with "All passed." It should choose the "pages" tier. If it chooses "full", you changed a shared file: find out which and undo it. Never skip, disable or loosen a scenario to make a run pass.
- Run `node library/tools/doc-lint.js` and fix what it reports for your pages. Commit the regenerated library/DOC-LINT.md.
- Add a SUBMIX section to library/PILOTS.md (what was built, engine source, what the tests cover, faults found), and add SUBMIX to the page counts and family list in README.md.
- Docs: if a page uses an interface module, add the page name to that module's "pages that use it" list in docs/CDP-interface-modules.md and docs/Interface-module-map.md and .html.
- Check by hand in a browser: `python3 library/tools/serve.py`, then open http://localhost:8000/ and each new page; load a sound, render, play. The pages do not work inside sandboxed previews.

8. FINISH

In your final answer give:
- the branch name and the list of commits;
- the last lines of the run.js output (tier, page count, time, result);
- the SUBMIX fault IDs you recorded, one line each;
- anything you could not build and what it would need;
- the pull request link and its description, with the title "SUBMIX pilot: MERGE, CROSSFADE, BALANCE, INTERLEAVE" and the run.js lines included.

Writing style for labels, notes and docs: plain, precise, restrained. No marketing tone, no inflated adjectives. Say "timepoint", not "line"; curve shapes are "Step / Linear / Curved".
