// Documentation lint for the thin library pages.
// Usage: node tools/doc-lint.js [--out DOC-LINT.md]   (run from the library folder)
// Opens every thin page headless, visits each mode and checks the text a reader sees:
//   tab title "<Name> · CDP Toolbox", upper-case heading, CDP path and command line in the header,
//   a manual entry, an intro sentence, Engine notes, control labels in the form "desc (flag native, range)",
//   plain wording (no promotional words, no exclamation marks), and no script errors on load.
// It also lists parameters whose description differs between pages for the same CDP name.
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const outIdx = process.argv.indexOf('--out'), outFile = path.join(ROOT, outIdx > 0 ? process.argv[outIdx + 1] : 'DOC-LINT.md');
const pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && fs.readFileSync(path.join(ROOT, f), 'utf8').includes('cdp-lib/cdp-lib.js')).sort();
const PROMO = /\b(seamless(ly)?|powerful|stunning|amazing|effortless(ly)?|simply|easily|magic(al)?|unleash|cutting-edge|rich|lush)\b/i;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  await ctx.route('http://localhost:8765/**', r => {
    const f = path.join(ROOT, new URL(r.request().url()).pathname.slice(1));
    if (!fs.existsSync(f)) return r.fulfill({status: 404, body: 'missing'});
    r.fulfill({body: fs.readFileSync(f), contentType: f.endsWith('.html') ? 'text/html' : f.endsWith('.css') ? 'text/css' : 'text/javascript'});
  });
  const findings = [], byNative = {};
  for (const file of pages) {
    const page = file.replace(/\.html$/, ''), pg = await ctx.newPage(), errors = [];
    pg.on('pageerror', e => errors.push(String(e).split('\n')[0]));
    await pg.goto('http://localhost:8765/' + file); await pg.waitForTimeout(300);
    const add = (kind, text) => findings.push({page, kind, text});
    for (const e of errors) add('error', 'Script error on load: ' + e);
    const info = await pg.evaluate(() => {
      const t = id => document.getElementById(id)?.textContent.trim() || '';
      return {title: document.title, h1: document.querySelector('h1')?.textContent.trim() || '', paths: document.querySelector('.process-paths')?.innerText || '', command: document.querySelector('.process-paths code')?.textContent || '',
        manual: t('manual'), intro: t('intro'), notes: document.getElementById('engineNotes') && !document.getElementById('engineNotes').hidden ? t('engineNotes') : '',
        modes: document.getElementById('mode') ? [...document.getElementById('mode').options].filter(o => !o.disabled).map(o => o.value) : [null]};
    });
    if (!/ · CDP Toolbox$/.test(info.title)) add('title', 'Tab title "' + info.title + '" does not end in "· CDP Toolbox".');
    if (info.h1 !== info.h1.toUpperCase()) add('title', 'Heading "' + info.h1 + '" is not upper case.');
    if (!/CDP|RTX Processes/.test(info.paths)) add('header', 'No CDP menu path in the header.');
    if (!info.command && !/Not a CDP process/.test(info.paths)) add('header', 'No command line in the header.');   // RTX pages with their own engine have no command
    if (!info.manual || /Manual entry missing/.test(info.manual)) add('manual', 'No CDP manual entry.');
    if (!info.intro) add('intro', 'No intro.');
    if (info.intro && !/[.)]$/.test(info.intro)) add('intro', 'Intro does not end with a full stop: "' + info.intro.slice(-60) + '"');
    if (!info.notes) add('notes', 'No Engine notes panel (the single-file original had none either; add one when there is something to say).');
    for (const [where, text] of [['intro', info.intro], ['notes', info.notes]]) {
      const m = text.match(PROMO); if (m) add('style', where + ' uses "' + m[0] + '".');
      if (/!/.test(text.replace(/!=/g, ''))) add('style', where + ' contains an exclamation mark.');
    }
    // Control labels, per mode.
    const seen = new Set();
    for (const m of info.modes) {
      if (m) { await pg.selectOption('#mode', m); await pg.waitForTimeout(80); }
      const labels = await pg.evaluate(() => {
        const vis = e => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
        return [...document.querySelectorAll('[id^="f-"]')].filter(vis).map(e => ({id: e.id.slice(2), text: [...(e.closest('label')?.childNodes || [])].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').trim().replace(/\s+/g, ' ')}));
      });
      for (const {id, text} of labels) {
        if (seen.has(id + text)) continue; seen.add(id + text);
        if (!/\(.+\)$/.test(text)) add('label', 'Control "' + text + '" has no "(flag native, range)" part.');
        const pm = text.match(PROMO); if (pm) add('style', 'Control "' + text + '" uses "' + pm[0] + '".');
        const native = text.match(/\((?:-\w+ )?([a-z_]+)[,)]/)?.[1];
        if (native) (byNative[native] ||= {})[text.replace(/\s*\(.*$/, '')] = [...((byNative[native] || {})[text.replace(/\s*\(.*$/, '')] || []), page];
      }
    }
    await pg.close();
  }
  await browser.close();
  const variants = Object.entries(byNative).filter(([, d]) => Object.keys(d).length > 1);
  const lines = ['# Documentation lint', '', 'Generated by `node tools/doc-lint.js` on ' + new Date().toISOString().slice(0, 10) + '. ' + pages.length + ' thin pages checked.', ''];
  const kinds = [...new Set(findings.map(f => f.kind))];
  lines.push('## Findings by page', '');
  if (!findings.length) lines.push('No findings.', '');
  for (const page of [...new Set(findings.map(f => f.page))]) {
    lines.push('### ' + page, '');
    for (const f of findings.filter(x => x.page === page)) lines.push('- **' + f.kind + '** ' + f.text);
    lines.push('');
  }
  lines.push('## Same CDP name, different descriptions', '', 'These may be intended (the parameter means different things in different processes). Review each.', '');
  if (!variants.length) lines.push('None.', '');
  for (const [native, d] of variants.sort()) lines.push('- `' + native + '`: ' + Object.entries(d).map(([desc, ps]) => '"' + desc + '" (' + [...new Set(ps)].join(', ') + ')').join('; '));
  lines.push('', 'Summary: ' + findings.length + ' findings (' + kinds.map(k => k + ' ' + findings.filter(f => f.kind === k).length).join(', ') + '), ' + variants.length + ' parameter names with differing descriptions.');
  fs.writeFileSync(outFile, lines.join('\n') + '\n');
  console.log(lines.at(-1));
})();
