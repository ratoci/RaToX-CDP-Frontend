// Equivalence test: original single-file editor against the cdp-lib page.
// Usage: node tests/equiv.js <Page> [--render] [--out report.json] [--only <regex>] [--smoke]
// --smoke: the first scenario only, no controls pass (the quick check used by tests/run.js).
// For each scenario in tests/scenarios/<page>.js:
//   1. load the same WAV(s) in both pages,
//   2. apply the scenario to the ORIGINAL page through its own preset functions,
//   3. take the original's preset and load it into the new page (checks preset compatibility),
//   4. compare the CDP argument list and breakpoint/table files,
//   5. with --render, render both in the WASM engine and compare the output WAV byte for byte.
// It also compares, per mode, which controls are visible and their min, max and default values.
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
// Repository root (two levels up). The original single-file editors are the reference: they live in
// reference/originals/ in the repository, or at the root of the older flat project folder.
const ROOT = path.resolve(__dirname, '..', '..');
const ORIG = process.env.EQUIV_ORIG || (fs.existsSync(path.join(ROOT, 'reference', 'originals')) ? path.join(ROOT, 'reference', 'originals') : ROOT);
const page = process.argv[2];
const doRender = process.argv.includes('--render');
const {checkPagePitches} = require('./pitch-windows');
const outIdx = process.argv.indexOf('--out');
const scenarios = require(path.join(__dirname, 'scenarios', page.toLowerCase() + '.js'));

function serve(ctx) {
  return ctx.route('http://localhost:8765/**', route => {
    const u = new URL(route.request().url());
    const file = u.pathname.startsWith('/orig/') ? path.join(ORIG, u.pathname.slice(6)) : path.join(ROOT, 'library', u.pathname.slice(5));
    if (!fs.existsSync(file)) return route.fulfill({status: 404, body: 'missing ' + file});
    const type = file.endsWith('.html') ? 'text/html' : file.endsWith('.css') ? 'text/css' : 'text/javascript';
    route.fulfill({body: fs.readFileSync(file), contentType: type});
  });
}
async function open(browser, url, wavs, loadMode, setup) {
  const ctx = await browser.newContext(); await serve(ctx);
  const pg = await ctx.newPage(); const errors = [];
  pg.on('pageerror', e => errors.push(String(e)));
  await pg.goto(url); await pg.waitForTimeout(300);
  if (loadMode) { await pg.selectOption('#mode', String(loadMode)); await pg.waitForTimeout(100); }  // a bank mode accepts several WAVs
  if (setup) { await pg.click(setup); await pg.waitForTimeout(600); if (scenarios.setupReady) await pg.waitForFunction(scenarios.setupReady, null, {timeout: 120000}); }   // e.g. a built-in test set instead of WAV files
  else { await pg.setInputFiles('#file', wavs); await pg.waitForTimeout(600); }
  return {pg, ctx, errors};
}
// Visible controls with their limits, per mode. Field inputs are f-<id>; curve lanes are <id>mode.
async function controls(pg) {
  return pg.evaluate(() => {
    const vis = e => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
    const out = {};
    for (const e of document.querySelectorAll('[id^="f-"]')) if (vis(e)) out[e.id] = {min: e.tagName === 'SELECT' ? undefined : e.min, max: e.tagName === 'SELECT' ? undefined : e.max, value: e.type === 'checkbox' ? e.checked : e.value, label: e.closest('label')?.textContent.trim().replace(/\s+/g, ' ')};
    if (!document.querySelector('[id^="f-"]')) for (const e of document.querySelectorAll('main input[id], main select[id]')) if (vis(e)) out[e.id] = {min: e.min, max: e.max, value: e.type === 'checkbox' ? e.checked : e.value, label: e.closest('label')?.textContent.trim().replace(/\s+/g, ' ')};
    for (const e of document.querySelectorAll('select[id$="mode"]')) if (e.id !== 'mode' && vis(e)) out['lane:' + e.id.slice(0, -4)] = {label: e.getAttribute('aria-label'), value: e.value};
    const d = document.getElementById('durationLabel');
    const durationInput = document.getElementById('dur') || d?.closest('label')?.querySelector('input');
    if (d && vis(d) && durationInput) out.duration = {label: d.firstChild.textContent.trim(), value: durationInput.value};
    return out;
  });
}
const md5 = b => crypto.createHash('md5').update(Buffer.from(b)).digest('hex');
// CDP writes a PEAK chunk with a creation timestamp, so whole files differ between runs.
// Compare the format and data chunks byte for byte, and the PEAK values without the timestamp.
function audioChunks(bytes) {
  const b = Buffer.from(bytes), parts = [];
  for (let p = 12; p + 8 <= b.length;) {
    const id = b.toString('latin1', p, p + 4), size = b.readUInt32LE(p + 4);
    if (id === 'PEAK') parts.push('PEAK', b.subarray(p + 8 + 8, p + 8 + size));  // skip version and timestamp
    else if (id === 'fmt ' || id === 'data') parts.push(id, b.subarray(p + 8, p + 8 + size));
    else parts.push(id);
    p += 8 + size + (size % 2);
  }
  const h = crypto.createHash('md5'); for (const x of parts) h.update(x); return h.digest('hex');
}
async function renderBytes(pg, isNew) {
  await pg.click('#render');
  for (let i = 0; i < 600; i++) {
    const r = await pg.evaluate(([isNew, expr]) => {
      const res = isNew ? CDP.page.result : expr ? eval(expr) : (typeof result !== 'undefined' ? result : null);
      const st = document.getElementById('status').textContent;
      if (res && /^Rendered/.test(st)) {
        // Hash in the page: fmt and data chunks, PEAK values without the timestamp (large renders stay in the page).
        const b = res.bytes, v = new DataView(b.buffer, b.byteOffset, b.byteLength), parts = [], enc = new TextEncoder();
        for (let p = 12; p + 8 <= b.length;) {
          const id = String.fromCharCode(...b.subarray(p, p + 4)), size = v.getUint32(p + 4, true);
          if (id === 'PEAK') parts.push(enc.encode('PEAK'), b.subarray(p + 16, p + 8 + size));
          else if (id === 'fmt ' || id === 'data') parts.push(enc.encode(id), b.subarray(p + 8, p + 8 + size));
          else parts.push(enc.encode(id));
          p += 8 + size + (size % 2);
        }
        const all = new Uint8Array(parts.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of parts) { all.set(x, o); o += x.length; }
        return crypto.subtle.digest('SHA-256', all).then(h => ({hash: Array.from(new Uint8Array(h), x => x.toString(16).padStart(2, '0')).join(''), length: b.length}));
      }
      if (/failed/.test(st)) return {error: st + ' | ' + document.getElementById('stderr').textContent};
      return null;
    }, [isNew, isNew ? null : scenarios.old?.result]);
    if (r) return r;
    await pg.waitForTimeout(100);
  }
  return {error: 'timeout'};
}

