#!/usr/bin/env python3
"""Extract DISTORT-group entries from the CDP manual (cdistort.htm) into cdp-lib/manual/<key>.js.

Usage: python3 tools/manual-distort.py <path to cdistort.htm> distortaverage clip ...
Each entry runs from its <h2 id="..."> to the paragraph that starts "End of" (or the next entry); the
navigation links are dropped and a link to the online manual is appended, as in the FILTER manual files.
"""
import json, re, sys
from pathlib import Path

src = Path(sys.argv[1]).read_text(encoding='latin-1')
out = Path(__file__).resolve().parent.parent / 'cdp-lib' / 'manual'
ANCHOR = {'distortaverage': 'AVERAGE', 'distortcyclecnt': 'CYCLECNT', 'distortdelete': 'DELETE', 'distortdivide': 'DIVIDE',
          'distortenvel': 'ENVELOPE', 'distortfilter': 'FILTER', 'distortfractal': 'FRACTAL', 'distortharmonic': 'HARMONIC',
          'distortinteract': 'INTERACT', 'distortinterpolate': 'INTERPOLATE', 'distortmultiply': 'MULTIPLY', 'distortomit': 'OMIT',
          'distortoverload': 'OVERLOAD', 'distortpitch': 'PITCH', 'distortpulsed': 'PULSED', 'distortreform': 'REFORM',
          'distortrepeat': 'REPEAT', 'distortrepeat2': 'REPEAT2', 'distortreplace': 'REPLACE', 'distortreplim': 'REPLIM',
          'distortreverse': 'REVERSE', 'distortshuffle': 'SHUFFLE', 'distorttelescope': 'TELESCOPE',
          'clip': 'CLIP', 'quirk': 'QUIRK', 'distcut': 'DISTCUT', 'distmark': 'DISTMARK', 'distmorebright': 'DISTMOREBRIGHT',
          'distmoredouble': 'DISTMOREDOUBLE', 'distmoresegsbkwd': 'DISTMORESEGSBKWD', 'distmoresegszig': 'DISTMORESEGZIG',
          'distortt': 'DISTORTT', 'distrep': 'DISTREP', 'distshift': 'DISTSHIFT', 'distwarp': 'DISTWARP',
          'wavesetscramble': 'SCRAMBLE', 'splinter': 'SPLINTER'}
for key in sys.argv[2:]:
    anchor = ANCHOR[key]
    start = src.find('<h2 id="%s">' % anchor)
    if start < 0:
        sys.exit('entry not found: ' + anchor)
    m = re.compile(r'<p>\s*End of |<h2 id=').search(src, start + 5)
    body = src[start:m.start() if m else len(src)].rstrip()
    body = re.sub(r'<p>\s*<a href="#[^"]*">\s*\[?Return[^<]*</a>\s*</p>', '', body)
    body += '\n\n<p><a href="https://www.composersdesktop.com/docs/html/cdistort.htm#%s">Original CDP manual ↗</a></p>' % anchor
    (out / f'{key}.js').write_text('window.CDP_MANUAL=window.CDP_MANUAL||{};\nCDP_MANUAL[%s]=%s;\n' % (json.dumps(key), json.dumps(body, ensure_ascii=False)), encoding='utf-8')
    print(key, len(body), 'chars')
