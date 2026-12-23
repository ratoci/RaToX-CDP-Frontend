{{part:The project:What the CDP Frontend is, how it came about in one month, which rules it follows and how people and AI assistants worked together. These chapters need no knowledge of programming.}}

# The project in brief

## What it is

The CDP Frontend is a set of web pages for the Composers Desktop Project (CDP), Release 8. Each page is an editor for one CDP process. The user loads a sound, or starts from none when the process generates one, sets the parameters with controls that fit them, and renders. The page writes the CDP command, runs the original CDP program inside the browser and plays the result.

No server processes the sound. The CDP programs, written in C by Trevor Wishart and others, are compiled to WebAssembly by the cdp-wasm project of Oliver Larkin. They run in the page, on the user's computer. The sound never leaves it.

CDP is a collection of several hundred command-line programs. A typical command looks like this:

```
extend zigzag 2 in.wav out.wav route.txt -s25
```

The user must know the order of the arguments, their units and limits, and must write data files by hand. The Frontend keeps the process and replaces the typing. The command stays visible after every render, so a page also teaches how CDP is used outside the browser.

## What version 1 contains

| Item | Count |
|---|---|
| Pages | 524 |
| of which built on the shared library | 522 |
| CDP families covered | 37 |
| Processes in the two CDP manuals | 486 |
| of which have a page | 479 |
| Modes offered over all pages | about 1,300 |
| Parameters with a named control | about 2,900 |
| of which can change over time (curves) | about 900 |
| Definition files | 606 |
| Entries in the fault register | 554 |
| Pages with automatic tests in the main test run | 501 |

{{fig:index.png:The index of all pages. Extensions stand in red below the process they extend.}}

The seven manual processes without a page are ALIAS, DIRSF, LISTAUDEVS, PVPLAY and RECSF, which deal with files and audio devices of a desktop system and have no meaning in a browser, and PVOCEX2 and ANA2PVX, which are not in the version of cdp-wasm used here.

