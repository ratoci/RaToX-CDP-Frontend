const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const {createHash} = require('node:crypto');

const clockwise = '0 1 1\n1 4 1\n';
const wrap = '; wrap at the front\n0.000 0.500 1\n1.000 2 1\n';
const stationary = '0 2 1\n1 2 1\n';
const argv = (...extra) => ['mchanpan', '1', '/in.wav', '/out.wav', '/panfile.txt', '8', ...extra];
const panfile = text => ({spatialTimepointEditor: text});
const table = text => ({'/panfile.txt': text});

async function readDownload(page, button) {
  const [file] = await Promise.all([page.waitForEvent('download'), button.click()]);
  return fs.readFile(await file.path());
}

async function checkEditors(page) {
  const mode = await page.locator('#mode option').evaluateAll(options => options.map(o => [o.label, o.disabled]));
  assert.equal(mode.length, 10);
  assert.deepEqual(mode[0], ['1 · Timed path', false]);
  assert.ok(mode.slice(1).every(([label, disabled], i) => i === 6 ? disabled && label.includes('Reference only') : !disabled));
  assert.equal(await page.locator('.spatial-timepoints details').getAttribute('open'), '');
  assert.equal(await page.getByLabel('Speaker snap').isChecked(), false);
  await page.getByLabel('Import panfile.txt').setInputFiles({name: 'panfile.txt', mimeType: 'text/plain', buffer: Buffer.from(wrap)});
  const undo = page.getByRole('button', {name: 'Undo', exact: true});
  await page.waitForFunction(t => CDP.page.command().tables['/panfile.txt'] === t, wrap);

  assert.equal(await page.getByLabel('Speaker layout display').inputValue(), 'Spiral');
  await page.getByLabel('Speaker layout display').selectOption('Flat');
  const ring = page.locator('#speakerLayoutView-ring');
  await ring.scrollIntoViewIfNeeded();
  const {x, y, width, height} = await ring.boundingBox();
  const cx = x + width / 2, cy = y + height / 2, r = Math.min(width, height) / 2 - 39;
  const point = position => {
    const angle = (position - 1) * Math.PI / 4;
    return [cx + r * Math.sin(angle), cy - r * Math.cos(angle)];
  };
  await page.mouse.move(...point(0.5));
  await page.mouse.down();
  await page.mouse.move(...point(1.7), {steps: 6});
  await page.mouse.up();
  const changed = await page.evaluate(() => CDP.page.command().tables['/panfile.txt']);
  const rows = await page.evaluate(() => [...document.querySelectorAll('.spatial-table tbody tr')].map(row =>
    [...row.querySelectorAll('input, select')].map(input => Number(input.value))));
  assert.notEqual(changed, wrap);
  assert.equal(rows[0][0], 0);
  assert.ok(Math.abs(rows[0][1] - 1.7) < 0.03);
  assert.deepEqual(rows[1], [1, 2, 1]);
  const exportButton = page.getByRole('button', {name: 'Export panfile.txt'});
  assert.equal((await readDownload(page, exportButton)).toString().trim().split('\n').map(s => s.split(' ').map(Number)).flat().join(),
    rows.flat().join());
  await undo.click();
  assert.equal((await readDownload(page, exportButton)).toString(), wrap);
  assert.equal(await page.evaluate(() => CDP.page.command().tables['/panfile.txt']), wrap);
  await undo.click();
  assert.equal(await page.evaluate(() => CDP.page.command().tables['/panfile.txt']), clockwise);

  const position = page.getByLabel('Position, timepoint 2');
  await position.fill('7');
  await position.press('Tab');
  const channels = page.locator('#f-outchans');
  await channels.fill('5');
  assert.equal(await position.inputValue(), '7');
  assert.match(await page.locator('#validation').textContent(), /Position must be 0 to 5/);
  assert.ok(await page.locator('#render').isDisabled());
  await channels.fill('8');
  assert.equal(await page.locator('#validation').textContent(), '');
}

async function traceRing(page, positions, drawSeconds) {
  const ring = page.locator('#speakerLayoutView-ring');
  await page.getByLabel('Speaker snap').check();
  await page.getByLabel('Draw duration (s)').fill(String(drawSeconds));
  const draw = page.getByRole('button', {name: 'Draw path', exact: true});
  await draw.click();
  await ring.scrollIntoViewIfNeeded();
  const {x, y, width, height} = await ring.boundingBox();
  const cx = x + width / 2, cy = y + height / 2, radius = Math.min(width, height) / 2 - 39;
  const xy = position => {
    const rad = (position - 1) * Math.PI / 4;
    return [cx + radius * Math.sin(rad), cy - radius * Math.cos(rad)];
  };
  await page.mouse.move(...xy(positions[0]));
  await page.mouse.down();
  for (const position of positions.slice(1)) await page.mouse.move(...xy(position));
  await page.mouse.up();
  await draw.click();
}

