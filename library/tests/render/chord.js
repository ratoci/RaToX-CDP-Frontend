const assert = require('node:assert/strict');
const {midiHz, checkPitchWindows} = require('../pitch-windows');
const first = [60, 64, 67].map(midiHz), last = [40, 45, 50].map(midiHz);

async function checkChordEditing(page) {
  const audio = () => page.evaluate(() => {
    const {rate, samples} = CDP.page.result;
    return {rate, samples: Array.from(samples)};
  });
  const before = await audio();
  const raw = page.locator('#dataText-midi'), notes = page.getByRole('textbox', {name: 'Note names'});
  await raw.fill('; original pitches\n72 76\n');
  assert.equal(await notes.inputValue(), 'C5 E5', 'numeric edits update note names');
  await notes.fill('A3 D4 Bb4+50c');
  await notes.press('Enter');
  assert.equal(await raw.inputValue(), '; original pitches\n57 62 70.5\n');

  const high = +(await page.locator('#chordInputHigh').inputValue()), low = +(await page.locator('#chordInputLow').inputValue());
  const canvas = page.locator('#chordInputPlot'), {height} = await canvas.boundingBox();
  const clickD5 = () => canvas.click({position: {x: 37, y: height * (high - 74) / (high - low)}});
  await clickD5();
  assert.equal(await raw.inputValue(), '; original pitches\n57 62 70.5 74\n');
  await page.getByRole('button', {name: 'Remove selected note'}).click();
  assert.equal((await raw.inputValue()).trim(), '; original pitches\n57 62 70.5');
  await clickD5();

  const expected = [57, 62, 70.5, 74].map(midiHz);
  await page.click('#render');
  await page.waitForFunction(() => /^Rendered/.test(document.getElementById('status').textContent));
  const after = await audio(), offset = before.samples.length / before.rate;
  assert.equal(after.rate, before.rate);
  checkPitchWindows([...before.samples, ...after.samples], after.rate,
    [[.05, .24, first], [offset + .05, offset + .24, expected]]);
}

module.exports = {
  program: 'synth', generator: true,
  afterRender: async (page, scenario) => {
    if (scenario.mode === 3) {
      assert.equal(await page.evaluate(() => CDP.page.result.d), 3);
    }
    if (scenario.editChord) await checkChordEditing(page);
  },
  list: [
    {name: 'MIDI chord', parameters: {dur: .15}, argv: ['chord', '1', '/out.wav', '/midi.txt', '44100', '1', '0.15', '-a0.65', '-t4096']},
    {name: 'frequency chord, stereo', mode: 2, parameters: {sr: 48000, chans: 2, dur: .15},
      tables: {'/hertz.txt': '220 275 330\n'}},
    {name: 'floating-point MIDI chord', parameters: {dur: .15, float: true},
      argv: ['chord', '1', '-f/out.wav', '/midi.txt', '44100', '1', '0.15', '-a0.65', '-t4096']},
    {name: 'note names and roll clicks update the numeric table and the rendered pitches', parameters: {dur: .3}, editChord: true},
    {name: 'mode 3 plays both MIDI chords in their respective halves', mode: 3, parameters: {dur: 3},
      preset: {chords: '60 64 67\n-100\n40 45 50\n'},
      tables: {'/chords.txt': '60 64 67\n-100\n40 45 50\n'},
      pitchWindows: [[.2, .6, first], [1.29, 1.49, first], [1.51, 1.71, last], [2.4, 2.8, last]]},
    {name: 'CHORD-002 blocks a three-chord file before rendering', mode: 3,
      preset: {chords: '60 64 67\n-100\n52 57 65\n-120\n40 45 50\n'},
      problem: 'CDP fault CHORD-002: mode 3 accepts at most two chords here. With a longer sequence, CDP plays only the first and last chord.'}
  ]
};
