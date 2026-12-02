// SUBMIX MERGE · options sjkbe are fixed doubles (parstruct.c).
(function () {
  const S = window.SUBMIX_COMMON;
  const timeLimit = 32767;
  const skew = 1 / 32767;

  function check(state, ctx) {
    const [first, second] = ctx.module('labelledSources').list();
    // CDP takes its stereo conversion path when only sndfile2 has more than two channels (SUBMIX-001).
    // Leave the mixed-channel fault case to CDP's own time checks.
    if (first.channels <= 2 && second.channels > 2) return '';
    if (state.skip >= second.d) return 'Second sound skip (-j skip) must be before the end of sndfile2.';
    // mixtwo_preprocess() rounds to frames, then floors stagger, skip and start to 256-frame sectors.
    const sectorFrame = t => Math.floor(Math.round(t * first.rate) / 256) * 256;
    const firstFrames = Math.round(first.d * first.rate), secondFrames = Math.round(second.d * first.rate);
    const stagger = Math.min(sectorFrame(state.stagger), firstFrames - 1);
    const skip = Math.min(sectorFrame(state.skip), secondFrames - 1);
    const start = sectorFrame(state.start), end = Math.round(state.end * first.rate);
    if (end <= stagger) return 'Mix end (-e end) must be after the rounded entry of sndfile2.';
    if (start >= firstFrames) return 'Mix start (-b start) must be before the end of sndfile1 after rounding.';
    if (end <= start) return 'Mix end (-e end) must be after the rounded mix start.';
    if (skip + Math.max(0, start - stagger) > secondFrames) return 'Mix start and skip together pass the end of sndfile2 after rounding.';
    return '';
  }

  CDP.process({
    key: 'submixmerge', ...SUBMIX_CMD('submix', 'merge'), title: 'SUBMIX MERGE', processId: 'cdp.submix.merge',
    paths: S.paths('MERGE', 'submix merge'), manual: 'submixmerge', output: '-f',
    intro: 'Mixes two sounds. Set the entry and skip of the second sound, the gain ratio, and the part of the mix to render.',
    modules: [S.sources(([a, b]) => a.channels > 2 && a.channels !== b.channels ?
      'When sndfile1 has more than two channels, both sounds must have the same channel count.' : '')],
    params: [
      S.time('stagger', '-s', 'Second sound entry', d => d, '0 s to length of sndfile1'),
      S.time('skip', '-j', 'Second sound skip', timeLimit, '0–32767 s, before the end of sndfile2'),
      {id: 'skew', flag: '-k', native: 'skew', desc: 'First-to-second gain ratio', type: 'number',
        range: [skew, 32767], rangeText: '1/32767–32767, 1 = equal gains', init: 1, omitWhen: s => s.skew === 1},
      S.time('start', '-b', 'Mix start', timeLimit, '0–32767 s, rounded start before the end of sndfile1'),
      S.time('end', '-e', 'Mix end', timeLimit, '0–32767 s, after rounded start and entry, 32767 = through the mix end', timeLimit)
    ],
    argv: ['stagger', 'skip', 'skew', 'start', 'end'], check,
    notes: [
      S.note('SUBMIX-001', 'Engine and documentation. Two equal multichannel sources render, although usage says mono or stereo only. A mono/stereo pair renders in stereo. If only sndfile2 has more than two channels, CDP can take its stereo conversion path and misinterpret its channels. If sndfile1 has more than two channels, CDP rejects a channel-count mismatch.'),
      S.note('SUBMIX-002', 'Engine and documentation. CDP accepts -j by itself. CDP rounds stagger, skip and mix start down to a 256-frame boundary after rounding to the nearest frame. The page leaves that timing to CDP.')
    ]
  });
})();
