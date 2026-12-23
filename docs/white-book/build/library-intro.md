# How to read this volume

This volume prints the shared code of the CDP Frontend, version 1, with a comment on every functional block. It is the companion of the white book. The white book explains what the project is and how it is built; this volume shows how the code does it.

Green text is a comment. It explains the code that follows it, up to the next comment. Text in a fixed-width face is the code, exactly as it is in the repository. The line number under each heading is the line in the source file, so a passage found here can be opened in an editor.

The definitions of the 524 pages are not in this volume. They are in the text files, one per CDP family.

## The five files

| File | What it holds | Loaded by |
|---|---|---|
| `cdp-lib.js` | The page, the parameter editors, the curve editor, the render worker, presets and all shared interface modules | Every page |
| `maquette.js` | The mixfile editor: sounds as blocks in time | The mixfile pages of SUBMIX and MULTICHANNEL |
| `texture.js` | The texture editor: line, harmony and sounds | The TEXTURE pages |
| `theme.js` | Dark and light mode | Every page and the index |
| `cdp-lib.css` | Colours and layout | Every page |

Three more files belong to the library and are not printed. `engines/` holds the CDP programs compiled to WebAssembly, `manual/` holds the text of the CDP manual, and `legal.js` holds the licences.

## The path of one render

To understand the library, follow one render from the page to the result. The functions are in `cdp-lib.js`.

- **The definition starts the page.** It calls `CDP.process({…})`, which builds one page. Everything it needs stays inside it: the settings, the source, the modules and the result.
- **The page shell is built.** The definition decides which sections exist: source, parameters, timeline, data files, render.
- **The modules are created.** Each interface module is a function that receives the page context (`ctx`) and returns a small set of functions, such as `mount`, `problem`, `argument`, `save` and `restore`.
- **The user edits.** After each change the page asks every part for its first problem. If there is one, it is shown as a sentence and Render stays disabled.
- **The command is built.** The list `argv` in the definition gives the order. Each entry becomes a number, a flag, or the name of a data file.
- **The worker runs CDP.** The page sends the command, the input files and the engine to a worker. The worker writes the files into a virtual file system, calls the CDP program and reads the output.
- **The result is installed.** It goes into the player or the text field. If the run fails, the previous result stays.

## Where to start

| To understand | Read |
|---|---|
| How a page is made | Page shell, Definition normalisation, The editor |
| How a CDP program runs in the browser | Render worker, Render record |
| How curves and notes are edited | Type 1 curve editor |
| How a special editor is attached to a page | Speaker sets (the shortest complete module), then Source regions |
| How spectral pages accept a WAV | Analysis files, WAV as a spectral source |
| How pages pass files to each other | Files passed between pages |
| How presets work | Process preset |
| How multichannel sound is shown and heard | Spatial timepoint editor, Speaker layout view, Multichannel monitor |

Codes such as SPECFNU-001 are entries of the fault register, which is printed in the white book.
