#!/usr/bin/env node
// Collects the facts of every page (command, modes, parameters, modules, engines) by running its scripts without a browser:
// the shared library and the definitions are loaded into a small stand-in page, and CDP.process is replaced by a
// function that only records the definition. Writes data/pages.json, which make-book.py uses for its tables.
//
//   node docs/white-book/sources/build/make-tables.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '../../../..'), lib = path.join(root, 'library');
const FAMILY = JSON.parse(fs.readFileSync(path.join(__dirname, 'families.json'), 'utf8'));
const cache = {}, script = f => cache[f] ||= new vm.Script(fs.readFileSync(path.join(lib, f), 'utf8'), {filename: f});

// An object that accepts any call or property, for the parts of the browser that a definition touches while loading.
const anything = () => new Proxy(function () {}, {get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? [][Symbol.iterator] : k === 'length' ? 0 : anything(), apply: () => anything(), construct: () => anything(), set: () => true});

function read(file) {
  const html = fs.readFileSync(path.join(lib, file), 'utf8'), got = [];
  const box = {console, URL, URLSearchParams, TextEncoder, TextDecoder, setTimeout, clearTimeout, structuredClone, crypto: globalThis.crypto, performance,
    location: {search: '', href: 'http://localhost/library/' + file, hash: '', pathname: '/library/' + file}, document: anything(), navigator: {userAgent: ''}, localStorage: {getItem: () => null, setItem() {}},
    addEventListener() {}, removeEventListener() {}, matchMedia: () => ({matches: false, addEventListener() {}}), requestAnimationFrame() {}, ResizeObserver: class { observe() {} disconnect() {} },
    HTMLElement: class {}, Element: class {}, Node: class {}, Audio: class {}, Blob, Worker: class {}, indexedDB: {}, Option: class {}, devicePixelRatio: 1, history: {replaceState() {}}, sessionStorage: {getItem: () => null, setItem() {}}};
  box.window = box.self = box.globalThis = box; vm.createContext(box);
  for (const [, s, inline] of html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)) {
    if (!s) { vm.runInContext(inline, box); continue; }
    if (/engines|manual|legal|theme/.test(s) || s.startsWith('..')) continue;
    script(s).runInContext(box);
    if (s === 'cdp-lib/cdp-lib.js') { box.CDP.process = def => { got.push(def); }; box.CDP.score = def => { got.push(def); }; }
  }
  return got[0];
}

const rows = [], failed = [];
for (const [file, [family, name]] of Object.entries(FAMILY)) {
  let d; try { d = read(file); } catch (e) { failed.push(file + ': ' + e.message); }
  const html = fs.readFileSync(path.join(lib, file), 'utf8');
  const engines = [...html.matchAll(/engines\/([^"]+)\.js/g)].map(m => m[1]).filter(e => e !== 'core');
  if (!d) { rows.push({file, family, name, engines, own: true}); continue; }
  const say = (v, ...a) => { try { return typeof v === 'function' ? v(...a) : v; } catch { return null; } };
  const params = d.params || [], modes = d.modes || [];
  rows.push({file, family, name, engines, command: d.paths?.command || [typeof d.program === 'string' ? d.program : '', typeof d.argv0 === 'string' ? d.argv0 : ''].join(' ').trim(),
    intro: String(say(d.intro, 1) || ''), modes: modes.length, only: d.onlyModes?.length || 0, params: params.length, curves: params.filter(p => p.type === 'curve').length, modules: [...new Set((d.modules || []).map(m => m.use))],
    input: d.input || 'one', text: !!d.textResult, notes: (d.notes || []).map(n => n.id).filter(i => /-\d{3}$/.test(i)), paths: d.paths?.cdp || ''});
}
fs.mkdirSync(path.join(__dirname, '../data'), {recursive: true});
fs.writeFileSync(path.join(__dirname, '../data/pages.json'), '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(rows.length + ' pages, ' + rows.filter(r => r.own).length + ' without a recorded definition'); failed.forEach(f => console.log(f));
