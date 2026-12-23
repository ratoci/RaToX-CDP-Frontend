#!/usr/bin/env python3
"""Collect the source code of the compiled CDP engines in library/cdp-lib/engines/ into one ZIP.

The engines are LGPL 2.1-or-later. Whoever gives them to other people must give the matching source code too,
so build-home-edition.py puts this ZIP in the folder's LICENCES/.

Usage (needs git and access to github.com; clones two public repositories into a temporary folder):
  python3 library/tools/make-engine-source.py engine-source.zip

Contents (which engine comes from where: library/tools/build-engines.md):
  CDP8/                  source of the npm cdp-wasm 0.7.0 engines and core (cdp-wasm-suite/CDP8 f1142ae), without
                         two files no engine uses (the DirectX headers and a PDF, SKIP below)
  patches/               from that source to the versions used for synfilt (fc20fa4) and for logistic, extspeak,
                         distwarp and psowcuts (28bc42c), plus psowcuts.patch
  cdp-wasm-scripts/      the build scripts of cdp-wasm 0.7.0 (c2b53a2)
  build-engines.md, README.txt
If an engine is replaced, update the commits here.
"""
import io, pathlib, subprocess, sys, tempfile, zipfile

TOOLS = pathlib.Path(__file__).resolve().parent
CDP8 = 'https://github.com/cdp-wasm-suite/CDP8.git'
WASM = 'https://github.com/cdp-wasm-suite/cdp-wasm.git'
BASE = 'f1142ae6849a637f4871b0fe8d4e6afb5e150013'      # the CDP8 submodule of cdp-wasm 0.7.0
SYNFILT = 'fc20fa42c7ae2297062c48e07844a6a55aea01ac'   # the CDP8 submodule of cdp-wasm 0.8.0
OWN = '28bc42c72c1a7cb0fab933acd1c433be958a787b'       # engines built for this project
WASM_070 = 'c2b53a2c3f2b57a9959bfce6683b8273793caf38'
SOURCES = ('--', '*.c', '*.h', '*CMakeLists.txt')       # the patches leave out the archives in dev/externals
SKIP = ('dev/externals/dx9mgw.zip', 'dev/externals/paprogs/pvplay/Toolkit.pdf')

README = f'''Source code of the CDP engines in the CDP Toolbox
================================================

The compiled programs in library/cdp-lib/engines/ (WebAssembly, stored as base64 text) are built from this code.
Licence: GNU LGPL 2.1 or later, see CDP8/LICENSE.

CDP8/               {CDP8} at {BASE}
                    Used by the core and by every engine not named below, as compiled in npm cdp-wasm 0.7.0.
                    Left out because no engine uses them: {', '.join(SKIP)}
patches/synfilt.patch        CDP8/ to {SYNFILT}: synfilt (npm cdp-wasm 0.8.0)
patches/own-builds.patch     CDP8/ to {OWN}: logistic, extspeak, distwarp, psowcuts
patches/psowcuts.patch       applied after own-builds.patch, for psowcuts only
cdp-wasm-scripts/   build scripts of {WASM} at {WASM_070} (MIT licence)
build-engines.md    how the engines built for this project were compiled

To use your own build of an engine, replace the base64 text in library/cdp-lib/engines/<program>.js.
'''

def git(repo, *args):
    return subprocess.run(['git', '-C', str(repo), *args], check=True, stdout=subprocess.PIPE).stdout

def main():
    if len(sys.argv) != 2 or sys.argv[1].startswith('-'):
        sys.exit(__doc__)
    out = pathlib.Path(sys.argv[1]).resolve()
    with tempfile.TemporaryDirectory() as tmp:
        cdp8, wasm = pathlib.Path(tmp) / 'cdp8', pathlib.Path(tmp) / 'cdp-wasm'
        for url, d in ((CDP8, cdp8), (WASM, wasm)):
            subprocess.run(['git', 'clone', '-q', '--no-checkout', url, str(d)], check=True)
        with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
            z.writestr('README.txt', README)
            z.write(TOOLS / 'build-engines.md', 'build-engines.md')
            for repo, args, prefix in ((cdp8, [BASE], 'CDP8/'), (wasm, [WASM_070, 'scripts', 'LICENSE'], 'cdp-wasm-scripts/')):
                with zipfile.ZipFile(io.BytesIO(git(repo, 'archive', '--format=zip', *args))) as src:
                    for i in src.infolist():
                        if not i.is_dir() and i.filename not in SKIP:
                            z.writestr(prefix + i.filename.removeprefix('scripts/'), src.read(i))
            z.writestr('patches/synfilt.patch', git(cdp8, 'diff', BASE, SYNFILT, *SOURCES))
            z.writestr('patches/own-builds.patch', git(cdp8, 'diff', BASE, OWN, *SOURCES))
            z.write(TOOLS / 'psowcuts.patch', 'patches/psowcuts.patch')
    print(f'{out} ({out.stat().st_size / 1e6:.1f} MB)')

if __name__ == '__main__':
    main()
