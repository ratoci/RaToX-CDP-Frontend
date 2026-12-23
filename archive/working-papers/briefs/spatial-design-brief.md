# TASK: Design proposal for MULTICHANNEL and M-C TOOLKIT interfaces (no code)

You are working in the git repository in the current folder (~/Documents/ChatGPT/CDP Frontend RATOX/RaToX-CDP-Frontend). It is a browser frontend for the Composers Desktop Project (CDP Release 8): one editor page per CDP process, rendered in the browser with CDP compiled to WebAssembly (cdp-wasm).

The owner wants a serious, new effort on spatialization interfaces for two CDP families: **MULTICHANNEL** (31 processes) and **M-C TOOLKIT** (11 processes). This task is a **design proposal only**. Write no code, change no page, definition or test. The owner and Claude will review the proposal before anything is built.

## 1. Git rules (follow exactly)

- Work only in this folder.
- Start with:
      git checkout main
      git pull
      git checkout -b chatgpt/spatial-design
- Commit only on `chatgpt/spatial-design`. Never commit to main, never merge, never rebase, never force-push.
- Your only output file: `archive/working-papers/design-notes/spatial-design.md`. Add nothing else.
- Push with `git push -u origin chatgpt/spatial-design` and open a pull request. If push or login fails, stop and tell the owner; they push with GitHub Desktop. Never merge. Claude reviews before merge.

## 2. Read first

1. `AGENTS.md` (project rules; they win over older docs).
2. `README.md` (page layout, how a definition becomes a page).
3. `docs/CDP-interface-modules.md`: the "Named modules" table and "Using a module in a definition". Note especially: Type 1/2/3 curves, Output timeline, Ordered list, File or auxiliary table, Speaker sets, Pan lane, Labelled sources, Named file list, Output file list, Printed result, Event prediction, Delay tap editor, Engine-fault layer, Render record.
4. `archive/working-papers/briefs/spatial-usage-reference.md`: the verbatim CDP usage text of every process in both families, extracted from the CDP8 source. **This is your only source for parameter names, modes, ranges and data-file formats.** Do not invent parameters, flags, ranges or file formats. If the text is unclear, write it as an open question.
5. Model pages with a spatial or multi-file element, for how existing modules look: `library/defs/tapdelay.js` (Delay tap editor), `library/defs/newtex.js` and `library/defs/wrappage.js` (Speaker sets, multichannel output), `library/defs/space.js` (MODIFY SPACE, stereo), `library/Chord.html` + `library/RTXChord.html` (your earlier approved work: faithful page plus RTX page).

## 3. Project conventions you must respect

- **Families stay separate.** MULTICHANNEL and M-C TOOLKIT are CDP's own families. Do not merge them or invent new groups. Shared design elements are fine; the page lists and family pages stay separate. TANGENT and TRANSIT are sub-groups inside MULTICHANNEL.
- **Faithful page vs RTX page.** Each process gets a faithful page: CDP's own parameters and data files, historically correct, with CDP engine bugs flagged inside the page (never worked around by changing the editor). Improvements outside the CDP tradition go to separate `RTX<Name>` pages, which may add their own DSP, still within CDP's way of working. Say clearly which of your ideas belong to which.
- **Naming.** Say "timepoint", not "line", for a row of time-varying data. Curve shapes are "Step / Linear / Curved" (not "glissando").
- **Engine availability.** Some programs may not be built in cdp-wasm 0.7.0. A quick check suggests MCHITER (the frontend has a JS engine `library/cdp-lib/engines/mchiter.js`), MCHSTEREO, MCHZIG, MTON, TEXMCHAN and FRAME may be missing. Do not resolve this; list it as a dependency.
- **Language.** Plain, precise, technical. No marketing tone, no "immersive", "revolutionary", "seamless". Describe what the user sees, what they drag or type, and what file or argument it writes.

## 4. What the proposal must contain

### A. Process inventory (both families)
One table per family, one row per process (and per mode where modes differ in data): command, modes, inputs (number of sounds, channel count), output channel count, parameters (time-varying ones marked), data files and their format in one line. Take all of it from the reference file. Mark processes that are not spatial (for example NJOIN, RMSINFO, SFPROPS, CHANNELX) as "utility: standard page, no spatial editor" so they need no design work.

### B. Two or three distinct design approaches
Each approach is a different way to handle the four spatial tasks:
1. **Speaker layout**: number of output channels, ring numbering (CDP's default), bilateral and BEAST numbering (see FRAME SHIFT modes 5 and 8), ambisonic decoding layouts (FMDCODE). How the layout is shown and set.
2. **Path drawing**: entering positions and routes (for example MCHANPAN mode 1 pan-data triples `time position pantype`; FRAME SHIFT snake lists; TRANSIT and TANGENT path parameters; SPIN; ABFPAN orbit).
3. **Motion over time**: how position, rotation speed, spread, focus and other time-varying values are edited against output time, and how the user hears and sees the result before and after rendering.
4. **Editing**: selecting, moving, inserting and deleting timepoints; numeric entry; snapping to speakers; undo; import and export of the CDP data file.

For each approach give: a short description, a sketch in text or ASCII, which processes it serves well and which badly, and a concrete mapping table: **UI element → CDP argument or data file → exact format written**. Every row must cite a parameter or file that exists in the reference.

### C. Module reuse
A table: which existing named modules are reused as they are, which need an extension (say what), and which modules are new. For each new module give a name, its contract in two or three sentences (as in the catalogue), and the processes that use it. Prefer few new modules shared by many processes.

### D. Faithful vs RTX
For each approach, what goes in the faithful pages and what is an RTX idea (for example a 2-D drag-and-listen panner that writes CDP pan data would be faithful if it writes only CDP's format; a binaural preview or a different panning law would be RTX). Note where CDP's own limits (fixed 8-channel arrays in TRANSIT, mono-only inputs, ring numbering) shape the interface.

### E. Preview and monitoring
How the owner monitors a 4-, 8- or 16-channel result on stereo headphones or laptop speakers (for example a channel meter ring, solo per speaker, a stereo fold-down for listening only). Keep it separate from the rendered file. State what is faithful and what is RTX.

### F. First prototype
Recommend one or two processes to build first, with reasons (coverage of shared modules, engine availability, usefulness). Give the page layout for them in enough detail that a builder could start: panels top to bottom, modules used, defaults, and the exact command line each render runs.

### G. Open questions
Ambiguities in the CDP text, engine-availability questions, and choices the owner must make. Number them.

## 5. Size and form

- One markdown file, `archive/working-papers/design-notes/spatial-design.md`. Aim for 600 to 1200 lines; tables over prose.
- Start with a one-paragraph summary and a short comparison table of the approaches (rows: speaker layout, path drawing, motion, editing, processes served, new modules, build effort).
- End with your recommendation of one approach (or a combination) and why.

## 6. Pull request description

Title: `Spatial design proposal: MULTICHANNEL and M-C TOOLKIT`. Body: what the file contains, the approach you recommend, the first prototype, the open questions count. State that it contains no code and must not be merged before the owner and Claude have reviewed it.
