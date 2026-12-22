// Render test for pages that have no original single-file editor.
// Usage: node tests/render.js <Page> [--out report.json] [--only <regex>] [--smoke]
// --smoke: one scenario only, the first one that renders (the quick check used by tests/run.js).
// For each scenario in tests/render/<page>.js:
//   1. open the library page, load the WAV if needed, and apply the scenario through CDP.page.restore,
//   2. compare the validation message with the expected one (error scenarios stop here),
//   3. compare the CDP argument list and table files with the expected ones, if the scenario gives them,
//   4. render in the page, run the same command directly in cdp-wasm 0.7.0 under Node, and compare
//      the fmt and data chunks byte for byte, or use the process's signal check for unseeded audio,
//   5. optional `response`: render white noise and compare the measured magnitude response with the
//      page's computed response (responseAt of the filterBank, responsePlot or bankPreview module) at the listed
//      frequencies; `relative: true` compares the shape only (the mean difference is removed), for a process that
//      rescales its output (FILTER BANK),
//   6. `random: true` (a process that draws random values each run, such as BANK -s): compare length and format only,
//   7. a page with a text result (textResult in the definition, BANKFRQS): compare the text file with the direct run,
//      and with `expectText` or `expectFrom: 'bankPreview'` (the page's own preview, printed as CDP prints it, %lf).
// Scenario-file options for the GENERATORS pages: `extraEngines` (programs this page ships in cdp-lib/engines but cdp-wasm
// 0.7.0 does not: the direct run uses a copy of the npm package with them added), `wavs` (several input files, /in0.wav …),
// `textStdout` (the result is what CDP prints, DISTORT CYCLECNT; also per scenario), `numberedWavs` and `collectPrefix` (also per scenario), `textOutput` (the file CDP actually writes, when it differs from the output argument) and `textSetFirst` (first number
// of a text set: LOGISTIC writes out1.txt, out2.txt …), `collectPrefix` (prefix of a numbered wav set, default /note; DISTCUT writes /out0.wav …),
// `flushed` (SYSUTILS: the direct run closes the engine's files before reading them), `directText` (PTOBRK: the reference text
// comes from the scenario file's own chain of runs). `pitchSource` (REPITCH) makes a binary pitch file (.frq) from the fixture
// WAV with pvoc anal 1 and repitch getpitch 1; `outputFile` names the output to compare; `expectWindows` checks only the window
// count of a binary pitch result (a fault-layer chain). `analysisSource` makes a .ana or .pvx from the fixture WAV
// with PVOC ANAL mode 1. `analysisResult: true` compares the Analysis file result's native chunks.
// Pages whose source can be a WAV also get the shared check in spectral-wav.js.
const {launch} = require('./browser');
const {checkPagePitches} = require('./pitch-windows');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const page = process.argv[2];
const outIdx = process.argv.indexOf('--out'), onlyIdx = process.argv.indexOf('--only');
const only = onlyIdx > 0 ? new RegExp(process.argv[onlyIdx + 1]) : null;
const scenarios = require(path.join(__dirname, 'render', page.toLowerCase() + '.js'));