const loadPath = (page, text) => page.evaluate(file => {
  const preset = CDP.page.preset();
  CDP.page.restore({...preset, spatialTimepointEditor: file});
}, text);
const commandText = page => page.evaluate(() => CDP.page.command().tables['/panfile.txt']);

async function checkDraw(page, {steps, sign, duration}) {
  await loadPath(page, '0 1 1\n');
  const positions = Array.from({length: steps * 4 + 1}, (_, i) => 1 + sign * i / 4);
  await traceRing(page, positions, duration);
  const text = await commandText(page);
  const rows = text.trim().split('\n').map(s => s.split(' ').map(Number));
  const speakers = Array.from({length: steps + 1}, (_, i) => ((sign * i % 8) + 8) % 8 + 1);
  assert.deepEqual(rows.map(row => row[1]), speakers);
  assert.ok(rows.every((row, i) => row[2] === sign && (i === 0 || row[0] > rows[i - 1][0])));
  assert.equal(rows[0][0], 0);
  assert.equal(rows.at(-1)[0], duration);
  await page.locator('#render').click();
  await page.waitForFunction(() => document.getElementById('status').textContent.startsWith('Rendered'));
  const dominant = await page.evaluate(times => {
    const wave = CDP.util.parseWave(CDP.page.result.bytes, true, true);
    if (wave.channels !== 8) throw Error('Expected eight channels after drawing');
    return times.map(t => {
      const first = Math.round(t * wave.rate);
      const power = wave.pcm.map(samples => samples.subarray(first, first + 128).reduce((sum, sample) => sum + sample ** 2, 0));
      return power.indexOf(Math.max(...power)) + 1;
    });
  }, rows.map(([time]) => time + 0.008));
  assert.deepEqual(dominant, speakers);
  await page.getByRole('button', {name: 'Undo', exact: true}).click();
  assert.equal(await commandText(page), '0 1 1\n');
}

