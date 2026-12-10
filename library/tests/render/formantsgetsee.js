const assert = require('node:assert/strict');

module.exports = {
  program: 'formants', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, binaryResult: true,
  list: [
    {name: 'Show an equal-Hz pseudo-waveform', argv: ['getsee', '/in.ana', '/out.wav', '-f4']},
    {name: 'Show a pitch-spaced extraction from PVOC-EX', analysisSource: {format: 'pvx', flags: ['-c128']},
      parameters: {spacing: 1, bands: 4, quick: true}, argv: ['getsee', '/in.pvx', '/out.wav', '-p4', '-i']},
    {name: 'Reproduce the semitone display fault (FORMANTS-002)', parameters: {spacing: 1, bands: 4, semitones: true},
      argv: ['getsee', '/in.ana', '/out.wav', '-p4', '-s'], renderError: 'Invalid formant_cnt: get_formant_sample_points()'}
  ],
  async afterRender(page) {
    assert.equal(await page.locator('#outAudio').isVisible(), false);
    await page.getByRole('img', {name: 'Formant pseudo-waveform'}).waitFor();
  }
};
