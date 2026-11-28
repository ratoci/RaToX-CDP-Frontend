#!/usr/bin/env python3
"""Local web server for the editor pages, with browser caching turned off.

Usage (from the repository root):  python3 library/tools/serve.py [port]
Then open http://localhost:8000/ : it shows the index page (library/index.html), which lists every page
grouped by CDP family. A single page opens directly, for example http://localhost:8000/library/Loop.html.

/library/pages.json is built on each request from the *.html files in library/, so the index shows new
pages without any hand edit.

`python3 -m http.server` lets Safari keep an old cdp-lib.js in its memory cache after you switch
branches or pull; a page whose definition needs a newer cdp-lib.js then stays blank. This server sends
Cache-Control: no-store, so every reload reads the files on disk.
"""
import http.server, sys, functools, os, json, glob

LIBRARY = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

class NoCache(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split('?', 1)[0]
        if path in ('/', '/index.html'):
            self.send_response(302)
            self.send_header('Location', '/library/')
            self.end_headers()
            return
        if path == '/library/pages.json':
            names = sorted(os.path.basename(f) for f in glob.glob(os.path.join(LIBRARY, '*.html')))
            body = json.dumps(names).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
handler = functools.partial(NoCache, directory=root)
print(f'Serving {root}. Open http://localhost:{port}/ for the index (no caching). Ctrl+C stops.')
http.server.ThreadingHTTPServer(('', port), handler).serve_forever()
