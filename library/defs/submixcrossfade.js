// SUBMIX CROSSFADE · options sbe in mode 1 and sbep in mode 2 are fixed doubles (parstruct.c).
(function () {
  const S = window.SUBMIX_COMMON;

  function check(state, ctx) {
    const [first, second] = ctx.module('labelledSources').list();
    if (state.begin >= state.stagger + second.d) return 'Crossfade begin (-b begin) must be before the end of sndfile2.';
    if (state.end > first.d + second.d) return 'Crossfade end (-e end) cannot exceed the sum of the two source durations.';
    const frames = t => Math.round(t * first.rate);
    const stagger = frames(state.stagger), begin = frames(state.begin);
    const secondEnd = stagger + frames(second.d), overlapEnd = Math.min(frames(first.d), secondEnd);
    const end = state.end > 0 ? Math.min(frames(state.end), overlapEnd) : overlapEnd;
    if (begin < stagger) return 'Crossfade begin (-b begin) must be at or after the second sound entry after rounding to frames.';
    if (begin >= secondEnd) return 'Crossfade begin (-b begin) must be before the end of sndfile2.';
    if (end <= begin) return 'Crossfade must be at least one sample frame long within the overlap of the two sounds.';
    return '';
  }

  CDP.process({
    key: 'submixcrossfade', ...SUBMIX_CMD('submix', 'crossfade'), title: 'SUBMIX CROSSFADE', processId: 'cdp.submix.crossfade',
    paths: S.paths('CROSSFADE', 'submix crossfade'), manual: 'submixcrossfade', output: '-f',
    intro: 'Crossfades from the first sound into the second. The second sound continues after the crossfade.',
    modeLabel: 'Fade shape (mode, 1 = linear, 2 = cosine)',
    modes: [{label: 'Linear crossfade'}, {label: 'Cosine crossfade'}],
    modules: [S.sources(([a, b]) => a.channels !== b.channels ? 'Both sounds must have the same channel count.' : '')],
    params: [
      S.time('stagger', '-s', 'Second sound entry', d => d, '0 s to length of sndfile1'),
      S.time('begin', '-b', 'Crossfade begin', d => d, '0 s to length of sndfile1, at or after second sound entry and before overlap end'),
      S.time('end', '-e', 'Crossfade end', 32767, '0 s = overlap end, otherwise above begin to the sum of the source durations, maximum 32767 s'),
      {id: 'powfac', flag: '-p', native: 'powfac', desc: 'Cosine fade exponent', type: 'number', range: [.125, 8],
        rangeText: 'mode 2, 0.125–8, 1 = standard cosine', init: 1, modes: [2], omitWhen: s => s.powfac === 1}
    ],
    argv: ['stagger', 'begin', 'end', 'powfac'], check,
    notes: [S.note('SUBMIX-003', 'Engine and documentation. CDP rounds stagger to the nearest sample frame. Begin may equal the stagger at that frame. End defaults to the end of the overlap. CDP accepts a later end up to the sum of the two durations, then shortens the fade to the overlap; the page sends the entered value. The exact minimum cosine exponent is 0.125.')]
  });
})();
