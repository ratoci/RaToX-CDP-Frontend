// Commands and channel routing for SUBMIX INTERLEAVE (tests/render.js).
const sound = (file, n = 2) => ({selector: '#lsAdd', file, path: '/in' + n + '.wav'});
const args = (...inputs) => ['interleave', '/in.wav', ...inputs.map(a => a.path), '/out.wav'];
const b = sound('mono-b.wav'), gaps = sound('gaps.wav', 3), short = sound('cycle-100.wav', 4), noisy = sound('noisy.wav', 5);
module.exports = {
  program: 'submix', wav: 'mono-a.wav',
  list: [
    {name: 'two mono sounds, unequal durations', auxWavs: [b], argv: args(b)},
    {name: 'five mono sounds (SUBMIX-006)', auxWavs: [b, gaps, short, noisy], argv: args(b, gaps, short, noisy)},
    {name: 'one input only', problem: 'Load source 2: Second sound (sndfile2, mono).'},
    {name: 'first input is stereo', wav: 'stereo.wav', auxWavs: [b], problem: 'Sound 1 must be mono.'},
    {name: 'later input is stereo', auxWavs: [b, sound('stereo.wav', 3)], problem: 'Sound 3 must be mono.'}
  ],
  async afterRender(page) {
    const issue = await page.evaluate(() => {
      const sources = CDP.page.module('labelledSources').list().map(f => CDP.util.parseWave(f.bytes).samples);
      const result = CDP.util.parseWave(CDP.page.result.bytes, true, true);
      if (result.channels !== sources.length) return 'wrong output channel count';
      if (result.samples.length !== Math.max(...sources.map(x => x.length))) return 'wrong output length';
      for (const [channel, source] of sources.entries()) {
        const output = result.pcm[channel];
        if (output.some((value, frame) => Math.abs(value - (source[frame] ?? 0)) > 1 / 16384)) {
          return 'source or zero padding differs on channel ' + (channel + 1);
        }
      }
      return '';
    });
    if (issue) throw Error(issue);
  }
};
