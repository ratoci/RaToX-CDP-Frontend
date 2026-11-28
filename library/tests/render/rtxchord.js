const assert = require('node:assert/strict');
const {midiHz} = require('../pitch-windows');
const chords = [[60, 64, 67], [52, 56, 59], [40, 45, 50], [62, 66, 69]];
const sequence = lists => lists.map(notes => notes.join(' ')).join('\n-100\n') + '\n';

function progression({rate, channels, float, counts}) {
  const notes = chords.slice(0, counts.length);
  const duration = counts.reduce((a, b) => a + b, 0) / rate, windows = [];
  let start = 0;
  for (const [i, length] of counts.entries()) {
    windows.push([(start + length * .2) / rate, (start + length * .8) / rate, notes[i].map(midiHz)]);
    start += length;
  }
  const runs = notes.map((pitches, i) => {
    const file = '/chord-' + (i + 1) + '.txt';
    return {argv: ['chord', '1', float ? '-f/out.wav' : '/out.wav', file, String(rate), String(channels),
      String(counts[i] / rate), '-a0.65', '-t4096'], tables: {[file]: pitches.join('\n') + '\n'}};
  });
  return {name: notes.length + ' chords sound in order in ' + (float ? 'float' : 'PCM16') + ', preserving every frame',
    mode: 3, parameters: {dur: duration, sr: rate, chans: channels, float}, preset: {chords: sequence(notes)},
    referenceRuns: runs, pitchWindows: windows};
}

module.exports = {
  program: 'synth', generator: true,
  async afterRender(page, scenario) {
    if (!scenario.referenceRuns) return;
    const {rate, channels, bits, d} = await page.evaluate(() => {
      const {rate, channels, bits, d} = CDP.page.result;
      return {rate, channels, bits, d};
    });
    const {sr, chans, float, dur} = scenario.parameters;
    assert.deepEqual({rate, channels, bits, d}, {rate: sr, channels: chans, bits: float ? 32 : 16, d: dur});
    assert.equal((await page.locator('#command').textContent()).trim(),
      scenario.referenceRuns.map(({argv}) => 'synth ' + argv.join(' ')).join('\n'));
    if (!float) {
      const picker = page.getByRole('combobox', {name: 'Chord to edit'});
      const notes = page.getByRole('textbox', {name: 'Note names'});
      await picker.selectOption('1');
      assert.equal(await notes.inputValue(), 'E3 G#3 B3');
      await page.getByRole('button', {name: 'Add chord', exact: true}).click();
      assert.equal(await picker.inputValue(), '3');
      await notes.fill('F3 A3 C4');
      await page.getByRole('button', {name: 'Set notes'}).click();
      const groups = () => page.evaluate(() => CDP.page.module('chordInput').groups());
      assert.deepEqual((await groups()).at(-1), ['53', '57', '60']);
      await page.getByRole('button', {name: 'Remove chord', exact: true}).click();
      assert.deepEqual(await groups(), chords.slice(0, 3).map(pitches => pitches.map(String)));
    }
  },
  list: [
    progression({rate: 44100, channels: 1, float: false, counts: [44100, 44100, 44100]}),
    progression({rate: 16000, channels: 4, float: true, counts: [16000, 16001, 16000, 16000]}),
    {name: 'CDP MIDI single-chord mode exports the faithful command', mode: 1, parameters: {dur: .2},
      argv: ['chord', '1', '/out.wav', '/midi.txt', '44100', '1', '0.2', '-a0.65', '-t4096']},
    {name: 'native minimum duration is respected for every chord', mode: 3, parameters: {dur: .07},
      preset: {chords: sequence(chords)}, problem: 'Allow at least 0.04 seconds per chord for CDP CHORD mode 1.'}
  ]
};
