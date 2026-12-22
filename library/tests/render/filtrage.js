// Render scenarios for FILTRAGE FILTRAGE (tests/render.js): the text file is compared with a direct cdp-wasm run.
const {openIn} = require('./open-in');
module.exports = {
  program: 'filtrage', generator: true,
  list: [
    {name: 'mode 1 defaults', mode: 1, argv: ['filtrage', '1', '/out.txt', '10', '16', '36', '96', '1', '0', '0.1', '0', '0']},
    {name: 'mode 1, 4 filters, even amplitudes rising', mode: 1, parameters: {cnt: 4, min: 40, max: 80, ampmin: .2, ampdistrib: 1},
      expectText: '0.000000  40.000000  0.200000  50.000000  0.466667  60.000000  0.733333  70.000000  1.000000\n10.000000  40.000000  0.200000  50.000000  0.466667  60.000000  0.733333  70.000000  1.000000\n', open: true},
    {name: 'mode 2, random pitches and times, seed 3', mode: 2, parameters: {dur: 3, cnt: 6, rand: .5, amprand: .5, timestep: 1, timerand: .5, seed: 3},
      argv: ['filtrage', '2', '/out.txt', '3', '6', '36', '96', '1', '0.5', '0.1', '0.5', '0', '1', '0.5', '-s3']},
    {name: 'min above max rejected', mode: 1, parameters: {min: 80, max: 60}, problem: 'Lowest pitch must be below the highest pitch (CDP: “INCOMPATIBLE MAXIMUM AND MINIMUM MIDI VALUES”).'},
    {name: 'amplitude order too close to 1 rejected', mode: 1, parameters: {cnt: 4, ampdistrib: .9},
      problem: 'Amplitude order too close to 1 for 4 filters: CDP needs number of filters × (1 − |ampdistrib|) of at least 2 (“FILTER DISTRIBUTION TOO CLOSE TO 1”). Use 1 exactly or move it towards 0.'}
  ],
  async afterRender(page, s) {
    if (!s.open) return;
    const text = await page.evaluate(() => CDP.page.module('textResult').text);
    await openIn(page, '.openIn', {load: 'mono-a.wav', numbers: {'/bank.txt': text}});
  }
};
