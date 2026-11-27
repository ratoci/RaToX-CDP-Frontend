const assert = require('node:assert/strict');
module.exports = {
  program: 'synth', generator: true,
  afterRender: async (page, scenario) => {
    const result = await page.evaluate(() => {
      const wave = CDP.page.result;
      return {frames: wave.samples.length, silent: wave.bytes.subarray(wave.data, wave.data + wave.samples.length * wave.stride).every(v => v === 0)};
    });
    assert.equal(result.frames, Math.round((scenario.parameters.sr ?? 44100) * scenario.parameters.dur));
    assert.equal(result.silent, true);
  },
  list: [
    {name: 'PCM16 silence', parameters: {dur: .1}, argv: ['silence', '/out.wav', '44100', '1', '0.1']},
    {name: 'four-channel float silence', parameters: {sr: 96000, chans: 4, dur: .1, float: true},
      argv: ['silence', '-f/out.wav', '96000', '4', '0.1']},
    {name: 'one-frame silence', parameters: {sr: 16000, dur: .00003125}},
    {name: 'zero-frame native bug blocked', parameters: {sr: 16000, dur: .000002},
      problem: 'CDP fault SILENCE-001: the duration rounds to zero output frames. Use at least 0.00003125 s at this sample rate.'}
  ]
};
