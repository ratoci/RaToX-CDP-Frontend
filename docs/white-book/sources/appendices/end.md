# Documents in the repository

| File | Content |
|---|---|
| `AGENTS.md` | Rules for everybody who works on the code, people and assistants |
| `README.md` | Short introduction and how to start |
| `docs/README.md` | List of the official documents |
| `docs/student-guide/` | Student guides in English and Italian |
| `docs/CDP-Frontend-white-book.pdf` | This book |
| `docs/white-book/` | This book as a Word file, the commented library and the commented definitions. Their source text and build scripts are in `sources/` |
| `docs/process-list/CDP-process-list.xlsx` | List of processes with completion date and hand check |
| `docs/CDP-interface-modules.md` | Catalogue of modules and fault register |
| `docs/Interface-module-map.html` | Drawing of the modules and the processes that use them |
| `docs/bug-lists/` | The two bug lists, for cdp-wasm and for CDP8 |
| `library/tools/build-engines.md` | How the engine files are made |
| `library/PILOTS.md` | Test coverage and accepted differences |
| `library/DOC-LINT.md` | Last automatic check of labels and notes |

The folder `archive/` is not documentation. It keeps working papers and superseded files:

| Folder | Content |
|---|---|
| `archive/working-papers/briefs/` | Instructions for single jobs |
| `archive/working-papers/design-notes/` | Design notes of the special interfaces |
| `archive/working-papers/notes/` | Early audits and maps, a status report, and notes on the programs without a manual entry |
| `archive/roll-versions/` | The versions of the note roll |
| `archive/screenshots/`, `archive/inventory/`, `archive/envspeak-modules/` | Material from the first weeks |

# Glossary

| Term | Meaning in this project |
|---|---|
| Analysis file | Spectral data written by PVOC, with the ending `.ana` (CDP) or `.pvx` (PVOC-EX) |
| argv | The list of words that makes up a command |
| Breakpoint file | Text with one time and one value per line. CDP reads changing parameters from it |
| Brief | Written instructions for one job |
| CDP | Composers Desktop Project, the collection of sound programs used here |
| Curve lane | The graph of one parameter over time |
| Data file | A text file that CDP reads besides the sound |
| Definition | The JavaScript file that describes one process |
| Engine | A CDP program compiled to WebAssembly |
| Envelope | Loudness over time. A spectral envelope is loudness over frequency |
| Fault layer | A small file that handles one known CDP fault and can be removed |
| FOF | One pulse of a voice-like sound |
| Formant | A strong region in the spectrum, typical for vowels |
| Frame | One sample for all channels. In spectral processes, one analysis window |
| GROUCHO | The part of CDP that works on sound in the time domain |
| Interface module | An editor for one kind of parameter or data |
| Kernel | The part of a program that does the calculation |
| Maquette | The mixfile editor, named after a similar editor in OpenMusic |
| Mixfile | CDP text that lists sounds with times, levels and positions |
| Mode | One of the variants of a CDP process, chosen by number |
| Page, editor | The web page for one process |
| Panfile | CDP text with positions over time |
| Plus page | A second page for the same process with a special interface |
| Preset | A JSON file with the settings of a page |
| Pull request | A proposed change on GitHub, with its discussion and tests |
| Register | The numbered list of faults and findings |
| RTX | Name of the pages that go beyond CDP |
| Side module | A compiled program that is loaded together with a common core |
| Thin page | An HTML file that contains only references to its parts |
| Timepoint | A point in time at which a value is set |
| Unpitched, silent | Windows in a pitch file without a pitch, or without sound |
| Waveset | The part of a wave between two zero crossings in the same direction |
| Worker | A second thread of the browser, in which CDP runs |

# Credits and licences

- **CDP8**: Trevor Wishart and the contributors of the Composers Desktop Project. Licence: LGPL 2.1 or later. The source used is commit 28bc42c.
- **cdp-wasm**: Oliver Larkin. Licence: MIT. It contains the compiled CDP programs. The pages use version 0.7.0.
- **CDP manual**: Composers Desktop Project. It is shown on the pages with a link to the original. No licence text was found, so it is not reproduced in this book.
- **CDP Frontend**: concept, direction and testing by RaToX. Code and documentation were written with Claude and ChatGPT. Licence: LGPL 2.1 or later, chosen by RaToX on 23 December 2026. Some definitions follow the C code of CDP closely, so the same licence as CDP8 is the safe choice.
- **SYNFILT** in the Frontend uses the correction made in Oliver Larkin's fork of CDP.