async function checkViews(page) {
  const file = '; preserve formatting\n0.000 1 1\n1.000 4 1\n';
  await loadPath(page, file);
  const undo = page.getByRole('button', {name: 'Undo', exact: true});
  const display = page.getByLabel('Speaker layout display');
  const exportButton = page.getByRole('button', {name: 'Export panfile.txt'});
  for (const mode of ['Spiral', 'Rings']) {
    await display.selectOption(mode);
    assert.deepEqual(await readDownload(page, exportButton), Buffer.from(file));
    await page.evaluate(() => CDP.page.restore(CDP.page.preset()));
    assert.equal(await display.inputValue(), mode);
  }
  await display.selectOption('Flat');
  const ring = page.locator('#speakerLayoutView-ring');
  await ring.scrollIntoViewIfNeeded();
  const box = await ring.boundingBox(), radius = Math.min(box.width, box.height) / 2 - 39;
  await page.getByRole('button', {name: 'Select timepoint 2'}).click();
  await ring.scrollIntoViewIfNeeded();
  const current = await ring.boundingBox();
  await page.mouse.click(current.x + current.width / 2 + radius * Math.sin(Math.PI * 3 / 8),
    current.y + current.height / 2 - radius * Math.cos(Math.PI * 3 / 8));
  assert.equal(await page.getByRole('button', {name: 'Select timepoint 1'}).getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', {name: 'Reverse direction'}).click();
  assert.equal(await page.getByLabel('Path type, timepoint 1').inputValue(), '-1');
  assert.equal(await page.getByLabel('Position, timepoint 2').inputValue(), '4');
  await undo.click();

  const curve = page.locator('#speakerLayoutView-curve');
  const moveCurve = async dy => {
    await curve.scrollIntoViewIfNeeded();
    const {x, y, width, height} = await curve.boundingBox();
    // With endpoints 1 and 4, the shared curve range is −7 to 12, and the 2 s source sets its x range.
    const px = x + 42 + (width - 57) / 2, py = y + 12 + (height - 37) * 8 / 19;
    await page.mouse.move(px, py);
    await page.mouse.down();
    await page.mouse.move(px, py + dy * (height - 37) / 19, {steps: 8});
    await page.mouse.up();
  };
  await moveCurve(4);
  assert.equal(await page.getByLabel('Path type, timepoint 1').inputValue(), '-1');
  assert.equal(Number(await page.getByLabel('Time, timepoint 2').inputValue()), 1);
  assert.notEqual(await commandText(page), file);
  await undo.click();
  assert.deepEqual(await readDownload(page, exportButton), Buffer.from(file));
  await moveCurve(-6);
  assert.match(await page.locator('#validation').textContent(), /Add a timepoint: one segment covers less than one turn/);
  assert.ok(await exportButton.isDisabled());
  assert.ok(await page.locator('#render').isDisabled());
  assert.equal(await commandText(page), file);
  await undo.click();
  assert.deepEqual(await readDownload(page, exportButton), Buffer.from(file));

  await loadPath(page, '0 1 1\n0.5 2 1\n1.5 5 1\n');
  await page.getByRole('button', {name: 'Select timepoint 2'}).click();
  await traceRing(page, [2, 2.5, 3, 3.5, 4, 3.5, 3, 2.5, 2], 1);
  const drawn = (await commandText(page)).trim().split('\n').map(row => row.split(' ').map(Number));
  assert.deepEqual(drawn.map(row => row[1]), [1, 2, 3, 4, 3, 2, 5]);
  assert.deepEqual(drawn.map(row => row[2]), [1, 1, 1, -1, -1, -1, 1]);
  assert.equal(drawn[1][0], 0.5);
  assert.equal(drawn.at(-2)[0], 1.5);
  assert.equal(drawn.at(-1)[0], 2.5);
  await undo.click();
  assert.equal(await commandText(page), '0 1 1\n0.5 2 1\n1.5 5 1\n');
  const cursor = page.getByLabel('Output cursor (s)');
  await cursor.fill('1');
  await cursor.press('Tab');
  await page.getByLabel('Path type for new timepoints').selectOption('-1');
  await page.getByRole('button', {name: 'Insert at cursor'}).click();
  assert.equal(await page.getByLabel('Path type, timepoint 3').inputValue(), '-1');

  // Dragging a timepoint anticlockwise on the ring sets the path type of the segment before it to anticlockwise.
  await loadPath(page, '0 1 1\n1 3 1\n');
  await page.getByLabel('Speaker snap').check();
  await page.getByRole('button', {name: 'Select timepoint 2'}).click();
  await ring.scrollIntoViewIfNeeded();
  const r = await ring.boundingBox(), rr = Math.min(r.width, r.height) / 2 - 39;
  const at = position => [r.x + r.width / 2 + rr * Math.sin((position - 1) * Math.PI / 4), r.y + r.height / 2 - rr * Math.cos((position - 1) * Math.PI / 4)];
  const dragRing = async positions => {
    await page.mouse.move(...at(positions[0]));
    await page.mouse.down();
    for (const position of positions.slice(1)) await page.mouse.move(...at(position), {steps: 4});
    await page.mouse.up();
  };
  const rows = async () => (await commandText(page)).trim().split('\n').map(row => row.split(/\s+/).map(Number));
  await dragRing([3, 2.5, 2, 1.5, 1, 0.5, 0]);
  assert.deepEqual(await rows(), [[0, 1, -1], [1, 8, 1]]);
  await undo.click();
  assert.equal(await commandText(page), '0 1 1\n1 3 1\n');
  await dragRing([3, 4, 5, 6]);
  assert.deepEqual(await rows(), [[0, 1, 1], [1, 6, 1]]);
  await undo.click();
}

async function checkMonitor(page) {
  assert.equal(await page.locator('.spatial-monitor meter').count(), 8);
  assert.equal(await page.locator('#outAudio').getAttribute('controlslist'), 'nodownload');
  const download = page.getByRole('button', {name: 'Download WAV'}), native = await readDownload(page, download);
  const checksum = await page.evaluate(async () => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', CDP.page.result.bytes))));
  assert.equal(createHash('sha256').update(native).digest('hex'), Buffer.from(checksum).toString('hex'));
  await page.waitForFunction(() => document.getElementById('outAudio').readyState >= 1);
  await page.evaluate(() => { document.getElementById('outAudio').currentTime = 0.45; });
  const listen = page.getByLabel('Listen', {exact: true});
  await listen.selectOption('3');
  await page.getByLabel('Monitor level').fill('0.37');
  await page.waitForFunction(() => {
    const audio = document.getElementById('outAudio');
    return audio.readyState >= 1 && Math.abs(audio.currentTime - 0.45) < 0.005 && audio.volume === 0.37;
  });
  const preview = await page.evaluate(async () => {
    const audio = document.getElementById('outAudio');
    const w = CDP.util.parseWave(new Uint8Array(await (await fetch(audio.src)).arrayBuffer()), false, true);
    return {channels: w.channels, monoSolo: w.pcm[0].some(x => x !== 0) && w.pcm[0].every((x, i) => x === w.pcm[1][i])};
  });
  assert.deepEqual(preview, {channels: 2, monoSolo: true});
  assert.deepEqual(await readDownload(page, download), native);
  await listen.selectOption('-1');
  assert.deepEqual(await readDownload(page, download), native);
  await page.reload();
  assert.equal(await page.locator('#outAudio').evaluate(audio => audio.volume), 0.37);
}

module.exports = {
  program: 'mchanpan', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'mode 2 event switching', mode: 2, wav: 'gaps.wav', preset: {sequence: '1 3 2 4'}, channels: 8},
    {name: 'mode 3 stepwise spread with rolloff curve', mode: 3, wav: 'gaps.wav', automation: {rolloff: {curve: true, points: [[0, 0], [1, .5]]}}, channels: 8},
    {name: 'mode 4 continuous spread from stereo', mode: 4, wav: 'stereo.wav', channels: 8},
    {name: 'mode 5 antiphonal events', mode: 5, wav: 'gaps.wav', channels: 8},
    {name: 'mode 6 antiphonal source', mode: 6, channels: 8},
    {name: 'mode 6 ordered second source', mode: 6, channels: 8, auxWav: {selector: '#lsAdd', file: 'mono-b.wav', path: '/in2.wav'}},
    {name: 'mode 6 mismatched source channels', mode: 6, auxWav: {selector: '#lsAdd', file: 'stereo.wav', path: '/in2.wav'}, problem: /equal channel counts/},
    {name: 'mode 2 stereo rejected', mode: 2, wav: 'stereo.wav', problem: /requires a mono source/},
    {name: 'mode 7 mono rejected', mode: 7, problem: /requires a multichannel source/},
    {name: 'mode 7 channel remapping', mode: 7, wav: 'stereo.wav', channels: 2},
    {name: 'mode 9 rotation', mode: 9, channels: 8},
    {name: 'mode 10 random event switching', mode: 10, wav: 'gaps.wav', channels: 8, random: true},
    {name: 'sequence channel too large', mode: 2, preset: {sequence: '1 9'}, problem: /Sequence must contain/},
    {name: 'step prohibits centre curve', mode: 3, parameters: {step: true}, automation: {centre: {curve: true, points: [[0, 1], [1, 2]]}}, problem: /cannot be used with -s/},
    {name: 'spread centre too large', mode: 4, parameters: {outchans: 3, centreFixed: 4}, problem: /Spread centre exceeds/},
    {name: 'antiphon missing separator', mode: 5, preset: {antiphon: 'abcd'}, problem: /two groups/},
    {name: 'antiphon repeats channel', mode: 5, preset: {antiphon: 'aa-bc'}, problem: /Repeated channel/},
    {name: 'antiphon channel too large', mode: 5, preset: {antiphon: 'a-p'}, problem: /exceeds output channel/},
    {name: 'antiphon group does not fit stereo', mode: 5, wav: 'stereo.wav', preset: {antiphon: 'a-bc'}, problem: /integral multiple/},
    {name: 'antiphonal duration too short', mode: 6, automation: {eventdur: {value: .02}}, problem: /steps too small/},
    {name: 'mapping missing value', mode: 7, wav: 'stereo.wav', preset: {crosspan: '0 1'}, problem: /one channel per input/},
    {name: 'mapping times reverse', mode: 7, wav: 'stereo.wav', preset: {crosspan: '1 1 2\n0 2 1'}, problem: /strictly increasing/},
    {name: 'mapping repeats channel', mode: 7, wav: 'stereo.wav', preset: {crosspan: '0 1 1'}, problem: /permutation/},
    {name: 'rotation start too large', mode: 9, parameters: {outchans: 3, startchan: 4}, problem: /Start channel exceeds/},
    {name: 'clockwise path moves through speakers 1, 2, 3 and 4', preset: panfile(clockwise), argv: argv(), tables: table(clockwise),
      dominant: [[.025, 1], [.25, 2], [.65, 3], [.95, 4], [1.1, 4]], active: [1, 2, 3, 4], editors: true},
    {name: 'Direct reaches only the two endpoints', preset: panfile('0 1 0\n1 4 0\n'),
      dominant: [[.025, 1], [.95, 4], [1.1, 4]], active: [1, 4], monitor: true},
    {name: 'anticlockwise passes through 8, 7, 6 and 5', preset: panfile('0 1 -1\n1 4 -1\n'),
      dominant: [[.025, 1], [.18, 8], [.35, 7], [.55, 6], [.75, 5], [.95, 4]], active: [1, 8, 7, 6, 5, 4]},
    {name: 'pasted fractional wrap begins between speakers 8 and 1', paste: {path: '/panfile.txt', text: wrap, edit: true},
      argv: argv(), tables: table(wrap), dominant: [[.025, 1], [.9, 2]], active: [8, 1, 2], wrap: true},
    {name: 'omitted focus keeps the sound in one speaker', preset: panfile(stationary), argv: argv(), gains: [0, 1, 0]},
    {name: 'explicit focus 1 equals the default', preset: panfile(stationary), parameters: {focus: 1}, argv: argv('-f1'), gains: [0, 1, 0]},
    {name: 'focus 0.9 sends 0.95 to speaker 2 and 0.05 to each neighbor', preset: panfile(stationary),
      parameters: {focus: .9}, argv: argv('-f0.9'), gains: [.05, .95, .05]},
    {name: 'drawing anticlockwise crosses speaker 1 toward 8, 7 and 6', draw: {steps: 3, sign: -1, duration: 1.2}},
    {name: 'drawing two clockwise turns passes speaker 1 three times', draw: {steps: 16, sign: 1, duration: 1.8}, views: true},
    {name: 'a decreasing time is flagged', preset: panfile('0.5 1 1\n0.2 4 1\n'), problem: /greater than the preceding time/},
    {name: 'a duplicate time is flagged', preset: panfile('0 1 1\n0 4 1\n'), problem: /greater than the preceding time/},
    {name: 'negative time is rejected', preset: panfile('-0.5 1 1\n1 4 1\n'), problem: /non-negative/},
    {name: 'a fractional Direct endpoint is flagged', preset: panfile('0 1 0\n1 4.5 1\n'), problem: /whole speaker numbers/}
  ],
  async afterRender(page, scenario) {
    if (scenario.mode > 1) {
      assert.equal(await page.evaluate(() => CDP.page.result.channels), scenario.channels);
      assert.equal(await page.locator('.spatial-timepoints').isVisible(), false);
      return;
    }
    const source = (await fs.readFile(require('node:path').join(__dirname, '../wav/mono-a.wav'))).toString('base64');
    const result = await page.evaluate(({source, dominant = [], wrap}) => {
      const w = CDP.util.parseWave(CDP.page.result.bytes, true, true);
      const input = CDP.util.parseWave(Uint8Array.from(atob(source), c => c.charCodeAt(0))).samples;
      const rms = (channel, t) => {
        const first = Math.round(t * w.rate);
        let power = 0;
        for (let i = first; i < first + 128; i++) power += channel[i] ** 2;
        return Math.sqrt(power / 128);
      };
      const veryStart = w.pcm.map(channel => rms(channel, 0));
      const order = dominant.map(([t]) => {
        const levels = w.pcm.map(channel => rms(channel, t));
        return levels.indexOf(Math.max(...levels)) + 1;
      });
      const path = w.pcm.map(channel => {
        let peak = 0;
        for (let f = 0; f < Math.round(1.2 * w.rate); f++) peak = Math.max(peak, Math.abs(channel[f]));
        return peak;
      });
      const active = path.flatMap((peak, i) => peak > Math.max(...path) * 0.02 ? [i + 1] : []);
      const gains = w.pcm.slice(0, 3).map(channel => rms(channel, .3) / rms(input, .3));
      return {order, active, gains, channels: w.channels, wrapRatio: wrap ? veryStart[7] / veryStart[0] : null};
    }, {source, dominant: scenario.dominant, wrap: scenario.wrap});
    assert.equal(result.channels, 8);
    if (scenario.dominant) assert.deepEqual(result.order, scenario.dominant.map(([, speaker]) => speaker));
    if (scenario.active) assert.deepEqual(result.active, [...scenario.active].sort((a, b) => a - b));
    if (scenario.wrap) assert.ok(Math.abs(result.wrapRatio - 1) < 0.01);
    if (scenario.gains) assert.ok(result.gains.every((v, i) => Math.abs(v - scenario.gains[i]) < 0.001), result.gains.join(', '));
    if (scenario.draw) await checkDraw(page, scenario.draw);
    if (scenario.views) await checkViews(page);
    if (scenario.editors) await checkEditors(page);
    if (scenario.monitor) await checkMonitor(page);
  }
};
