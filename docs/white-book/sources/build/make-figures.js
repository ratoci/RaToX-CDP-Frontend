// Takes the screenshots of the white book with a real browser.
// Usage: node docs/white-book/sources/build/make-figures.js [name …]   (writes docs/white-book/sources/figures/<name>.png)
// Each scene opens a page, loads sounds from the test folders, applies settings through the page's own preset functions
// and photographs a part of the page (`part`: first and last pixel row).
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..'), OUT = path.join(__dirname, '../figures');
const {launch} = require(path.join(ROOT, 'library/tests/browser'));
const TYPES = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json'};
const sound = n => [path.join(ROOT, 'library/tests/wav', n), path.join(ROOT, 'library/test-sounds', n)].find(f => fs.existsSync(f));
const wait = (pg, f, arg) => pg.waitForFunction(f, arg, {timeout: 90000});
const SCENES = require('./figure-scenes.js');
// The page list for the index comes from the local server: start `python3 library/tools/serve.py` first.
let PAGES = '';

(async () => {
  try { PAGES = await (await fetch('http://localhost:8000/library/pages.json')).text(); } catch { console.log('No local server: the index figure will be empty.'); }
  const names = process.argv.slice(2), browser = await launch();
  for (const [name, sc] of Object.entries(SCENES)) {
    if (names.length && !names.includes(name)) continue;
    const ctx = await browser.newContext({viewport: {width: sc.width || 1120, height: 900}, deviceScaleFactor: 2, colorScheme: 'light'});
    await ctx.route('http://localhost:8765/**', r => {
      if (r.request().url().endsWith('/pages.json')) return r.fulfill({body: PAGES, contentType: 'application/json'});
      const f = path.join(ROOT, 'library', decodeURIComponent(new URL(r.request().url()).pathname.slice(1)));
      return fs.existsSync(f) ? r.fulfill({body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream'}) : r.fulfill({status: 404, body: ''});
    });
    await ctx.addInitScript(() => localStorage.setItem('cdp-theme', 'light'));     // light mode prints better
    const pg = await ctx.newPage(); await pg.goto('http://localhost:8765/' + sc.page); await pg.waitForTimeout(500);
    try {
      for (const [selector, files] of sc.files || []) { await pg.setInputFiles(selector, [].concat(files).map(sound)); await pg.waitForTimeout(1200); }
      if (sc.settings) await pg.evaluate(s => {
        let p = CDP.page.preset(); if (s.mode && p.mode !== s.mode) { p.mode = s.mode; CDP.page.restore(p); p = CDP.page.preset(); }
        Object.assign(p.automation, s.timeline || {}); if (s.duration) p.automation.duration = s.duration;
        Object.assign(p.parameters, s.parameters || {}); Object.assign(p, s.preset || {});
        for (const [id, a] of Object.entries(s.automation || {})) Object.assign(p.automation.parameters[id], a);
        CDP.page.restore(p);
      }, sc.settings);
      await pg.waitForTimeout(800); if (sc.act) await sc.act(pg, wait); await pg.waitForTimeout(600);
      const full = await pg.evaluate(() => document.documentElement.scrollHeight), [y0, y1] = sc.part || [0, full];
      const clip = {x: 0, y: y0, width: sc.width || 1120, height: Math.min(y1, full) - y0};
      await pg.screenshot({path: path.join(OUT, name + '.png'), fullPage: true, clip});
      console.log(name, Math.round(clip.width) + ' × ' + Math.round(clip.height));
    } catch (e) { console.log(name, 'FAILED', e.message.split('\n')[0]); await pg.screenshot({path: '/tmp/fail-' + name + '.png'}); }
    await ctx.close();
  }
  await browser.close();
})();
