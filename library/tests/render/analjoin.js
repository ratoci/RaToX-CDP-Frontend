const assert = require('node:assert/strict');

module.exports = {
  program: 'analjoin', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  prepareInputs: require('./spec-analysis-sources'),
  list: [
    {name: 'Join two legacy analyses', count: 2, argv: ['join', '/in.ana', '/in2.ana', '/out.ana']},
    {name: 'Join three PVOC-EX files', analysisSource: {format: 'pvx', flags: ['-c128']}, additional: 2, addSlots: true,
      count: 3, argv: ['join', '/in.pvx', '/in2.pvx', '/in3.pvx', '/out.pvx']},
    {name: 'Require the second input', additional: 0, problem: /Load source 2/},
    {name: 'Reject mismatched analysis settings', fft: '-c256', problem: /matching sample rate, FFT size/},
    {name: 'Reject mismatched PVOC-EX original sample types', analysisSource: {format: 'pvx', flags: ['-c128']},
      cutReference: true, problem: /Incompatible original-sample-type in input file \/in2\.pvx/}
  ],
  async afterRender(page, scenario) {
    const [frames, first] = await page.evaluate(() => [
      CDP.page.module('textResult').analysis.frames, CDP.page.module('labelledSources').list()[0].frames
    ]);
    assert.equal(frames, first * scenario.count);
  }
};
