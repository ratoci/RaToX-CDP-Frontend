// HOUSEKEEP browser tests. Compare the command and every produced file with a
// direct CDP WASM invocation in a fresh filesystem. Run with Node and Playwright.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {spawnSync} = require('node:child_process');
const {launch} = require('./browser');

const library = path.resolve(__dirname, '..');
const fixture = name => fs.readFileSync(path.join(__dirname, 'wav', name));
const mono = fixture('mono-a.wav'), short = fixture('mono-b.wav');
const stereo = fixture('stereo.wav'), gaps = fixture('gaps.wav');
const text = value => Buffer.from(value);
const wave = (name, bytes) => ({name, bytes});

function pcm(channels, rate, frames, sample, float = false) {
  const size = float ? 4 : 2, block = channels * size;
  const bytes = Buffer.alloc(44 + frames * block);
  bytes.write('RIFF'); bytes.writeUInt32LE(bytes.length - 8, 4); bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(float ? 3 : 1, 20); bytes.writeUInt16LE(channels, 22);
  bytes.writeUInt32LE(rate, 24); bytes.writeUInt32LE(rate * block, 28);
  bytes.writeUInt16LE(block, 32); bytes.writeUInt16LE(size * 8, 34);
  bytes.write('data', 36); bytes.writeUInt32LE(bytes.length - 44, 40);
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const offset = 44 + i * block + c * size, value = sample(i, c);
      if (float) bytes.writeFloatLE(value, offset);
      else bytes.writeInt16LE(value, offset);
    }
  }
  return bytes;
}

const quad = pcm(4, 44100, 4410, (i, c) => Math.round(7000 * Math.sin(i * (.03 + c * .02))));
const blip = pcm(1, 44100, 44100, i => i < 22000 || i >= 22040 ? 0 : Math.round(5000 * Math.sin(i)));
const floating = pcm(1, 44100, 4410, i => .45 * Math.sin(i * .06), true);
const leftGap = pcm(2, 44100, 4410, (i, c) => c === 0 && i >= 1323 && i < 3087 ? 0 : 6600);
const endAboveGate = pcm(1, 44100, 44100, n => (n > 1000 && n < 6000) || n > 14000 ? Math.round(8500 * Math.sin(n * .1)) : 0);
const mono48 = pcm(1, 48000, 1200, i => Math.round(7000 * Math.sin(i * .03)));
const audio = (bytes, filename = 'source.wav') => ({source: [wave(filename, bytes)], inputs: {'/in.wav': bytes}});
const bank = (...bytes) => ({source: bytes.map((a, i) => wave('slot-' + (i + 1) + '.wav', a)),
  inputs: Object.fromEntries(bytes.map((a, i) => ['/in' + i + '.wav', a]))});
