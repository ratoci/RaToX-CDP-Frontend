const checkDownload = require('./spectral-roundtrip');

module.exports = {
  program: 'focus', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Preserve legacy analysis and resynthesize', argv: ['step', '/in.ana', '/out.ana', '0.25'], download: 'render-src-focus-step.ana'},
    {name: 'Short regular freezes', parameters: {timestep: .015}},
    {name: 'Preserve 16384-point PVOC-EX and resynthesize', analysisSource: {format: 'pvx', flags: ['-c16384']},
      argv: ['step', '/in.pvx', '/out.pvx', '0.25'], download: 'render-src-focus-step.pvx'}
  ],
  async afterRender(page, scenario) {
    if (scenario.download) await checkDownload(page, scenario.download);
  }
};
