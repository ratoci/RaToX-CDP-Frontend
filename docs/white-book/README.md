# White book

Sources and build scripts of the three documents about version 1:

1. **CDP-Frontend-white-book.docx**: story, rules, structure, interface modules, faults, tests, how to repeat the work.
2. **CDP-Frontend-commented-library.docx**: the shared code of `library/cdp-lib/`, with a comment on every functional block.
3. **definitions/**: the process definitions as text files, one per CDP family. Start with `READ-ME-FIRST.txt`.

The finished documents are in `documents/`. The scripts write to `out/`, which is not in Git; copy the result to `documents/` when it is ready. To build them (Python with `python-docx` and `pillow`, LibreOffice, poppler, Node with `acorn`):

```
python3 docs/white-book/build/make-data.py                 # families of the pages, from the process list
node docs/white-book/build/make-tables.js                  # data/pages.json
ACORN=<path to acorn> node docs/white-book/build/make-families.js
python3 docs/white-book/build/make-library.py
python3 library/tools/serve.py &                           # for the picture of the index
node docs/white-book/build/make-figures.js                 # screenshots
python3 docs/white-book/build/make-book.py
```

- `chapters/`, `appendices/`: the text. `data/`: facts about the pages and the list of pull requests. The bug lists are read from `docs/bug-lists/`.
- The comments in the library volume and in the definitions come from the source files. Edit them there.
- `make-library.py` and `make-families.js` stop if a line of code is missing from the result.