const staged = files => ({assets: Object.entries(files).map(([name, bytes]) => ({name, bytes})), inputs: files});
const numbered = () => Array.from({length: 5}, (_, n) => 'slice-' + n + '.wav');
const wavOut = ['out.wav'];
const firstBatch = 'modify loudness 1 old.wav one.wav 1\nmodify loudness 1 old.wav two.wav 1\n';
const secondBatch = 'modify loudness 1 old.wav one.wav 1\nmodify loudness 1 other.wav two.wav 2\n';
const supporting = {'a.wav': mono, 'b.wav': stereo, 'notes.txt': text('some plain text\n'), 'c.wav': mono48};
const listed = 'a.wav\nb.wav\nnotes.txt\nc.wav\n';
const cases = [
  {page: 'Bakup', ...bank(mono, short), argv: ['bakup', '/in0.wav', '/in1.wav', '/out.wav'], outs: wavOut,
    inspect: bytes => assert(wavFrames(bytes) > 5 * 44100, 'silence separates and follows the sources')},
  ...[1, 2].map(mode => ({
    page: 'Batchexpand', mode, ...staged({'a.wav': mono, 'b.wav': short}),
    preset: {template: mode === 1 ? firstBatch : secondBatch, values: '.5 1.5\n'},
    tables: {'template.bat': mode === 1 ? firstBatch : secondBatch, 'values.txt': '.5 1.5\n'},
    argv: ['batchexpand', String(mode), 'template.bat', 'a.wav', 'b.wav', 'expanded.bat', 'values.txt', '4', '5', '6'], outs: ['expanded.bat'],
    inspect: bytes => assert.match(bytes.toString(), mode === 1 ? /a_b0\.wav \.5\n[\s\S]+b_b1\.wav 1\.5\n$/ : /a_b\.wav \.5\n[\s\S]+b_b\.wav 1\.5\n$/)
  })),
  ...[1, 2, 3, 4, 5].map(mode => ({page: 'Bundle', mode, ...staged(supporting),
    argv: ['bundle', String(mode), ...Object.keys(supporting), 'bundle.txt'], outs: ['bundle.txt'],
    inspect: bytes => assert.equal(bytes.toString(), ['a.wav\nb.wav\nnotes.txt\nc.wav\n', 'a.wav\nb.wav\nc.wav\n',
      'a.wav\nb.wav\nc.wav\n', 'a.wav\n', 'a.wav\n'][mode - 1])})),
  {page: 'Chanphase', program: 'chanphase', ...audio(stereo), parameters: {channel: 2},
    argv: ['chanphase', '/in.wav', '/out.wav', '2'], outs: wavOut,
    inspect: bytes => {
      const input = pcmData(stereo), output = pcmData(bytes);
      const inputPeak = Math.max(...samplesAt(input, 2, 0, 2000).map(Math.abs));
      assert(inputPeak > 0);
      for (let i = 0; i < 2000; i++) {
        assert(Math.abs(input.readInt16LE(i * 4) - output.readInt16LE(i * 4)) <= 1);
        assert(Math.abs(input.readInt16LE(i * 4 + 2) + output.readInt16LE(i * 4 + 2)) <= 1);
      }
    }},
  ...[1, 2, 3, 4, 5].map(mode => ({page: 'Chans', mode, ...audio(mode === 5 ? mono : stereo),
    parameters: mode === 3 ? {channel: 2} : mode === 4 ? {invert: true} : {},
    argv: ['chans', String(mode), '/in.wav', ...[['1'], [], ['/out.wav', '2'], ['/out.wav', '-p'], ['/out.wav']][mode - 1]],
    outs: [['in_c1.wav'], ['in_c1.wav', 'in_c2.wav'], wavOut, wavOut, wavOut][mode - 1]})),
  {page: 'Chans', mode: 2, ...audio(mono), argv: ['chans', '2', '/in.wav'], outs: ['in_c1.wav']},
  {page: 'Copy', mode: 1, ...staged({'notes.txt': text('test data\n')}), argv: ['copy', '1', 'notes.txt', 'notes_copy.txt'], outs: ['notes_copy.txt']},
  {page: 'Copy', mode: 1, ...staged({'long.txt': text('abcdefghijk '.repeat(30) + '\n')}), problem: 'Keep each text line under 199 UTF-8 bytes'},
  {page: 'Copy', mode: 1, ...staged({'a.wav': mono}), argv: ['copy', '1', 'a.wav', 'a_copy.wav'], outs: ['a_copy.wav']},
  {page: 'Copy', mode: 2, ...staged({'a.wav': mono, 'a_002.wav': short}), parameters: {count: 3, ignore: true},
    argv: ['copy', '2', 'a.wav', '3', '-i'], outs: ['a_001.wav', 'a_003.wav']},
  {page: 'Copy', mode: 2, ...staged({'a.wav': mono, 'a_001.wav': short}), parameters: {ignore: true},
    argv: ['copy', '2', 'a.wav', '1', '-i'], outs: [], logOnly: true},
  {page: 'Deglitch', ...audio(blip), parameters: {details: true}, argv: ['deglitch', '/in.wav', '/out.wav', '10', '30', '0.005', '2', '1', '-s'],
    outs: wavOut, inspect: bytes => assert(pcmData(bytes).every(x => x === 0), 'isolated glitch reduced to zero')},
  {page: 'Disk', ...staged({'a.wav': mono}), argv: ['disk', 'a.wav'], failure: 'Invalid process_type 14', fault: 'This CDP build cannot run the command', note: 'cannot measure native disk space', native: true},
  {page: 'Endclicks', ...audio(gaps), argv: ['endclicks', '/in.wav', '/out.wav', '0.02', '2', '-b', '-e'], outs: wavOut},
  ...[1, 2, 3, 4, 5, 6].map(mode => {
    const parameters = mode === 4 ? {shift: .1} : {gate: .02, minsize: .05};
    const argv = ['extract', String(mode), mode === 1 ? '/slice-x.wav' : '/in.wav',
      ...[['-g0.02', '-s15', '-e0', '-t0', '-h0', '-b0', '-i0', '-l0.05', '-w0'], ['/out.wav'],
        ['/out.wav', '-g0.02', '-s15'], ['/out.wav', '0.1'], ['/out.wav', '/values.txt'],
        ['/onsets.txt', '0.02', '0', '0', '0', '0', '0.05', '0']][mode - 1]];
    return {page: 'HousekeepExtract', mode, ...audio(gaps), parameters, argv,
      ...(mode === 1 ? {inputs: {'/slice-x.wav': gaps}, outs: numbered()} : mode === 5
        ? {problem: 'CDP no longer implements mode 5', failure: 'THIS PROCESS IS NO LONGER AVAILABLE', native: true, tables: {'/values.txt': '1 .2\n'},
          preset: {sampleValues: '1 .2\n'}}
        : {outs: mode === 6 ? ['onsets.txt'] : wavOut})};
  }),
  {page: 'HousekeepExtract', mode: 6, ...audio(endAboveGate), parameters: {gate: .02, minsize: .02},
    argv: ['extract', '6', '/in.wav', '/onsets.txt', '0.02', '0', '0', '0', '0', '0.02', '0'],
    outs: ['onsets.txt'], onsets: 2},
  ...[1, 2, 3, 4, 5].map(mode => ({page: 'HousekeepGate', mode, ...audio(gaps), inputs: {'/slice-x.wav': gaps},
    argv: ['gate', String(mode), '/slice-x.wav', '/out.wav', '-z4'], outs: numbered()})),
  {page: 'HousekeepGate', mode: 1, ...audio(leftGap), inputs: {'/slice-x.wav': leftGap},
    argv: ['gate', '1', '/slice-x.wav', '/out.wav', '-z4'], outs: ['slice-0.wav', 'slice-1.wav'],
    inspect: bytes => assert.equal(wavFrames(bytes), 1323, 'a gap in the left channel splits both channels')},
  ...[1, 2].map(mode => ({page: 'Gate', program: 'gate', mode, ...audio(gaps), argv: ['gate', String(mode), '/in.wav', '/out.wav', '-26'],
    outs: wavOut, inspect: bytes => assert.equal(wavFrames(bytes) === wavFrames(gaps), mode === 1)})),
  {page: 'Pairex', program: 'pairex', ...audio(quad), parameters: {left: 4, right: 2},
    argv: ['pairex', '/in.wav', '/out.wav', '42'], outs: wavOut,
    inspect: bytes => {
      const input = pcmData(quad), output = pcmData(bytes);
      assert.deepEqual(samplesAt(output, 2, 0, 100), samplesAt(input, 4, 3, 100));
      assert.deepEqual(samplesAt(output, 2, 1, 100), samplesAt(input, 4, 1, 100));
    }},
  {page: 'Pairex', program: 'pairex', ...audio(quad), parameters: {left: 1, right: 5}, problem: 'The right source channel must be between'},
  ...[false, true].map(all => ({page: 'Remove', ...staged({'source_001.wav': mono, 'source_012.wav': short}), parameters: {all},
    argv: ['remove', 'source.wav', ...(all ? ['-a'] : [])], failure: 'Invalid process_type 20', fault: 'This CDP build cannot run the command', note: 'No staged file is deleted by this build', native: true})),
  {page: 'Repair', program: 'repair', ...bank(mono, short, mono, short), argv: ['repair', '/in0.wav', '/in1.wav', '/in2.wav', '/in3.wav', '/out.wav', '2'],
    outs: ['out_0.wav', 'out_1.wav'], inspect: (bytes, i) => assert.equal(wavFrames(bytes), wavFrames(i ? short : mono))},
  ...[1, 2, 3].map(mode => ({page: 'Respec', mode, ...audio(mono),
    parameters: mode === 1 ? {rate: 38901} : mode === 3 ? {headerRate: 32000, channels: 2} : {},
    argv: ['respec', String(mode), '/in.wav', '/out.wav', ...[['38901'], [], ['-s32000', '-c2']][mode - 1]],
    outs: wavOut, inspect: bytes => {
      assert.equal(bytes.readUInt32LE(24), [38901, 44100, 32000][mode - 1]);
      assert.equal(bytes.readUInt16LE(34), mode === 2 ? 32 : 16);
      if (mode === 3) assert(pcmData(bytes).equals(pcmData(mono)), 'header reinterpretation retains the raw samples');
    }})),
  {page: 'Respec', mode: 2, ...audio(floating), argv: ['respec', '2', '/in.wav', '/out.wav'], outs: wavOut,
    inspect: bytes => assert.equal(bytes.readUInt16LE(34), 16)},
  {page: 'Respec', mode: 3, ...audio(floating), parameters: {headerRate: 32000},
    argv: ['respec', '3', '/in.wav', '/out.wav', '-s32000'], outs: wavOut,
    inspect: bytes => { assert.equal(bytes.readUInt16LE(34), 16); assert.equal(wavFrames(bytes), 4410); }},
  ...[1, 2, 3, 4, 5, 6].map(mode => ({page: 'Sort', mode, ...staged(supporting),
    parameters: {small: .5, large: 2, step: .5, omitDuration: mode === 5},
    tables: {'sort-list.txt': listed}, argv: ['sort', String(mode), 'sort-list.txt',
      ...[[], [], ['0.5', '2', '0.5'], ['0.5', '2', '2'], ['-l'], []][mode - 1]],
    outs: [['sort-list.mot', 'sort-list.stt'], ['sort-list.44', 'sort-list.48'], ['sort-list.len'], ['sort-list.len'], ['sort-list.len'], ['sort-report.txt']][mode - 1],
    ...(mode === 6 ? {logOnly: true, inspect: bytes => assert.match(bytes.toString(), /NOT soundfiles|different sampling rate/)} : {})})),
  {page: 'Tostereo', program: 'tostereo', ...audio(stereo), parameters: {start: .2, end: 1.2, channels: 4, left: 3},
    argv: ['tostereo', '/in.wav', '/out.wav', '0.2', '1.2', '-o4', '-l3'], outs: wavOut,
    inspect: bytes => assert.equal(bytes.readUInt16LE(22), 4)},
  {page: 'Tostereo', program: 'tostereo', ...audio(stereo), parameters: {start: 1.5, end: .5, mix: .6},
    argv: ['tostereo', '/in.wav', '/out.wav', '1.5', '0.5', '-m0.6'], outs: wavOut}
];

