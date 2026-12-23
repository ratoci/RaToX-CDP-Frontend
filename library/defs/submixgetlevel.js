// SUBMIX GETLEVEL · mode 1 prints the level; modes 2–3 write an output text file.
// ap_mix.c usage2; parstruct.c MIXMAX "se" "dd"; tklib1.c start/end 0–duration.
// Native level-check faults: dev/submix/newmix1.c, do_level_check and do_the_level.
(function () {
  const S = window.SUBMIX_COMMON, mix = () => CDP.page?.module('maquette'), mixEnd = () => mix()?.duration() || 32767;
  CDP.process({
    key: 'submixgetlevel', ...SUBMIX_CMD('submix', 'getlevel'), title: 'SUBMIX GETLEVEL', processId: 'cdp.submix.getlevel',
    paths: S.paths('GETLEVEL', 'submix getlevel'), manual: 'submixgetlevel', input: 'none',
    intro: 'Measures the mix described by the mixfile without creating a soundfile. Inspect its maximum level and suggested normalisation, clipping locations, or both.',
    modes: [{label: 'Maximum level'}, {label: 'Clipping locations'}, {label: 'Maximum level and clipping locations'}],
    params: [
      {id: 'start', flag: '-s', native: 'START', desc: 'Test start', type: 'number', unit: 's',
        range: [0, mixEnd], rangeText: '0 s to before the mix end', init: 0,
        omitWhen: s => s.start === 0, value: s => CDP.util.cdpNumber(s.start)},
      {id: 'end', flag: '-e', native: 'END', desc: 'Test end', type: 'number', unit: 's',
        range: [0, mixEnd], rangeText: 'after start to mix end in s; blank = mix end', init: null, optional: true,
        value: s => CDP.util.cdpNumber(s.end)}
    ],
    modules: [{use: 'maquette', format: 'standard', program: 'submix', inspectButtons: false, clipReport: true},
      {use: 'printedResult', modes: [1], name: 'getlevel.txt'},
      {use: 'textResult', name: 'getlevel.txt', label: 'Level and clipping report from CDP',
        // Status text from the values CDP prints.
        summary: text => {
          const peak = /MAX SAMPLE ENCOUNTERED\s*:\s*([\d.]+)/.exec(text);
          const gain = /NORMALISATION REQUIRED\s*:\s*([\d.]+)/.exec(text);
          const clips = CDP.page.module('maquette').clippingTimes().length;
          return 'Rendered' + (peak ? ' · maximum sample ' + peak[1] : '') +
            (gain ? ' · normalisation ' + gain[1] : '') +
            (CDP.page.mode !== 1 ? ' · ' + clips + ' reported clipping location(s)' : '');
        }}],
    textResult: true, renderLabel: 'Measure mix',
    outputPath: m => m === 1 ? '' : '/out.txt', outPattern: '^out\\.txt$',
    argv: ['@module:maquette', '@out', 'start', 'end'],
    transformCommand: (cmd, ctx) => {
      const paths = ctx.module('maquette').stagedPaths();
      return {...cmd, argv: cmd.argv.filter(a => !paths.has(a))};
    },
    check(state) {
      const end = state.end ?? mix()?.duration();
      if ((end > 0 && state.start >= end) || (state.end !== null && state.end <= state.start))
        return 'Test end (-e) must be after the test start (-s): CDP stops with “Mix starts after it ends”.';
      return '';
    },
    notes: [
      S.note('Native output', 'Mode 1 prints its maximum sample and normalisation factor; modes 2 and 3 write a report. Clipping marks are the times CDP actually prints, not a separate analysis. A gain of 1 is unity: a suggested gain below 1 reduces the level.'),
      S.note('SUBMIX-013', 'Engine fault (newmix1.c, do_level_check). For a nonzero -s the first active sound pointer is captured before it is advanced to the requested start. CDP can therefore report samples from an earlier part of that sound. A test sound with peaks at 0.1 and 0.6 s returned the earlier peak for -s0.5 -e0.9. The page shows the original report; use start 0 for a full-mix test.'),
      S.note('SUBMIX-014', 'Engine fault (newmix1.c, do_the_level and mix_level_check). A clipping run is written when the level drops to or below the clipping threshold; a run lasting to the final sample may be omitted. Mode 2 can write an empty report for a continuously clipping sound. Mode 3 still reports the peak in that case.')
    ]
  });
})();
