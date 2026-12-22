// Render scenarios for FOFEX EXTRACT (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
// Mode 1: the Result player holds the fofbank (out.wav); the fofinfo file (out.wav.txt, PSOW-021) is compared in afterRender.
const points = require('./psow-trace');
const trace = {pitchTrace: {points, shape: 'linear'}};
const {openIn} = require('./open-in');
module.exports = {
  program: 'fofex', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'mode 1, fofbank, no exclusions', mode: 1, preset: {...trace, regionText: ''}, parameters: {minlevel: 0, fofcnt: 1},
      argv: ['extract', '1', '/in.wav', '/out.wav', '0', '/pitch.txt', '0', '1'], open: true},
    {name: 'mode 1, excluded area in samples, -w', mode: 1, preset: {...trace, regionText: '0.3 0.6'}, parameters: {minlevel: -30, fofcnt: 2, win: true},
      tables: {'/exclude.txt': '13230 26460\n'}},
    {name: 'mode 2, FOF at 0.5 s', mode: 2, preset: trace, parameters: {time: .5, fofcnt: 1},
      argv: ['extract', '2', '/in.wav', '/out.wav', '/pitch.txt', '0.5', '1']},
    {name: 'mode 3, separate files', mode: 3, preset: {...trace, regionText: '0.2 0.9'}, parameters: {minlevel: -20, fofcnt: 3}, numberedWavs: true, collectPrefix: '/out',
      argv: ['extract', '3', '/in.wav', '/out.wav', '/exclude.txt', '/pitch.txt', '-20', '3']},
    {name: 'fofcnt above 16', mode: 1, preset: trace, parameters: {fofcnt: 17}, problem: /fofcnt|FOFs in each group/}
  ],
  async afterRender(page, s) {
    if (!s.open) return;
    const r = await page.evaluate(() => ({bank: Array.from(CDP.page.result.bytes), info: document.getElementById('fofInfo').textContent}));
    await openIn(page, '#fofOpen', {sound: Buffer.from(r.bank), files: {'/fofinf.txt': r.info}});
  }
};
