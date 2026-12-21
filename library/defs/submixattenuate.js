// MIXGAIN: tklib1.c range 0–MAXSHORT, mixshuf1.c get_levels and convert_level.
(function () {
  const S = window.SUBMIX_COMMON, R = window.SUBMIX_REWRITE;
  CDP.process(R.page('ATTENUATE', {
    intro: 'Scales the levels of selected sound lines. Select blocks to set the active line range, or enter line numbers directly.',
    modules: R.modules({lines: true}),
    params: [{id: 'gain', native: 'GAINVAL', desc: 'Level multiplier', type: 'number', range: [0, 32767],
      rangeText: '0–32767 linear gain; 0 = silence, 1 = unchanged', init: 1, common: 'gain', value: s => CDP.util.cdpNumber(s.gain)}, ...R.lines()],
    argv: ['@module:maquette', '@out', 'gain', 'start', 'end'],
    check(s, ctx) {
      const m = ctx.module('maquette'); if (m.problem()) return '';
      return R.rangeProblem(s);
    },
    notes: [
      S.note('SUBMIX-018', 'Engine fault (mixshuf1.c get_levels). The right channel of a stereo line immediately after -e may also be multiplied: the right-channel bound uses <= instead of <. The maquette shows the exact resulting levels.'),
      S.note('SUBMIX-019', 'Usage discrepancy (ap_mix.c usage2; tklib1.c MIXGAIN). The native range includes zero despite the usage saying the gain must be positive. Zero was verified to produce zero levels.'),
      S.note('SUBMIX-020', 'Engine fault (mixshuf1.c get_levels, convert_level). CDP sizes each level column from the original values and can stop with a word alignment error when the new value needs more digits, for example unity levels multiplied by 10. The full accepted gain range remains available; failures are reported by CDP.'),
      S.note('Mixfile output', 'CDP rewrites levels as linear gains, including unselected dB levels, and drops comments and muted lines. Use GETLEVEL to measure the overall mix level.')
    ]
  }));
})();
