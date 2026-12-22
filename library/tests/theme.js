// Theme check: opens every page (and the index) in the dark theme and reports what cannot be read there.
//
//   node library/tests/theme.js               every page, dark theme (about 2 minutes)
//   node library/tests/theme.js Loop Rotor    these pages only
//   node library/tests/theme.js --light Loop  the same check in the light theme (no plot is inverted there)
//
// It loads a test sound where the page takes a WAV, opens every <details>, goes through the modes and opens the
// manual. Problems it reports:
//   NO SWITCH      the page has no light/dark button (it does not load cdp-lib/theme.js in <head>)
//   BRIGHT         a plot on a light ground that is not inverted: give its canvas the class paper-plot
//   DARK INK       dark drawing straight on the dark page: give its canvas the class paper-plot
//   INVERTED       a dark plot that has the class paper-plot and should not
//   LIGHT GROUND   an element with a light background: use the variables of cdp-lib.css
//   CONTRAST       text with a contrast ratio under 4.2 against its background
//   PAGE ERROR     a script error
// Exit code 1 if there is any problem.
const fs = require('fs'), path = require('path'), http = require('http');
const {launch} = require('./browser.js');
const ROOT = path.resolve(__dirname, '..', '..'), LIB = path.join(ROOT, 'library');
const SOUND = path.join(LIB, 'test-sounds', 'bellae48.wav');
const args = process.argv.slice(2), theme = args.includes('--light') ? 'light' : 'dark';
let pages = args.filter(a => !a.startsWith('--'));
if (!pages.length) pages = fs.readdirSync(LIB).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5));

// Bright on purpose: the piano keyboard, and plots whose data (levels, spectra) fill the canvas with light colours.
const ALLOWED = [/BRIGHT canvas#txkeys/, /BRIGHT canvas#casLanes/, /BRIGHT canvas#bandSpectrum/, /BRIGHT canvas#spec-spectrum-heat/];

// Runs in the page.
function probe() {
  const out = [];
  const rgba = c => { const m = (c.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
  const light = c => (c[0] * .3 + c[1] * .6 + c[2] * .1) / 255;
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const ground = e => {
    const layers = [];
    for (; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] === 1) break; }
    let b = [0, 0, 0]; for (const c of layers.reverse()) b = b.map((v, i) => v * (1 - c[3]) + c[i] * c[3]);
    return b;
  };
  const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].map(c => '.' + c).join('');
  for (const d of document.querySelectorAll('details')) d.open = true;
  for (const e of document.querySelectorAll('body *')) {
    const style = getComputedStyle(e);
    if (!e.getClientRects().length || style.visibility === 'hidden') continue;
    const own = rgba(style.backgroundColor);
    if (e.tagName === 'CANVAS') {
      const small = document.createElement('canvas'); small.width = small.height = 48;
      const g = small.getContext('2d', {willReadFrequently: true});
      if (!e.width || !e.height) continue;
      g.drawImage(e, 0, 0, 48, 48);
      const px = g.getImageData(0, 0, 48, 48).data; let alpha = 0, sum = 0;
      for (let i = 0; i < px.length; i += 4) { alpha += px[i + 3] / 255; sum += px[i + 3] / 255 * light([px[i], px[i + 1], px[i + 2]]); }
      const ink = alpha ? sum / alpha : null, base = alpha / 2304 > .9 ? ink : own[3] > 0 ? light(own) : null;
      const inverted = style.filter !== 'none', dark = document.documentElement.dataset.theme === 'dark';
      if (dark && !inverted && base !== null && base > .4) out.push('BRIGHT ' + name(e));
      if (dark && !inverted && base === null && ink !== null && ink < .5) out.push('DARK INK ' + name(e));
      if (inverted && base !== null && base < .4) out.push('INVERTED ' + name(e));
      continue;
    }
    if (document.documentElement.dataset.theme === 'dark' && own[3] > .5 && lum(own) > .35 && !['BUTTON', 'IMG'].includes(e.tagName)
      && e.offsetWidth * e.offsetHeight > 400) out.push('LIGHT GROUND ' + name(e));
    if (e.closest('button:disabled') || ['OPTION', 'STYLE', 'SCRIPT'].includes(e.tagName)) continue;
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue;
    const a = lum(rgba(style.color)), b = lum(ground(e)), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    if (ratio < 4.2) out.push('CONTRAST ' + ratio.toFixed(1) + ' ' + name(e));
  }
  return out;
}

const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wav': 'audio/wav'};
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  // The index reads pages.json, which serve.py builds; a short list is enough to show its colours.
  if (p.endsWith('pages.json')) { r.end(JSON.stringify([{file: 'Ceracu.html', name: 'Ceracu', title: 'Ceracu', family: 'EXTEND', heading: 'CERACU - test'}, {file: 'RTXCeracu.html', name: 'RTXCeracu', title: 'RTX CERACU', family: null, heading: ''}])); return; }
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.statusCode = 404; r.end(); return; }
  r.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(r);
});

(async () => {
  await new Promise(done => server.listen(0, done));
  const base = 'http://localhost:' + server.address().port + '/library/', browser = await launch(), found = new Map(), queue = [...pages];
  const add = (text, page) => { if (ALLOWED.some(a => a.test(text))) return; if (!found.has(text)) found.set(text, new Set()); found.get(text).add(page); };
  const work = async () => {
    const context = await browser.newContext({viewport: {width: 1100, height: 900}});
    await context.addInitScript(t => localStorage.setItem('cdp-theme', t), theme);
    while (queue.length) {
      const name = queue.shift(), pg = await context.newPage();
      pg.on('pageerror', e => add('PAGE ERROR ' + e.message.slice(0, 160), name));
      try {
        await pg.goto(base + name + '.html'); await pg.waitForTimeout(150);
        if (!await pg.locator('.theme-switch').isVisible()) add('NO SWITCH', name);
        const file = pg.locator('#file');
        if (await file.count() && /wav/.test(await file.getAttribute('accept') || '')) { await file.setInputFiles(SOUND); await pg.waitForTimeout(350); }
        for (const t of await pg.evaluate(probe)) add(t, name);
        const modes = await pg.evaluate(() => { const m = document.getElementById('mode'); return m?.tagName === 'SELECT' ? m.options.length : 0; });
        for (let i = 1; i < modes; i++) {
          await pg.evaluate(k => { const m = document.getElementById('mode'); m.selectedIndex = k; for (const t of ['input', 'change']) m.dispatchEvent(new Event(t, {bubbles: true})); }, i);
          await pg.waitForTimeout(120);
          for (const t of await pg.evaluate(probe)) add(t, name);
        }
        if (await pg.evaluate(() => { const m = document.getElementById('manual'); m?.showModal?.(); return !!m; })) for (const t of await pg.evaluate(probe)) add(t, name);
      } catch (e) { add('PAGE ERROR ' + e.message.slice(0, 160), name); }
      await pg.close();
    }
  };
  await Promise.all(Array.from({length: 5}, work));
  for (const [text, set] of [...found].sort()) console.log(text + '   ' + set.size + ' page(s): ' + [...set].slice(0, 5).join(', '));
  console.log(pages.length + ' pages, ' + theme + ' theme: ' + (found.size ? found.size + ' problems.' : 'All passed.'));
  await browser.close(); server.close(); process.exitCode = found.size ? 1 : 0;
})();