function wavChunk(bytes, tag) {
  for (let p = 12; p + 8 < bytes.length;) {
    const size = bytes.readUInt32LE(p + 4);
    if (bytes.toString('ascii', p, p + 4) === tag) return bytes.subarray(p + 8, p + 8 + size);
    p += 8 + size + size % 2;
  }
  throw Error('The result has no WAV ' + tag + ' chunk.');
}
const pcmData = bytes => wavChunk(bytes, 'data');
const wavFrames = bytes => pcmData(bytes).length / bytes.readUInt16LE(32);
const samplesAt = (bytes, channels, channel, count) => Array.from({length: count}, (_, i) => bytes.readInt16LE((i * channels + channel) * 2));
const contains = (textValue, needle) => assert(textValue.includes(needle), JSON.stringify(textValue) + ' should contain ' + JSON.stringify(needle));

async function reference(cdp, cfg) {
  const logs = [];
  const module = await cdp._instantiate(cfg.program || 'housekeep', {
    noInitialRun: true, print: line => logs.push(line), printErr: line => logs.push(line)
  });
  for (const [name, data] of Object.entries({...cfg.inputs, ...cfg.tables})) module.FS.writeFile(name, data);
  const exit = module.callMain(cfg.argv.slice()) ?? 0;
  process.exitCode = 0;
  module.FS.quit();
  return {exit, log: logs.join('\n').trim(), files: module.FS.readdir('/').filter(name => module.FS.isFile(module.FS.stat('/' + name).mode)
    && !(name in cfg.inputs) && !(('/' + name) in cfg.inputs)
    && !(name in (cfg.tables || {})) && !(('/' + name) in (cfg.tables || {}))).sort(),
    output: name => Buffer.from(module.FS.readFile('/' + name))};
}