Pages also exist for programs that are in the CDP source but in neither manual, for example ITERFOF, STRANDS and FRFRACTAL, and for a few extensions that are not CDP. Those are called RTX pages and are marked in red in the index. All pages are listed in [](#The pages).

## What it is not

- It is not a new sound engine. The faithful pages run CDP's own code.
- It is not a workstation. Version 1 has one page per process. Pages can pass files to each other in a limited number of cases. A system of connected objects is planned for version 2.
- It does not hide CDP. Names, flags, ranges and modes are those of CDP.

## How to read this book

The book has four parts and a reference section. The parts can be read from beginning to end.

| Part | Question it answers |
|---|---|
| I. The project | What is it, how did it come about, which ideas guide it? |
| II. How it is built | How does a page work, and what do its editors do? |
| III. Faults and tests | Where does CDP not do what it says, and how do we know that the pages are correct? |
| IV. Continuing the work | How can it be run, extended or rebuilt, and what is still open? |
| Reference | Lists and tables to look things up in |

A composer or teacher can read Part I and [](#The interface modules). A programmer who wants to add a page needs [](#The structure), [](#Four commented examples) and [](#How to replicate the work).

Words with a special meaning in this project are explained in [](#Glossary). Numbers such as SPEED-002 are entries of the fault register, printed in [](#The fault register).

Two companion documents contain the code itself. The **commented library** (Word and PDF) prints the shared code with a comment on every functional block. The **commented process definitions** (text files, one per CDP family) print the definition of every page. The book can be understood without them.

# The story of the work

The dates below come from the history of the repository. Version 1 was built between 24 November and 23 December 2026.

## Before the repository: 31 separate editors

The work began with the EXTEND family, which cuts, repeats and reorders sound. An audit of 24 November listed its 31 transformations and tested their commands. An editor was then made for each one. Every editor was a single HTML file that contained everything: the page, the code, the CDP engine and the manual text.

This phase settled the main ideas of the interface: a source with waveform and spectrogram, curves on a timeline, a separate view for notes, regions and cuts drawn on the sound, the CDP manual one click away, the command visible after each render.

It also showed the limit of the method. The curve editor existed in 11 versions over 19 pages. The core of the engine was copied into 34 files. Labels followed the project's convention in 15 pages and not in 21. A correction in one page did not reach the others.

## 26 November: the shared library

RaToX decided to extract one library from the 36 existing pages (31 EXTEND editors, Scrub, and four extensions) and to rebuild every page on it. The plan had five steps: inventory, library, pilot pages, migration by group, documentation check.

Three decisions were made then and still hold:

1. A page is a thin HTML file that loads the library and a definition. A script can make single-file copies.
2. Controls follow the order of CDP's arguments. Recurring settings (duration, channels, gain, splice, seed) stand in one block, always in the same order.
3. The shell written for Motor, Madrid and Iterline is the base for all modules.

The pilots were Loop, Pulser, Pulser Multi and Sequence2. A test opened the old page and the new one side by side, gave both the same preset and compared the command, the data files and the rendered sound. The results were identical. The remaining pages followed the same day. The old pages are kept in `reference/originals/` and are still the reference for these tests.

The same evening the project moved to a private GitHub repository. From then on every change passed through a branch and a pull request.

## 27 November to 2 December: the time-domain families

With the library in place, families could be added one at a time.

| Dates | Families | What was new |
|---|---|---|
| 27–28 Nov | FILTER, SYNTH | Filter-bank table, response plot computed before the render, curved pitch lines, chord view, spectrum editor |
| 28 Nov | Generators outside the manuals | Two programs compiled here from the CDP source |
| 28–29 Nov | DISTORT, REVERB, ENVNU, ENVEL, HOUSEKEEP | Tap editor for TAPDELAY, automatic test tiers, corrected SYNFILT engine |
| 29–30 Nov | MODIFY, SFEDIT, SNDINFO | Pan lane, source regions, fifth version of the note roll |
| 30 Nov | GRAIN, PSOW, SYSUTILS | Map of the grains CDP finds, pitch trace, map of the vocal pulses |

Two methods became fixed in these days. First, the CDP source code was read before each family, because the manual and the program often disagree. Second, each disagreement received a number in the fault register.

## 2 to 14 December: space and spectrum

Multichannel processes needed other pictures than curves. MCHANPAN was the first: a ring of loudspeakers on which the user draws the path of a sound. After a hand test RaToX asked for a spiral, so that repeated turns do not cover each other. The spiral starts on the speaker ring and steps inward at every turn.

At the same time the spectral families were built, starting with PVOC, SPECINFO, BLUR, FOCUS and HILITE. They were simpler to check and could run in parallel. REPITCH received its own design, with one pitch view shared by all its pages.

Three extensions were built outside the CDP tradition: RTX Cycles (single wave cycles for wavetables), RTX Getpitch (three pitch detectors on one spectrogram) and RTX Morph Workspace (preparing and morphing two sounds on one page).

## 15 to 20 December: special interfaces

CRYSTAL, TRANSIT and BROWNIAN were designed one at a time. A design note was written and approved before each was built. CRYSTAL became a solid whose vertices are sounds. TRANSIT became a straight path past the listener. BROWNIAN became a walk computed in advance.

On 18 December RaToX closed what was called phase 1: the remaining processes were built as plain pages. The special interfaces followed as second pages with a plus sign, so that the simple page and the special one exist side by side. Tangent+, Spin+, Crumble+, Fracture+, Cascade+, Mchzig+ and FrameShift+ were built on 20 December, after Specfnu+ two days before.

The mixfile editor came next. RaToX described it as a small workstation inside CDP, in the manner of the maquette in OpenMusic: blocks placed freely in time, not tied to tracks. It serves the mixfile pages of SUBMIX and MULTICHANNEL.

## 21 to 23 December: texture and the end of version 1

TEXTURE had been left for last because it needed the largest editor: written lines, rhythms, motifs, ornaments, harmony and groups. One editor serves its eight pages and TEXMCHAN.

The last days were spent on the whole set:

- pages for the programs outside both manuals;
- one package for passing files between pages, after RaToX judged it unacceptable to load the same sound twice;
- WAV input and output on every spectral page;
- a dark appearance;
- a final check of all pages against each other, which also removed the fault numbers from the interface.

The final check was merged on 23 December. All changes are listed in [](#The pull requests).

## What the story shows

Progress was not even. The first 36 pages took the longest per page, because the interface was being invented. The shared library then made simple pages cheap. The time went to the few processes that needed their own picture, to reading source code, and to faults.

# Principles and rules

The rules below were decided during the work, most of them by RaToX after using the pages. They are recorded in `AGENTS.md`, which every person or assistant working on the project must read first. The dates show when a rule was written down.

## Two kinds of page

**A faithful page does what CDP does.** It carries the name of the CDP process, offers its parameters, limits and modes, and runs its code. If the CDP program has a fault, the page says so and does not correct the sound silently.

**An RTX page goes beyond CDP.** It may use other code or combine several CDP runs. It has "RTX" in its name and is red in the index. An RTX tool must not add anything to the faithful pages or to the shared code, unless this is discussed first (14 December).

This separation answers a practical question. A student who reads the CDP manual must find the same process on the page. A composer who wants a better process must be free to build one. Neither should be confused with the other.

## A good editor is not changed because of a fault

RaToX wrote on 26 November that it is a pity to destroy a good editor to get around a bug. The rule that followed has three parts:

1. The editor stays as it was designed.
2. The adaptation goes into a separate file, called a fault layer, which can be removed when the fault is corrected.
3. The fault is described in the register and explained on the page in plain words.

If CDP itself offers a way around the fault, such as an environment variable, that way belongs in the faithful page.

## The source code decides

Where the manual, the usage text and the program disagree, the page follows the program. Limits and argument order are read from the source and then tried in the engine. The difference is recorded.

## The user should see what CDP will do

If the behaviour of a program can be computed, the page shows it before the render. The filter pages draw the response. TRANSIT, TANGENT, SPIN and BROWNIAN show their events. The envelope and grain pages show the segments CDP will find. When a view is only an estimate, the page says so.

Such previews are copies, in JavaScript, of the relevant part of the C code. They are accepted only after a comparison with the real output.

## CDP's own names

- Families keep the names and limits of the CDP manual. MULTICHANNEL and M-C TOOLKIT stay separate (30 November).
- A control shows a readable name and, in parentheses, the CDP name or flag, the range and the unit: `Step scatter (-s scat, 0 ms to source duration)`.
- Labels are neutral about the material. They do not say "voice" or "bell" but describe the method.
- A point on a curve is a "timepoint". The shapes between points are "Step", "Linear" and "Curved".

## Every option has a control

There is no text field for extra flags. If CDP has an option, the page has a control for it.

## Data files are visible

If a process needs a data file, the page shows its text before the render and accepts a pasted file. The user can learn the CDP format from it, or bring a file from elsewhere (28 November).

## Nothing is loaded twice

A button that opens another page must carry everything the next page needs: sounds, data files, real file names and settings (22 December). A step that the user has to repeat is treated as a fault.

## Old presets keep loading

When a page changes, it converts presets saved by earlier versions.

## Internal numbers stay inside

Fault numbers and other codes of the project never appear on a page (28 November, applied to all pages on 23 December). The page writes "CDP fault:" and says what the user can do.

## The spirit of the interface

These points were not written as rules but guided the decisions:

- **Direct gesture first, numbers always available.** Every point that can be dragged can also be typed.
- **The picture follows the process.** A plain parameter gets a plain field. A special picture is made only when the process has a shape that a curve hides: a path, a solid, a staircase, a cycle.
- **One gesture has one result.** The note roll went through five versions because a click sometimes made a slide when a flat note was wanted.
- **The simple page remains.** A special interface is a second page. It does not replace the first.
- **A view is not a sound.** Zoom, grouping and colours are saved with the preset but never change the render.

# How the work was organised

## The people and the assistants

RaToX, a composer, directed the project: aims, order of work, interface decisions, hand tests and approvals. The code was written by two AI assistants under this direction. Claude (Anthropic) built the shared library, most time-domain families, the special interfaces, the mixfile and texture editors and the tests. ChatGPT (OpenAI) built SYNTH, REVERB, ENVEL, HOUSEKEEP, most spectral families and many plain pages, from written briefs. Claude reviewed ChatGPT's work before it entered the project.

## From an idea to a page

1. **Decision.** RaToX chooses the family or process.
2. **Reading.** The source code and the manual are read: arguments, limits, modes, data files, order of processing.
3. **Design note**, only for special interfaces. It contains the facts found in the source, a sketch of the page in plain text and a few questions. RaToX answers them.
4. **Pilot.** One or a few pages are built and tried by hand before the rest of the family.
5. **Build.** Pages, engine files, manual text and test scenarios are made on a separate branch.
6. **Automatic tests.** The same commands are run in the page and directly in cdp-wasm, and the sounds are compared.
7. **Review and merge.** The pull request is read against the source and merged.
8. **Hand test.** RaToX uses the page. Problems become a new, small pull request.

Until 9 December the hand test came before the merge. It was then moved after it, because pages were waiting. The list "checked by hand" is therefore separate from the list of finished pages. It is kept in the file `docs/process-list/CDP-process-list.xlsx`.

## What the briefs contain

A brief is a page of instructions for building a group of pages. The later ones, which worked best, have the same parts: the goal, what must not be touched, the rules, a table with one line per pull request, and stop rules. The most useful stop rule was: if a page needs a change in the shared code, leave it out, finish the rest and report it. The briefs are in `archive/working-papers/briefs/`.

## What went wrong, and what changed

| Problem | Change |
|---|---|
| Copies of the same code drifted apart | One shared library |
| A long session was lost before its work was saved | Smaller batches, each saved on its own branch |
| Waiting for hand tests blocked the next step | Merge after automatic tests; corrections follow |
| A button passed the data but not the sound | One package for all links, with a test |
| Descriptions of a process did not match its behaviour | Source code read first, differences numbered |