function serve(ctx) {
  return ctx.route('http://localhost:8765/**', route => {
    const u = new URL(route.request().url()), file = path.join(ROOT, 'library', u.pathname.slice(1));
    if (!fs.existsSync(file)) return route.fulfill({status: 404, body: 'missing ' + file});
    route.fulfill({body: fs.readFileSync(file), contentType: file.endsWith('.html') ? 'text/html' : file.endsWith('.css') ? 'text/css' : 'text/javascript'});
  });
}
// The cdp-wasm package, or a temporary copy with the page's extra engines added to wasm/ and to the manifest.
function engineDir(extra) {
  const src = path.join(ROOT, 'node_modules', 'cdp-wasm');
  if (!extra || !extra.length) return src;
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cdp-wasm-')); fs.cpSync(src, dir, {recursive: true});
  const manPath = path.join(dir, 'wasm', 'manifest.json'), man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
  for (const e of extra) {
    const js = fs.readFileSync(path.join(ROOT, 'library', 'cdp-lib', 'engines', e + '.js'), 'utf8');
    for (const [, name, b64] of js.matchAll(/\['([\w.-]+\.wasm)'\]="([^"]+)"/g)) {
      fs.writeFileSync(path.join(dir, 'wasm', name), Buffer.from(b64, 'base64'));
      const prog = name.slice(0, -5); if (!man.programs.includes(prog)) man.programs.push(prog);
    }
  }
  fs.writeFileSync(manPath, JSON.stringify(man));
  return dir;
}
function chunks(bytes) {
  const b = Buffer.from(bytes), out = {};
  for (let p = 12; p + 8 <= b.length;) { const id = b.toString('latin1', p, p + 4), size = b.readUInt32LE(p + 4); out[id.trim()] = b.subarray(p + 8, p + 8 + size); p += 8 + size + (size & 1); }
  return out;
}
function noiseWav(seconds, rate = 44100) {
  const n = Math.round(seconds * rate), data = Buffer.alloc(n * 4); let s = 12345;
  for (let i = 0; i < n; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; data.writeFloatLE(((s / 4294967296) - .5) * .2, i * 4); }
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(3, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}
// Average magnitude spectrum (Hann, N points) of mono float samples, by direct DFT at given frequencies.
function magnitudes(x, rate, freqs, N = 32768) {
  const frames = Math.floor((x.length - N) / (N / 2));
  return freqs.map(f => {
    let acc = 0; const w = 2 * Math.PI * f / rate;
    for (let k = 0; k < frames; k++) { let re = 0, im = 0; const o = k * N / 2; for (let i = 0; i < N; i++) { const v = x[o + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / (N - 1))); re += v * Math.cos(w * i); im -= v * Math.sin(w * i); } acc += re * re + im * im; }
    return Math.sqrt(acc / frames);
  });
}
function floats(bytes) { const d = chunks(bytes).data; return new Float32Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.length)); }

