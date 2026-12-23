# White book: sources

This folder is only for changing the documents. To read the book, open [docs/CDP-Frontend-white-book.pdf](../../CDP-Frontend-white-book.pdf).

Sources and build scripts of the three documents about version 1:

1. **CDP-Frontend-white-book.docx**: story, rules, structure, interface modules, faults, tests, how to repeat the work.
2. **CDP-Frontend-commented-library.docx**: the shared code of `library/cdp-lib/`, with a comment on every functional block.
3. **definitions/**: the process definitions as text files, one per CDP family. Start with `READ-ME-FIRST.txt`.

The scripts write to `out/`, which is not in Git. Copy the result when it is ready: the PDF of the book to `docs/`, everything else to `docs/white-book/`. To build them (Python with `python-docx` and `pillow`, LibreOffice, poppler, Node with `acorn`):

```
python3 docs/white-book/sources/build/make-data.py                 # families of the pages, from the process list
node docs/white-book/sources/build/make-tables.js                  # data/pages.json
ACORN=<path to acorn> node docs/white-book/sources/build/make-families.js
python3 docs/white-book/sources/build/make-library.py docs/white-book/sources/out/CDP-Frontend-commented-library.docx docs/white-book/sources/out/CDP-Frontend-commented-library.pdf
python3 library/tools/serve.py &                           # for the picture of the index
node docs/white-book/sources/build/make-figures.js                 # screenshots
python3 docs/white-book/sources/build/make-book.py docs/white-book/sources/out/CDP-Frontend-white-book.docx docs/white-book/sources/out/CDP-Frontend-white-book.pdf
```

- `chapters/`, `appendices/`: the text. `data/`: facts about the pages and the list of pull requests. The bug lists are read from `docs/bug-lists/`.
- The comments in the library volume and in the definitions come from the source files. Edit them there.
- `make-library.py` and `make-families.js` stop if a line of code is missing from the result.
