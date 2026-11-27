const assert = require('node:assert/strict');
const {midiHz, pitchWindows} = require('../pitch-windows');
const points = [[0, 60], [.5, 64], [1, 67], [1.5, 72]];
function heldPacketPitches(mode, sr) {
  // Native PULSER3 counts frames at 44.1 kHz even when its WAV header uses -S.
  const ratio = sr / 44100;
  return {name: 'four held packet pitches in editor mode ' + mode + ' at ' + sr + ' Hz', mode,
    duration: 2, parameters: {sr}, timeline: {pitchRoll: true}, automation: {pitch: {curve: true, points}},
    pitchWindows: pitchWindows(points, 2, midiHz).map(([from, to, hz]) => [from / ratio, to / ratio, hz * ratio])};
}

module.exports = {
  program: 'pulser', generator: true,
  afterRender: async (page, sc) => {
    if (sc.mode !== 1) return;
    const option = page.getByRole('checkbox', {name: 'Render fixed spectrum through mode 2 · PULSERSYNTH-001'});
    assert(await option.isChecked());
    await option.uncheck();
    const direct = await page.evaluate(() => ({...CDP.page.command(), preset: CDP.page.preset()}));
    assert.equal(direct.argv[1], '1');
    assert.equal(direct.tables['/fixed.txt'], '1 1\n2 .4\n');
    assert.equal(direct.preset.fixedSpectrumThroughMode2, false);
    await option.check();
    await page.evaluate(preset => CDP.page.restore(preset), direct.preset);
    assert(!await option.isChecked(), 'the unchecked option survives a preset round trip');
    delete direct.preset.fixedSpectrumThroughMode2;
    await page.evaluate(preset => CDP.page.restore(preset), direct.preset);
    assert(await option.isChecked(), 'older fixed-spectrum presets pick up the workaround');
  },
  list: [
    {name: 'fixed spectrum reports native mode 1 fault when opted out', mode: 1, duration: .25,
      preset: {fixedSpectrumThroughMode2: false}, renderError: 'CDP fault PULSERSYNTH-001'},
    {name: 'fixed spectrum uses the mode 2 fault option', mode: 1, duration: .3,
      tables: {'/fixed.txt': '0 1 1 2 .4\n0.3 1 1 2 .4\n'},
      argv: ['synth', '2', '/out.wav', '/fixed.txt', '0.3', '60', '0.01', '0.01', '0.02', '0.02', '0.08', '0.08',
        '0.15', '0', '-e1', '-E1', '-p0', '-a0', '-o0', '-b0', '-s1', '-S44100', '-c0']},
    {name: 'time-varying spectra', mode: 2, duration: .3,
      automation: {pitch: {curve: true, points: [[0, 60], [.3, 67]]}}, tables: {'/pitch.txt': '0 60\n0.3 67\n'}},
    heldPacketPitches(1, 32000),
    heldPacketPitches(2, 44100),
    {name: 'random spectra with explicit seed', mode: 3, duration: .3, parameters: {seed: 7}}
  ]
};