// Press Render with a stand-in Worker and keep the message the page would send to CDP.
function captureArgv(reset) {
  return new Promise(done => {
    const Real = window.Worker, finish = r => { window.Worker = Real; if (reset) new Function(reset)(); done(r); };
    window.Worker = function () { return {postMessage(m) { setTimeout(() => finish({argv: m.argv, tables: m.tables || {}})); }, terminate() {}}; };
    const b = document.getElementById('render');
    if (b.disabled) return finish({argv: ['(render disabled)'], tables: {}});
    b.click(); setTimeout(() => finish({argv: ['(no worker message)'], tables: {}}), 3000);
  });
}
(async () => {
  const browser = await chromium.launch();
  const report = {page, scenarios: [], controls: []};
  const onlyIdx = process.argv.indexOf('--only'), only = onlyIdx > 0 ? new RegExp(process.argv[onlyIdx + 1]) : null;   // --only <regex>: selected scenarios, no controls pass
  const smoke = process.argv.includes('--smoke');
  report.smoke = smoke || undefined;
  for (const sc of smoke ? scenarios.cases.slice(0, 1) : scenarios.cases.filter(c => !only || only.test(c.name))) {
    const wavs = (sc.wavs || scenarios.wavs).map(w => path.join(__dirname, 'wav', w));
    const A = await open(browser, 'http://localhost:8765/orig/' + page + '.html', wavs, sc.loadMode, scenarios.setup);
    const B = await open(browser, 'http://localhost:8765/lib/' + (process.env.EQUIV_NEWPAGE || scenarios.newPage || page) + '.html', wavs, sc.loadMode, scenarios.setup);
    const entry = {name: sc.name};
    try {
      // Apply the scenario on the original page via its preset functions, then copy the preset across.
      // Older single-file pages (scenarios.old) have no preset()/command(): the scenario gives its own apply and problem code,
      // and the argv is taken from the message the page posts to its worker when Render is pressed.
      const O = scenarios.old;
      const preset = O ? await A.pg.evaluate(new Function('sc', O.apply), sc) : scenarios.kind === 'score' ? await A.pg.evaluate(sc => {
        const p = JSON.parse(JSON.stringify(nodePreset()));
        if (sc.swap) p.sources.reverse();
        p.sources.forEach((s, i) => s.referencePitch = sc.refs[i]);
        p.parameters.attenuation = sc.atten ?? 1; p.parameters.spliceMs = sc.splice ?? 2;
        p.parameters.events = sc.events.map(([n, t, pitch, gain, dur], i) => ({id: 'event-' + (i + 1), sourceId: p.sources[n - 1].id, timeSeconds: t, midiPitch: pitch, gain, durationSeconds: dur}));
        restore(p); return nodePreset();
      }, sc) : await A.pg.evaluate(new Function('sc', `
        const p = JSON.parse(JSON.stringify(preset()));
        p.mode = sc.mode || 1;
        Object.assign(p.parameters, sc.params || {});
        for (const [k, v] of Object.entries(sc.extra || {})) p[k] = v;
        if (sc.edit) new Function('p', sc.edit)(p);   // a scenario's own change to the preset (SORTER keeps two curve snapshots)
        if (sc.automation) { p.automation.duration = sc.automation.duration ?? p.automation.duration; if (sc.automation.pitchRoll !== undefined) p.automation.pitchRoll = sc.automation.pitchRoll; if (sc.automation.set) Object.assign(p.automation, sc.automation.set);
          for (const [id, lane] of Object.entries(sc.automation.lanes || {})) Object.assign(p.automation.parameters[id], lane); }
        restore(p); return preset();`), sc);
      // sc.clickAll: press every button with this text on both pages after the preset (SHIFTER mode 2 built-in taps).
      const clickAll = t => { for (const x of [...document.querySelectorAll('button')].filter(x => x.textContent === t)) x.click(); };
      if (sc.clickAll) await A.pg.evaluate(clickAll, sc.clickAll);
      entry.oldProblem = await A.pg.evaluate(O ? new Function(O.problem) : () => typeof problem === 'function' ? problem() : validation().errors[0] || '');
      let a = O ? (entry.oldProblem ? null : O.command ? await A.pg.evaluate(typeof O.command === 'string' ? new Function(O.command) : () => command()) : await A.pg.evaluate(captureArgv, O.reset || '')) : await A.pg.evaluate(() => { try { return command(); } catch (e) { if (problem()) return null; throw e; } });   // an old page may throw while it reports a problem
      // sc.direct: settings that no valid preset holds (error cases of a page that rejects such presets); O.applyNew sets them on the new page.
      if (sc.direct && O?.applyNew) await B.pg.evaluate(new Function('sc', O.applyNew), sc);
      else await B.pg.evaluate(p => CDP.page.restore(p), preset);
      if (sc.clickAll) await B.pg.evaluate(clickAll, sc.clickAll);
      entry.newProblem = await B.pg.evaluate(() => CDP.page.problem());
      const b = await B.pg.evaluate(() => { try { return CDP.page.command(); } catch (e) { return {argv: ['(command error) ' + e.message], tables: {}}; } });
      if (!a) a = b;   // the old page shows no command while it reports a problem
      // A preset saved by the new page must load back into it unchanged.
      entry.roundTrip = await B.pg.evaluate(() => { try { const before = JSON.stringify(CDP.page.command()); CDP.page.restore(CDP.page.preset()); return JSON.stringify(CDP.page.command()) === before ? 'ok' : 'command changed'; } catch (e) { return e.message; } });
      entry.argvOld = a.argv.join(' '); entry.argvNew = b.argv.join(' ');
      entry.argvSame = entry.argvOld === entry.argvNew;
      entry.tablesSame = JSON.stringify(a.tables) === JSON.stringify(b.tables);
      if (!entry.tablesSame) { entry.tablesOld = a.tables; entry.tablesNew = b.tables; }
      entry.problemSame = entry.oldProblem === entry.newProblem;
      // RTX pages render their own job instead of one CDP run: compare that job (input files by hash).
      if (scenarios.job && !entry.oldProblem) {
        const digest = j => { const out = {...j}; out.inputs = Object.fromEntries(Object.entries(j.inputs).map(([k, v]) => [k, require('crypto').createHash('md5').update(Buffer.from(Object.values(v))).digest('hex')])); return JSON.stringify(out); };
        const ja = await A.pg.evaluate(new Function(scenarios.job.old)), jb = await B.pg.evaluate(() => { const j = CDP.page.renderJob(); const {custom, ...m} = j.message; return {...m, commandText: j.commandText}; });
        entry.jobSame = digest(ja) === digest(jb);
        if (!entry.jobSame) { entry.jobOld = digest(ja); entry.jobNew = digest(jb); console.log('   job differs\n   old: ' + entry.jobOld.slice(0, 600) + '\n   new: ' + entry.jobNew.slice(0, 600)); }
      }
      if (doRender && !entry.oldProblem && !sc.noRender) {
        const ra = await renderBytes(A.pg, false), rb = await renderBytes(B.pg, true);
        entry.render = ra.error || rb.error ? {old: ra.error || ra.hash, new: rb.error || rb.hash} : {old: ra.hash, new: rb.hash, bytes: ra.length};
        entry.renderSame = entry.render.old === entry.render.new && (!ra.error || (entry.render.note = 'both pages fail with the same message', true));
        if (!entry.renderSame && !ra.error) {
          // Some CDP options draw unseeded random values. Render the original again to tell this apart.
          const again = await renderBytes(A.pg, false);
          if (!again.error && again.hash !== entry.render.old) { entry.renderSame = null; entry.render.note = 'original differs from itself between runs (unseeded random); compared by command only'; }
        }
        if (sc.pitchWindows) entry.pitchesHz = await checkPagePitches(B.pg, sc.pitchWindows);
      }
    } catch (e) { entry.error = String(e); }
    entry.pageErrors = [...A.errors.map(e => 'old: ' + e), ...B.errors.map(e => 'new: ' + e)];
    report.scenarios.push(entry);
    console.log((entry.error ? 'ERROR ' : entry.argvSame && entry.tablesSame && entry.problemSame && entry.jobSame !== false && entry.renderSame !== false ? 'same  ' : 'DIFF  ') + sc.name +
      (entry.render ? ' render ' + (entry.renderSame ? (entry.render.note || 'identical (' + entry.render.bytes + ' bytes)') : entry.renderSame === null ? 'not repeatable in CDP, command identical' : JSON.stringify(entry.render)) : '') + (entry.error ? ' ' + entry.error : ''));
    if (!entry.argvSame) console.log('   old: ' + entry.argvOld + '\n   new: ' + entry.argvNew);
    if (!entry.problemSame) console.log('   problem old: ' + entry.oldProblem + '\n   problem new: ' + entry.newProblem);
    if (!entry.tablesSame) console.log('   tables differ');
    if (entry.roundTrip && entry.roundTrip !== 'ok') console.log('   preset round trip: ' + entry.roundTrip);
    if (entry.pageErrors.length) console.log('   page errors: ' + entry.pageErrors.join(' | '));
    await A.ctx.close(); await B.ctx.close();
  }
  if (only || smoke) {
    await browser.close();
    if (smoke && outIdx > 0) fs.writeFileSync(process.argv[outIdx + 1], JSON.stringify(report, null, 1));
    return;
  }
  // Controls per mode, defaults after loading the first WAV set.
  const wavs = scenarios.wavs.map(w => path.join(__dirname, 'wav', w));
  const A = await open(browser, 'http://localhost:8765/orig/' + page + '.html', wavs, null, scenarios.setup);
  const B = await open(browser, 'http://localhost:8765/lib/' + (process.env.EQUIV_NEWPAGE || scenarios.newPage || page) + '.html', wavs, null, scenarios.setup);
  const modes = await A.pg.evaluate(() => document.getElementById('mode') ? [...document.getElementById('mode').options].map(o => o.value) : ['1']);
  for (const m of modes) {
    for (const X of [A, B]) if (await X.pg.$('#mode')) { await X.pg.selectOption('#mode', m); await X.pg.waitForTimeout(100); }
    let ca = await controls(A.pg); const cb = await controls(B.pg);
    // scenarios.controlIds: an older page whose controls have other ids ({old id: new id}); controlValues maps select values.
    const ids = scenarios.controlIdsByMode?.[m] || scenarios.controlIds;
    if (ids) ca = Object.fromEntries(Object.entries(ids).filter(([o]) => ca[o]).map(([o, n]) => {
      const x = {...ca[o]}, map = scenarios.controlValues?.[o]; if (map && x.value in map) x.value = map[x.value]; return [n, x]; }));
    const keys = [...new Set([...Object.keys(ca), ...Object.keys(cb)])];
    const diffs = [];
    for (const k of keys) {
      const x = ca[k], y = cb[k];
      if (!x || !y) { diffs.push({control: k, old: x || 'absent', new: y || 'absent'}); continue; }
      for (const f of ['min', 'max', 'value']) if (x[f] !== y[f] && !(Number(x[f]) === Number(y[f]))) diffs.push({control: k, field: f, old: x[f], new: y[f], ...(f !== 'value' && (x[f] === '' || x[f] === undefined) ? {intended: true, note: 'limit now shown'} : {})});
      if (x.label !== y.label) diffs.push({control: k, field: 'label', old: x.label, new: y.label, intended: true});
    }
    report.controls.push({mode: m, diffs});
    const real = diffs.filter(d => !d.intended);
    console.log('mode ' + m + ' controls: ' + (real.length ? real.length + ' differences' : 'same') + ', ' + diffs.filter(d => d.intended).length + ' label or limit changes');
    for (const d of real) console.log('   ' + JSON.stringify(d));
  }
  await browser.close();
  if (outIdx > 0) fs.writeFileSync(process.argv[outIdx + 1], JSON.stringify(report, null, 1));
})();
