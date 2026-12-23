#!/usr/bin/env node
// Writes the commented process definitions as text files, one per CDP family.
//
//   npm install --no-save acorn
//   node docs/white-book/sources/build/make-families.js [output folder]
//
// Each file holds, for every page of the family, the page data, the scripts it loads and its definition. The
// comments written in the definitions are kept. Where a definition has a property block of several lines with no comment above
// it, a line starting with "//:" is added from keys.json. These lines exist only in the text files, not in library/.
// A file used by pages of one family is printed once, before those pages. A file used by several families goes to
// 00-shared-definitions.txt.
'use strict';
const fs = require('fs'), path = require('path');
const acorn = require(process.env.ACORN || 'acorn');
const root = path.resolve(__dirname, '../../../..'), lib = path.join(root, 'library');
const out = path.resolve(process.argv[2] || path.join(root, 'docs/white-book/sources/out/definitions'));
const KEYS = JSON.parse(fs.readFileSync(path.join(__dirname, 'keys.json'), 'utf8'));
const FAMILY = JSON.parse(fs.readFileSync(path.join(__dirname, 'families.json'), 'utf8'));   // {page file name: [family, index name]}
const BAR = '='.repeat(100), THIN = '-'.repeat(100);

// Property names that mark an object as a page definition or as the hooks of an interface module.
const PAGE = ['key', 'params', 'argv', 'modules', 'paths', 'title', 'manual', 'notes', 'intro', 'modes', 'check'];
const HOOKS = ['mount', 'argument', 'problem', 'save', 'restore', 'update', 'inputFiles', 'renderJob', 'rendered', 'loadText'];

// Adds the "//:" lines to one definition.
function annotate(name) {
  const src = fs.readFileSync(path.join(lib, 'defs', name), 'utf8'), lines = src.split('\n'), add = new Map();
  let count = 0;
  const visit = node => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { node.forEach(visit); return; }
    if (node.type === 'ObjectExpression') {
      const names = node.properties.map(p => p.key && (p.key.name || p.key.value));
      const known = names.filter(n => PAGE.includes(n)).length >= 3 || names.filter(n => HOOKS.includes(n)).length >= 2;
      if (known) node.properties.forEach((p, i) => {
        const text = KEYS[names[i]]; if (!text) return;
        const first = p.loc.start.line, last = p.loc.end.line, line = lines[first - 1];
        const alone = !line.slice(0, p.loc.start.column).trim();                        // the property starts its line
        const large = last - first >= 2 || (last === first && p.end - p.start > 160);
        const above = (lines[first - 2] || '').trim();
        if (alone && large && !above.startsWith('//') && !above.endsWith('*/')) { add.set(first, line.slice(0, p.loc.start.column) + '//: ' + names[i] + '. ' + text.split(/(?<=\.) /)[0]); count++; }
      });
    }
    for (const k in node) if (k !== 'type' && k !== 'loc') visit(node[k]);
  };
  visit(acorn.parse(src, {ecmaVersion: 'latest', locations: true}));
  annotate.total = (annotate.total || 0) + count;
  return lines.flatMap((l, i) => add.has(i + 1) ? [add.get(i + 1), l] : [l]).join('\n').trimEnd();
}

const pages = fs.readdirSync(lib).filter(f => f.endsWith('.html') && f !== 'index.html').sort((a, b) => a.localeCompare(b, 'en', {sensitivity: 'base'})).map(file => {
  const html = fs.readFileSync(path.join(lib, file), 'utf8');
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  if (!FAMILY[file]) throw Error(file + ' is not in families.json. Run make-data.py first.');
  return {file, html, scripts, family: FAMILY[file][0], name: FAMILY[file][1], defs: scripts.filter(s => s.startsWith('defs/')).map(s => s.slice(5)),
    engines: scripts.filter(s => s.includes('/engines/')).map(s => path.basename(s, '.js')), others: scripts.filter(s => s.startsWith('cdp-lib/') && !/engines|manual|legal|theme|cdp-lib\.js/.test(s)).map(s => path.basename(s))};
});
const users = {};
for (const p of pages) for (const d of p.defs) (users[d] ||= []).push(p);
const familiesOf = d => new Set(users[d].map(p => p.family));
const wide = Object.keys(users).filter(d => familiesOf(d).size > 1).sort();
const slug = f => f.toLowerCase().replace(/[^a-z0-9]+/g, '-');