function nativeFailure(cfg) {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-housekeep-test-'));
  try {
    const args = cfg.argv.map(a => a.startsWith('/') ? a.slice(1) : a);
    for (const [name, bytes] of Object.entries({...cfg.inputs, ...cfg.tables})) fs.writeFileSync(path.join(sandbox, path.basename(name)), bytes);
    const res = spawnSync(cfg.program || 'housekeep', args, {cwd: sandbox, encoding: 'utf8', timeout: 5000});
    if (res.error?.code === 'ENOENT') return ' (desktop CDP unavailable)';
    assert.ifError(res.error);
    assert.notEqual(res.status, 0);
    contains(res.stdout + res.stderr, cfg.failure);
    return ' (desktop fault confirmed)';
  } finally { fs.rmSync(sandbox, {recursive: true, force: true}); }
}

function sourcePayload(entries) {
  return entries.map(({name, bytes}) => ({name, mimeType: /\.wav$/i.test(name) ? 'audio/wav' : 'application/octet-stream', buffer: bytes}));
}

async function pageCase(browser, cdp, cfg) {
  const ctx = await browser.newContext({acceptDownloads: true});
  try {
    await ctx.route('http://localhost:8765/**', route => {
      const filename = path.join(library, new URL(route.request().url()).pathname);
      return route.fulfill({path: filename});
    });
    const pg = await ctx.newPage(), errors = [];
    pg.on('pageerror', e => errors.push(e.message));
    await pg.goto('http://localhost:8765/' + cfg.page + '.html');
    await pg.waitForFunction(() => !!window.CDP?.page, null, {timeout: 5000});
    assert.equal(await pg.locator('meta[name=cdp-family]').getAttribute('content'), 'HOUSEKEEP');
    assert(await pg.locator('#dataPanel').evaluate(panel => !!(panel.compareDocumentPosition(document.querySelector('#render')) & Node.DOCUMENT_POSITION_FOLLOWING)));
    if (cfg.source) {
      await pg.setInputFiles('#file', sourcePayload(cfg.source));
      await pg.waitForFunction(() => !!CDP.page.preset().reference?.seconds);
      if (cfg.source.length > 1) assert.equal(await pg.getByRole('list', {name: 'Ordered input files'}).locator('li').count(), cfg.source.length);
    }
    if (cfg.assets) {
      await pg.setInputFiles('#housekeepInput', sourcePayload(cfg.assets));
      await pg.waitForFunction(count => CDP.page.module('housekeepAssets').entries().length === count, cfg.assets.length);
      assert.equal(await pg.locator('#housekeepInputList li').count(), cfg.assets.length);
    }
    await pg.evaluate(({mode, parameters, preset}) => {
      const p = CDP.page.preset();
      p.mode = mode ?? p.mode;
      Object.assign(p.parameters, parameters);
      Object.assign(p, preset);
      CDP.page.restore(p);
    }, {mode: cfg.mode, parameters: cfg.parameters, preset: cfg.preset});
    if (cfg.argv) assert.deepEqual(await pg.evaluate(() => CDP.page.command()), {argv: cfg.argv, tables: cfg.tables || {}});
    if (cfg.note) contains(await pg.locator('#engineNotes').textContent(), cfg.note);
    if (cfg.problem) {
      contains(await pg.locator('#validation').textContent(), cfg.problem);
      assert(await pg.locator('#render').isDisabled());
    }
    if (!cfg.problem) {
      assert.equal(await pg.locator('#validation').textContent(), '');
      await pg.locator('#render').click({timeout: 3000});
      await pg.waitForFunction(() => /^Render(?:ed| failed)/.test(document.querySelector('#status').textContent), null, {timeout: 12000});
    }
    if (!cfg.argv) { assert.deepEqual(errors, []); return ''; }

    const direct = await reference(cdp, cfg);
    if (cfg.failure) {
      if (!cfg.problem) { contains(await pg.locator('#status').textContent(), cfg.failure); contains(await pg.locator('#status').textContent(), cfg.fault); }
      assert.notEqual(direct.exit, 0);
      contains(direct.log, cfg.failure);
      assert.deepEqual(direct.files, []);
      assert.deepEqual(errors, []);
      return cfg.native ? nativeFailure(cfg) : '';
    }
    assert.equal(direct.exit, 0, direct.log);
    assert.match(await pg.locator('#status').textContent(), /^Rendered/);
    const result = await pg.evaluate(() => {
      const files = CDP.page.module('numberedWavs')?.files() || CDP.page.module('textResult')?.files?.();
      if (files?.length || !CDP.page.result) return (files || []).map(file => [file.name, Array.from(file.bytes)]);
      return [[null, Array.from(CDP.page.result.bytes)]];
    });
    const onsets = cfg.page === 'HousekeepExtract' && cfg.mode === 6;
    if (onsets) {
      assert.deepEqual(errors, []);
      assert.deepEqual(direct.files, ['onsets.txt']);
      assert.equal(await pg.locator('#textOut').textContent(), direct.output('onsets.txt').toString());
      assert.equal((await pg.locator('#textOut').textContent()).trim().split('\n').length, cfg.onsets || 5);
      return '';
    }
    const outputs = cfg.outs || [];
    assert.deepEqual(result.map(([name], i) => name ?? outputs[i]).sort(), outputs.slice().sort());
    assert.deepEqual(direct.files, cfg.logOnly ? [] : outputs.slice().sort());
    if (outputs.length > 1) assert.equal(await pg.getByRole('list', {name: 'Output files'}).locator('li').count(), outputs.length);
    for (const [i, [name, values]] of result.entries()) {
      const expected = name ?? outputs[i], bytes = Buffer.from(values);
      if (!cfg.logOnly) {
        const referenceBytes = direct.output(expected);
        if (/\.wav$/i.test(expected)) {
          // CDP's PEAK chunk has a wall-clock timestamp. Compare format and every sample.
          assert(wavChunk(bytes, 'fmt ').equals(wavChunk(referenceBytes, 'fmt ')), expected + ' format');
          assert(pcmData(bytes).equals(pcmData(referenceBytes)), expected + ' samples');
        } else assert(bytes.equals(referenceBytes), expected + ' should equal the direct render');
      }
      cfg.inspect?.(bytes, i);
    }
    assert.deepEqual(errors, []);
    return '';
  } finally { await ctx.close(); }
}

async function main() {
  const {CDP} = await import(path.resolve(library, '..', 'node_modules', 'cdp-wasm', 'src', 'index.js'));
  const cdp = new CDP(), browser = await launch();
  const filter = process.argv[2] && new RegExp(process.argv[2], 'i');
  const selected = cases.filter(c => !filter || filter.test(c.page));
  assert(selected.length > 0, 'Select a HOUSEKEEP page.');
  let failures = 0;
  try {
    for (const cfg of selected) {
      const title = cfg.page + (cfg.mode ? ' ' + cfg.mode : '') + (cfg.problem && !cfg.failure ? ' validation' : '');
      try { console.log('PASS ' + title + await pageCase(browser, cdp, cfg)); }
      catch (error) { failures++; console.error('FAIL ' + title + ' ' + error.stack); }
    }
  } finally { await browser.close(); }
  console.log((selected.length - failures) + '/' + selected.length + ' HOUSEKEEP scenarios passed.');
  if (failures) process.exitCode = 1;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
