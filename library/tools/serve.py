#!/usr/bin/env python3
"""Local web server for the editor pages, with browser caching turned off.

Usage (from the repository root):  python3 library/tools/serve.py [port]
Then open http://localhost:8000/library/Loop.html (or any page).

`python3 -m http.server` lets Safari keep an old cdp-lib.js in its memory cache after you switch
branches or pull; a page whose definition needs a newer cdp-lib.js then stays blank. This server sends
Cache-Control: no-store, so every reload reads the files on disk.
"""
import http.server, sys, functools, os

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
handler = functools.partial(NoCache, directory=root)
print(f'Serving {root} at http://localhost:{port}/library/ (no caching). Ctrl+C stops.')
http.server.ThreadingHTTPServer(('', port), handler).serve_forever()