fs.rmSync(out, {recursive: true, force: true}); fs.mkdirSync(out, {recursive: true});
const wrote = [];
function write(name, text) { fs.writeFileSync(path.join(out, name), text.replace(/[ \t]+$/gm, '') + '\n'); wrote.push([name, text.split('\n').length]); }
const head = (title, body) => BAR + '\n' + title + '\n' + BAR + '\n' + (body ? body.trimEnd() + '\n' : '');
const block = d => THIN + '\nFILE library/defs/' + d + (users[d].length > 1 ? '\nUsed by ' + users[d].length + ' pages: ' + users[d].map(p => p.name).join(', ') : '') + '\n' + THIN + '\n' + annotate(d) + '\n';
const wrap = (text, width = 100, indent = '') => {
  const rows = []; let row = '';
  for (const w of text.split(' ')) { if (row && (row + ' ' + w).length > width - indent.length) { rows.push(row); row = w; } else row = row ? row + ' ' + w : w; }
  return [...rows, row].map((r, i) => (i ? indent : '') + r).join('\n');
};

const families = [...new Set(pages.map(p => p.family))].sort();
for (const fam of families) {
  const list = pages.filter(p => p.family === fam), shared = Object.keys(users).filter(d => users[d].length > 1 && familiesOf(d).size === 1 && users[d][0].family === fam).sort();
  let text = head('CDP FRONTEND · PROCESS DEFINITIONS · ' + fam, list.length + ' pages: ' + list.map(p => p.name).join(', ').replace(/(.{1,95})(?:, |$)/g, '$1,\n').replace(/,\n$/, '')) +
    '\nThe reading key and the page file are explained in READ-ME-FIRST.txt.\n\n';
  if (shared.length) text += head('FILES SHARED BY SEVERAL PAGES OF ' + fam) + '\n' + shared.map(block).join('\n') + '\n';
  for (const p of list) {
    const own = p.defs.filter(d => users[d].length === 1), other = p.defs.filter(d => users[d].length > 1);
    text += head(fam + ' · ' + p.name, 'Page:        library/' + p.file + '\nEngines:     ' + p.engines.filter(e => e !== 'core').join(', ') + (p.others.length ? '\nEditor file: cdp-lib/' + p.others.join(', cdp-lib/') : '') +
      (other.length ? '\nAlso loads:  ' + wrap(other.map(d => d + (wide.includes(d) ? ' (in 00-shared-definitions.txt)' : ' (above)')).join(', '), 100, '             ') : '')) + '\n' + own.map(block).join('\n') +
      (own.length ? '' : 'This page has no file of its own; the shared files listed above hold its definition.\n') + '\n';
  }
  write(slug(fam) + '.txt', text);
}
write('00-shared-definitions.txt', head('CDP FRONTEND · DEFINITION FILES USED BY SEVERAL FAMILIES', wide.length + ' files. Each is loaded by its pages before the page’s own definition.') + '\n' + wide.map(block).join('\n'));

const readKey = Object.entries(KEYS).map(([k, v]) => k.padEnd(22) + wrap(v, 100, ' '.repeat(22))).join('\n');
const example = pages.find(p => p.file === 'Crystal.html');
write('READ-ME-FIRST.txt', head('CDP FRONTEND · COMMENTED PROCESS DEFINITIONS') + fs.readFileSync(path.join(__dirname, 'definitions-intro.txt'), 'utf8')
  .replace('{{PAGES}}', pages.length).replace('{{FILES}}', Object.keys(users).length).replace('{{SHELL}}', example.html.trimEnd()).replace('{{KEYS}}', readKey)
  .replace('{{LIST}}', families.map(f => (slug(f) + '.txt').padEnd(28) + f.padEnd(16) + String(pages.filter(p => p.family === f).length).padStart(3) + ' pages').join('\n')));

// Check: the code in the text files must be the code in library/defs. Removing the added lines gives the file back.
const all = wrote.map(([n]) => fs.readFileSync(path.join(out, n), 'utf8').split('\n').filter(l => !/^\s*\/\/: /.test(l)).join('\n')).join('\n');
for (const d of Object.keys(users)) { const body = fs.readFileSync(path.join(lib, 'defs', d), 'utf8').replace(/[ \t]+$/gm, '').trimEnd(); if (!all.includes(body)) throw Error('defs/' + d + ' is not complete in the text files.'); }
console.log(wrote.length + ' files, ' + wrote.reduce((a, [, n]) => a + n, 0) + ' lines, ' + Object.keys(users).length + ' definition files complete, ' + annotate.total + ' heading lines added.');