(async () => {
  const engines = engineDir(scenarios.extraEngines);
  const {CDP} = await import(path.join(engines, 'src', 'index.js'));
  const cdpPlain = new CDP({simd: scenarios.simd});
  // A page may run CDP with environment variables (ITERATED: CDP_MEMORY_BBSIZE, ITERATED-001). The page's worker
  // passes them as Module.ENV; for the direct run a copy of the cdp-wasm files is made whose glue reads
  // globalThis.CDP_TEST_ENV, so the direct run gets the same environment.
  let cdpEnv = null;
  const cdpFor = env => {
    if (!env) return cdpPlain;
    if (!cdpEnv) {
      const src = path.join(engines, 'wasm'), dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cdp-env-'));
      for (const f of fs.readdirSync(src)) if (f !== 'cdp-core.js') fs.symlinkSync(path.join(src, f), path.join(dir, f));
      const glue = fs.readFileSync(path.join(src, 'cdp-core.js'), 'utf8');
      if (!glue.includes('var ENV={};')) throw Error('cdp-core.js: ENV not found');
      fs.writeFileSync(path.join(dir, 'cdp-core.js'), glue.replace('var ENV={};', 'var ENV=globalThis.CDP_TEST_ENV||{};'));
      cdpEnv = new CDP({baseUrl: require('url').pathToFileURL(dir + '/').href});
    }
    globalThis.CDP_TEST_ENV = env;
    return cdpEnv;
  };
  let commandEnv = null;
  // `flushed` (SYSUTILS): the program leaves its output file open, so a plain cdp-wasm run returns an empty file. The
  // direct run then closes the engine's streams (FS.quit) before it reads the outputs, as the page's flushedText job does.
  async function flushedRun(program, argv, {inputs = {}, outputs = []} = {}) {
    let stdout = '', exitCode = 0;
    const M = await cdpPlain._instantiate(program, {noInitialRun: true, print: s => { stdout += s + '\n'; }, printErr: s => { stdout += s + '\n'; }});
    for (const [p, d] of Object.entries(inputs)) M.FS.writeFile(p, d);
    try { exitCode = M.callMain(argv.slice()) ?? 0; } catch (e) { if (typeof e?.status !== 'number') throw e; exitCode = e.status; }
    M.FS.quit();
    const out = {};
    for (const o of outputs) { try { out[o] = M.FS.readFile(o); } catch (e) { /* not written */ } }
    return {exitCode, stdout, stderr: '', outputs: out};
  }
  const cdp = {run: (...a) => scenarios.flushed ? flushedRun(...a) : cdpFor(commandEnv).run(...a)};
  const browser = await launch(), report = [];
  let envelopeFixture;
  async function envelopeAsset() {
    if (!envelopeFixture) {
      const data = new TextEncoder().encode('0 0.15\n0.2 0.85\n0.6 0.24\n1.2 0.93\n1.6 0.4\n2 0.2\n');
      const r = await cdpPlain.run('envel', ['brktoenv', '/fixture.txt', '/fixture.evl', '20'],
        {inputs: {'/fixture.txt': data}, outputs: ['/fixture.evl']});
      if (!r.outputs['/fixture.evl']) throw Error('CDP could not make the .evl test fixture: ' + r.stdout);
      envelopeFixture = r.outputs['/fixture.evl'];
    }
    return envelopeFixture;
  }
  let failures = 0;
  const smoke = process.argv.includes('--smoke');
  const list = smoke ? [scenarios.list.find(sc => !sc.problem && !sc.renderError) || scenarios.list[0]] : scenarios.list;
  for (const sc of list) {
    if (only && !only.test(sc.name)) continue;
    const ctx = await browser.newContext(); await serve(ctx);
    const pg = await ctx.newPage(), errors = []; pg.on('pageerror', e => errors.push(String(e)));
    await pg.goto('http://localhost:8765/' + page + '.html' + (sc.query || '')); await pg.waitForTimeout(300);   // `query`: a page option such as ?program=list (Tangent+)
    const wavList = sc.wavs || scenarios.wavs;
    const wavBytes = scenarios.generator || wavList ? null : sc.noise ? noiseWav(sc.noise) : fs.readFileSync(path.join(__dirname, 'wav', sc.wav || scenarios.wav));
    const multi = wavList ? wavList.map(w => fs.readFileSync(path.join(__dirname, 'wav', w))) : null;
    const pitch = sc.pitchSource || scenarios.pitchSource;
    const analysis = sc.analysisSource || scenarios.analysisSource || (pitch && {});
    let inputPath = '/in.wav', inputBytes = wavBytes;
    if (analysis) {
      inputPath = '/in.' + (analysis.format || 'ana');
      const made = await cdpPlain.run('pvoc', ['anal', '1', '/fixture.wav', inputPath, ...(analysis.flags || [])],
        {inputs: {'/fixture.wav': wavBytes}, outputs: [inputPath]});
      if (!made.outputs[inputPath]) throw Error('PVOC could not write the analysis test input: ' + made.stdout);
      inputBytes = Buffer.from(made.outputs[inputPath]);
    }
    if (pitch) {   // `pitchSource` (REPITCH): a binary pitch file made from the fixture WAV with repitch getpitch 1 (flags)
      const made = await cdpPlain.run('repitch', ['getpitch', '1', inputPath, '/tone.ana', '/in.frq', ...(pitch.flags || [])],
        {inputs: {[inputPath]: inputBytes}, outputs: ['/in.frq']});
      if (!made.outputs['/in.frq']) throw Error('REPITCH could not write the pitch-file test input: ' + made.stdout);
      inputPath = '/in.frq'; inputBytes = Buffer.from(made.outputs['/in.frq']);
    }
    // A native binary source derived from the WAV fixture, such as a REPITCH pitch track.
    if (scenarios.makeSource) inputBytes = Buffer.from(await scenarios.makeSource(cdpPlain, wavBytes, sc));
    if (inputBytes) {
      await pg.setInputFiles('#file', {name: 'render-src.' + inputPath.split('.').at(-1),
        mimeType: analysis ? 'application/octet-stream' : 'audio/wav', buffer: inputBytes});
      await pg.waitForTimeout(500);
    } else if (multi) {
      await pg.setInputFiles('#file', multi.map((buffer, i) => ({name: wavList[i], mimeType: 'audio/wav', buffer})));
      await pg.waitForTimeout(800);
    }
    // `auxWav` (or a list, `auxWavs`): further input sounds loaded through the page's own file inputs (FASTCONV, MODIFY CONVOLVE …).
    const auxList = sc.auxWavs || (sc.auxWav ? [sc.auxWav] : []), auxiliary = auxList.map(a => fs.readFileSync(path.join(__dirname, 'wav', a.file)));
    // A page whose input list depends on the mode (MODIFY LOUDNESS) gets the scenario's mode before the extra sounds.
    if (auxList.length && sc.mode) await pg.evaluate(m => { const p = CDP.page.preset(); if (p.mode !== m) { p.mode = m; CDP.page.restore(p); } }, sc.mode);
    for (const [i, a] of auxList.entries()) {
      await pg.setInputFiles(a.selector, {name: a.file, mimeType: 'audio/wav', buffer: auxiliary[i]});
      await pg.waitForTimeout(150);
    }
    if (auxList.length && !sc.problem) await pg.waitForFunction(() => !document.getElementById('render').disabled);
    const assets = {};
    for (const {path: target, wav, selector} of sc.assets || scenarios.assets || []) {
      const name = wav || 'fixture.evl';
      const bytes = wav ? fs.readFileSync(path.join(__dirname, 'wav', wav)) : await envelopeAsset();
      await pg.setInputFiles(selector, {name, mimeType: wav ? 'audio/wav' : 'application/octet-stream', buffer: Buffer.from(bytes)});
      await pg.waitForFunction(({selector, name}) => {
        const field = document.querySelector(selector);
        return field?.closest('.controls').querySelector('[role="status"]').textContent === name;
      }, {selector, name});
      assets[target] = new Uint8Array(bytes);
    }
    // Derived auxiliary inputs must be identical in the page and the direct engine run.
    if (scenarios.prepareInputs) {
      if (sc.mode) await pg.evaluate(mode => {
        const preset = CDP.page.preset();
        if (preset.mode !== mode) { preset.mode = mode; CDP.page.restore(preset); }
      }, sc.mode);
      Object.assign(assets, await scenarios.prepareInputs({page: pg, scenario: sc, cdp: cdpPlain, inputPath, inputBytes, wavBytes}));
    }
    const sourceInputs = () => {
      const inputs = inputBytes ? {[inputPath]: new Uint8Array(inputBytes)} : multi ? Object.fromEntries(multi.map((b, i) => ['/in' + i + '.wav', new Uint8Array(b)])) : {};
      auxList.forEach((a, i) => { inputs[a.path] = new Uint8Array(auxiliary[i]); });
      return Object.assign(inputs, assets);
    };
    let applied = await pg.evaluate(sc => {
      const p = CDP.page.preset(); p.mode = sc.mode ?? p.mode; Object.assign(p.parameters, sc.parameters || {});
      if (sc.duration !== undefined) p.automation.duration = sc.duration;
      if (sc.timeline) Object.assign(p.automation, sc.timeline);
      for (const [id, a] of Object.entries(sc.automation || {})) Object.assign(p.automation.parameters[id], a);
      Object.assign(p, sc.preset || {});
      try { CDP.page.restore(p); } catch (e) { return {error: e.message}; }
      return {problem: CDP.page.problem(), command: CDP.page.problem() ? null : CDP.page.command()};
    }, sc);
    // `waitProblem: true`: a check that needs a result the page computes in the background (PSOW: the grains CDP finds).
    if (!applied.error && sc.waitProblem && sc.problem instanceof RegExp) {
      await pg.waitForFunction(re => new RegExp(re).test(CDP.page.problem()), sc.problem.source, {timeout: 30000}).catch(() => {});
      applied.problem = await pg.evaluate(() => CDP.page.problem());
    }
    if (!applied.error && sc.paste) {
      const {path, text, edit} = sc.paste;
      await pg.locator('#dataBox > summary').click();
      const file = pg.getByRole('textbox', {name: 'Text of ' + path, exact: true});
      await file.fill(text);
      await pg.locator('.datafile').filter({has: file}).getByRole('button', {
        name: edit ? 'Load into the editor' : 'Use for the render', exact: true
      }).click();
      applied = await pg.evaluate(() => ({problem: CDP.page.problem(), command: CDP.page.problem() ? null : CDP.page.command()}));
    }
    const row = {name: sc.name, problem: applied.problem ?? applied.error, errors};
    const fail = msg => { row.fail = (row.fail ? row.fail + '; ' : '') + msg; };
    if (scenarios.dataPanel && !(await pg.evaluate(() => {
      const panel = document.getElementById('dataPanel'), render = document.getElementById('render');
      return !!(panel?.compareDocumentPosition(render) & Node.DOCUMENT_POSITION_FOLLOWING);
    }))) fail('Data files panel must precede Render');
    if (applied.error) fail('preset: ' + applied.error);
    else if (sc.problem instanceof RegExp ? !sc.problem.test(applied.problem || '') : (sc.problem || '') !== applied.problem) fail('validation “' + applied.problem + '”, expected “' + (sc.problem || '') + '”');
    if (!row.fail && !sc.problem) {
      const {argv, tables, env} = applied.command; row.argv = argv; row.tables = tables; commandEnv = env || null; if (env) row.env = env;
      if (sc.env !== undefined && JSON.stringify(sc.env) !== JSON.stringify(env || null)) fail('env ' + JSON.stringify(env || null));
      if (sc.argv && JSON.stringify(sc.argv) !== JSON.stringify(argv)) fail('argv ' + JSON.stringify(argv));
      for (const [k, v] of Object.entries(sc.tables || {})) if (tables[k] !== v) fail('table ' + k + ' ' + JSON.stringify(tables[k]));
      await pg.click('#render');
      await pg.waitForFunction(() => /^(Rendered|Render failed|Prepared)/.test(document.getElementById('status').textContent), null, {timeout: 120000});
      const status = await pg.textContent('#status'); row.status = status;
      // `textModes`: a page whose result is text only in some modes (CHIRIKOV 3–4).
      const textPage = scenarios.textModes ? scenarios.textModes.includes(sc.mode) : await pg.evaluate(() => !!CDP.page.module('textResult'));
      if (sc.renderError) {
        if (!status.startsWith('Render failed') || !status.includes(sc.renderError)) fail(status);
      } else if (scenarios.native) {
        if (!status.startsWith('Prepared')) fail(status);
        else {
          try {
            const skipped = await scenarios.afterRender(pg, sc);
            if (skipped) row.skipped = skipped;
          } catch (e) { fail('native render: ' + e.message); }
        }
      } else if (!status.startsWith('Rendered')) fail(status);
      else if (sc.expectWindows !== undefined) {   // a fault-layer chain of runs (REPITCH GENERATE + CUT): the window count of the file
        const data = chunks(await pg.evaluate(() => Array.from(CDP.page.module('textResult').bytes))).data;
        row.windows = data.length / 4;
        if (row.windows !== sc.expectWindows) fail(row.windows + ' windows, expected ' + sc.expectWindows);
      }
      else if (sc.peakCount !== undefined || scenarios.binaryResult || scenarios.binaryModes?.includes(sc.mode) || scenarios.analysisResult) {
        const inputs = sourceInputs();
        for (const [name, data] of Object.entries(tables)) inputs[name] = new TextEncoder().encode(data);
        const outPath = sc.outputFile ?? scenarios.outputFile ?? argv.find(arg => /out\.(evl|txt|wav|ana|pvx|frq|trn)$/.test(arg)).replace(/^-f/, '');
        const r = await cdp.run(scenarios.program, argv, {inputs, outputs: [outPath]});
        if (sc.peakCount !== undefined) {
          const direct = r.stdout.match(/Number of peaks = (\d+)/);
          const shown = await pg.evaluate(() => CDP.page.module('textResult').report);
          row.peaks = direct ? Number(direct[1]) : null;
          if (row.peaks !== sc.peakCount || shown !== direct?.[0]) fail('peak count differs: ' + shown);
          if (sc.nativeMessage && !r.stdout.includes(sc.nativeMessage)) fail('expected native output-write error missing');
        } else {
          const bytes = await pg.evaluate(() => Array.from(CDP.page.module('textResult').bytes));
          const actual = chunks(bytes);
          const reference = r.outputs[outPath] ? chunks(r.outputs[outPath]) : {};
          const meta = chunk => chunk?.toString('ascii').replace(/DATE\n[a-f0-9]+/i, 'DATE');
          // random: true (BLUR DRUNK seeds its walk from the clock): same format, header and length, not the same bytes.
          // randomLength: the clock seed changes the length too (REPITCH APPROX: 3894 values in, 3914 to 3950 out).
          const random = sc.random ?? scenarios.random;
          row.identical = !!reference.data && actual.fmt.equals(reference.fmt) && meta(actual.LIST) === meta(reference.LIST)
            && (random ? actual.data.length === reference.data.length || !!(sc.randomLength ?? scenarios.randomLength) && actual.data.length > 0 : actual.data.equals(reference.data));
          if (row.identical && random) row.identical = 'random';
          if (!row.identical) fail('binary result differs from the direct engine');
          if (scenarios.afterRender) {
            try { await scenarios.afterRender(pg, sc); }
            catch (e) { fail('editor interaction: ' + e.message); }
          }
        }
      }
      else if (textPage || (sc.numberedWavs ?? scenarios.numberedWavs)) {
        try {
          const inputs = sourceInputs();
          for (const [name, data] of Object.entries(tables)) inputs[name] = new TextEncoder().encode(data);
          if (textPage) {
            const outPath = sc.textOutput ?? scenarios.textOutput ?? argv.find(arg => arg.endsWith('/out.txt'));
            // A process that writes several text files (VFILTERS: out0.txt, out1.txt …): compare every one.
            if (scenarios.textSet) {
              const set = await pg.evaluate(() => CDP.page.module('textResult').files().map(f => [f.name, new TextDecoder().decode(f.bytes)]));
              const extra = '/out' + (set.length + (scenarios.textSetFirst || 0)) + '.txt', r = await cdp.run(scenarios.program, argv, {inputs, outputs: [...set.map(([n]) => '/' + n), extra]});
              row.files = set.map(([n]) => n);
              row.identical = set.every(([n, t]) => r.outputs['/' + n] && new TextDecoder().decode(r.outputs['/' + n]) === t) && !r.outputs[extra];
              if (!row.identical) fail('text files differ from the direct engine');
              if (sc.fileCount !== undefined && set.length !== sc.fileCount) fail(set.length + ' files, expected ' + sc.fileCount);
              if (sc.expectText !== undefined && set[0][1] !== sc.expectText) fail('first file differs: ' + JSON.stringify(set[0][1]));
            } else if (sc.textStdout ?? scenarios.textStdout) {   // a process that prints its result and writes no file (DISTORT CYCLECNT, MODIFY FINDPAN)
              const r = await cdp.run(scenarios.program, argv, {inputs});
              const text = await pg.evaluate(() => CDP.page.module('textResult').text);
              // Undecodable bytes (ASCIIGET prints the end-of-file value) decode as U+FFFD in the browser and as lone surrogates in Node.
              const plain = s => s.trim().replace(/[\uD800-\uDFFF\uFFFD]+/g, '?');
              row.identical = plain(text) === plain(r.stdout); row.text = text.trim();
              if (!row.identical) fail('printed text differs from the direct engine: ' + JSON.stringify([text, r.stdout]));
            } else {
              // `directText(cdp, inputs, argv, sc)`: a page that runs several programs (PTOBRK) makes the reference itself.
              const r = scenarios.directText ? null : await cdp.run(scenarios.program, argv, {inputs, outputs: [outPath]});
              const text = await pg.evaluate(() => CDP.page.module('textResult').text);
              const direct = scenarios.directText ? await scenarios.directText(cdp, inputs, argv, sc) : r.outputs[outPath] ? new TextDecoder().decode(r.outputs[outPath]) : null;
              row.identical = text === direct;
              row.lines = text.split('\n').filter(Boolean).length;
              if (!row.identical) fail('text differs from the direct engine');
              const expected = sc.expectText ?? (sc.expectFrom ? await pg.evaluate(id =>
                CDP.page.module(id).hz.map(h => h.toFixed(6)).join('\n') + '\n', sc.expectFrom) : null);
              if (expected !== null && expected !== text) fail('text differs from the expected list: ' + JSON.stringify(text.slice(0, 120)));
            }
          } else {
            const files = await require('./page-files')(pg, 'numberedWavs');
            const r = await cdp.run(scenarios.program, argv, {inputs, collect: [].concat(sc.collectPrefix || scenarios.collectPrefix || scenarios.numberedWavPrefix || '/note').map(prefix => ({prefix, ext: 'wav'}))});   // a list of prefixes: SFEDIT TWIXT 4 (out.wav, ou1.wav …)
            if ((!sc.random && files.length !== Object.keys(r.outputs).length) || (sc.fileCount !== undefined && files.length !== sc.fileCount)) fail('unexpected output file count');
            for (const [name, bytes] of files) {
              const direct = r.outputs['/' + name];
              if (!direct) { if (!sc.random) fail('missing direct output ' + name); continue; }
              const a = chunks(bytes), b = chunks(direct);
              if (sc.random) { row.identical = 'random'; if (!a.fmt.equals(b.fmt)) fail(name + ' format differs from the direct engine'); continue; }   // random cuts (SFEDIT RANDCHUNKS, RANDCUTS): format only
              if (!a.fmt.equals(b.fmt) || !a.data.equals(b.data)) fail(name + ' differs from the direct engine');
            }
            row.files = files.map(([name]) => name);
          }
          await scenarios.afterRender?.(pg, sc);
        } catch (e) { fail('result: ' + e.message); }
      } else {
        const pageOut = Buffer.from(await pg.evaluate(() => Array.from(CDP.page.result.bytes)));
        const reference = [];
        for (const run of sc.referenceRuns || [{argv, tables}]) {
          const inputs = sourceInputs();
          for (const [k, v] of Object.entries(run.tables)) inputs[k] = new TextEncoder().encode(v);
          // `direct(cdp, inputs, argv, sc)`: a page that runs a chain of programs (TRANSIT: preparation steps, transit,
          // newmix) makes the reference WAV itself from the same inputs and argument list.
          if (scenarios.direct) {
            const bytes = await scenarios.direct(cdp, inputs, run.argv, sc);
            if (!bytes) { fail('direct chain wrote no output'); break; }
            reference.push(chunks(bytes)); continue;
          }
          const outName = run.argv.find(a => /out\.wav$/.test(a)), outPath = outName.replace(/^-f/, '');
          // Declared WAV outputs are automatically promoted to float by cdp-wasm.
          const output = outName === outPath ? {collect: [{prefix: outPath.slice(0, -4), ext: 'wav'}]} : {outputs: [outPath]};
          const r = await cdp.run(scenarios.program, run.argv, {inputs, ...output});
          if (sc.plainFails) {   // the same command without the page's environment fails in CDP (ITERATED-001)
            const r0 = await cdpPlain.run(scenarios.program, run.argv, {inputs, ...output}), msg = r0.stderr + r0.stdout;
            row.plainError = msg.trim().split('\n').pop();
            if (r0.outputs[outPath] || !sc.plainFails.test(msg)) fail('without the environment CDP did not fail as expected: ' + row.plainError);
          }
          if (!r.outputs[outPath]) { fail('node run failed: ' + (r.stderr + r.stdout).slice(-200)); break; }
          reference.push(chunks(r.outputs[outPath]));
        }
        if (reference.length && !row.fail) {
          const a = chunks(pageOut), b = reference[0];
          if (sc.referenceRuns) {
            if (reference.some(part => !part.fmt.equals(b.fmt))) fail('reference runs have different WAV formats');
            b.data = Buffer.concat(reference.map(part => part.data));
          }
          if (sc.random) { row.identical = 'random'; if (!a.fmt.equals(b.fmt) || (!sc.randomLength && a.data.length !== b.data.length)) fail('format or length differs from direct cdp-wasm run'); if (a.fmt.readUInt16LE(14) === 32) { const v = floats(pageOut); if (v.some(x => !Number.isFinite(x))) fail('invalid samples'); } }   // 16-bit output (MODIFY SAUSAGE) has no invalid values
          else {
            row.identical = a.fmt.equals(b.fmt) && a.data.equals(b.data);
            if (scenarios.compareAudio) {
              row.signalMatches = a.fmt.equals(b.fmt) && scenarios.compareAudio(a.data, b.data, sc);
              if (!row.signalMatches) fail('page or direct cdp-wasm render fails the signal check');
            } else if (!row.identical) fail('page render differs from direct cdp-wasm run');
          }
          row.seconds = a.data.length / a.fmt.readUInt16LE(12) / a.fmt.readUInt32LE(4);
          if (sc.response) {
            const rate = 44100, input = floats(wavBytes), output = floats(pageOut).subarray(0, input.length);
            const inM = magnitudes(input, rate, sc.response), outM = magnitudes(output, rate, sc.response);
            const predicted = await pg.evaluate(fs => { const m = CDP.page.module('filterBank') || CDP.page.module('timedBank') || CDP.page.module('responsePlot') || CDP.page.module('bankPreview'); return fs.map(f => m.responseAt(f)); }, sc.response);
            row.response = sc.response.map((f, i) => ({f, measuredDb: +(20 * Math.log10(outM[i] / inM[i])).toFixed(2), predictedDb: +(20 * Math.log10(predicted[i])).toFixed(2)}));
            if (sc.relative) { const shift = row.response.reduce((s, x) => s + x.measuredDb - x.predictedDb, 0) / row.response.length; row.levelShiftDb = +shift.toFixed(2); for (const x of row.response) x.predictedDb = +(x.predictedDb + shift).toFixed(2); }
            const worst = Math.max(...row.response.map(x => Math.abs(x.measuredDb - x.predictedDb)));
            row.responseMaxErrorDb = +worst.toFixed(2);
            if (worst > (sc.toleranceDb ?? .25)) fail('response differs by ' + worst.toFixed(2) + ' dB');
          }
          if (scenarios.afterRender) {
            try { await scenarios.afterRender(pg, sc); }
            catch (e) { fail('editor interaction: ' + e.message); }
          }
          if (sc.pitchWindows) {
            try { row.pitchesHz = await checkPagePitches(pg, sc.pitchWindows); }
            catch (e) { fail('pitch roll: ' + e.message); }
          }
        }
      }
    }
    if (errors.length) fail('page errors: ' + errors.join(' | '));
    if (row.fail) failures++;
    console.log((row.fail ? 'FAIL ' : row.skipped ? 'skip ' : 'ok   ') + sc.name + (row.fail ? ' · ' + row.fail : row.skipped ? ' · ' + row.skipped : row.problem ? ' · “' + row.problem + '”' : ' · ' + (row.seconds ? row.seconds.toFixed(3) + ' s' : '') + (row.responseMaxErrorDb !== undefined ? ' · response within ' + row.responseMaxErrorDb + ' dB' : '')));
    report.push(row); await ctx.close();
  }
  // Every page whose source can be a WAV gets the shared check of spectral-wav.js (not in the smoke run).
  if (!smoke && (!only || only.test('WAV source'))) {
    const ctx = await browser.newContext(); await serve(ctx);
    const pg = await ctx.newPage(), errors = []; pg.on('pageerror', e => errors.push(String(e)));
    await pg.goto('http://localhost:8765/' + page + '.html'); await pg.waitForTimeout(150);
    if (await pg.locator('#wavAnalysis').count()) {
      const row = {name: 'WAV source, saving in both formats and resynthesis', errors};
      try { const note = await require('./spectral-wav')(pg, cdpPlain, chunks); if (note) row.note = note; if (errors.length) throw Error('page errors: ' + errors.join(' | ')); }
      catch (e) { row.fail = e.message; failures++; }
      console.log((row.fail ? 'FAIL ' : 'ok   ') + row.name + (row.fail ? ' · ' + row.fail : row.note ? ' · ' + row.note : ''));
      report.push(row);
    }
    await ctx.close();
  }
  await browser.close();
  if (outIdx > 0) fs.writeFileSync(process.argv[outIdx + 1], JSON.stringify({page, date: new Date().toISOString(), ...(smoke ? {smoke} : {}), failures, scenarios: report}, null, 1));
  console.log(failures ? failures + ' failed' : 'all passed');
  process.exit(failures ? 1 : 0);
})();
