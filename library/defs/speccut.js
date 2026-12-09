(() => {
  const S = SPECTRAL;
  S.process('SPEC', 'speccut', 'spec', 'cut', {
    ...S.result('Cut analysis'),
    intro: 'Extract analysis frames from the start time up to the end time.',
    params: [
      S.number('starttime', 'Start of cut', [0, (d, r, c, a) => d - S.hop(d, r, c, a)], 0, 's',
        {rangeText: '0 s to the last frame'}),
      S.number('endtime', 'End of cut', [S.hop, d => d], d => d, 's',
        {rangeText: 'one frame to the analysis duration'})
    ],
    argv: ['starttime', 'endtime'],
    // CDP8 dev/spec/ap_simple.c divides by the float frame period and truncates to an index.
    check: (state, ctx) => {
      const dt = Math.fround(1 / ctx.source.frameRate);
      if (Math.trunc(state.endtime / dt) <= Math.trunc(state.starttime / dt)) {
        return 'CDP: “Incompatible start and end times for cut.” Choose an end at least one frame after the start.';
      }
      return '';
    },
    notes: [{id: 'SPEC-003', text: 'SPEC CUT writes PVOC-EX with float source metadata. CDP can reject the cut as a SPEC CLEAN reference for the original PCM16 analysis.'}]
  });
})();
