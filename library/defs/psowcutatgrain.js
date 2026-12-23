// PSOW CUTATGRAIN · definition for cdp-lib
// CDP: psow cutatgrain 1-2 infile outfile pitch-brkpnt-data time
// time "d" 0–duration (0) (setup_psow_param_ranges_and_defaults). psow.c case PSOW_CUT finds the grain as LOCATE does (the
// first grain start at or after time, PSOW-003), then mode 1 writes the samples before it, mode 2 the samples from it on.
// No grain start at or after time: “Cut Time is not within the input sound”.
(function () {
  const P = window.PSOW_COMMON;
  const at = (cuts, c) => P.nextGrain(cuts, Math.round(c.state.time * c.source.rate));
  CDP.process({
    key: 'psowcutatgrain', ...PSOW_CMD('psow', 'cutatgrain'), title: 'PSOW CUTATGRAIN', processId: 'cdp.psow.cutatgrain',
    paths: P.paths('CUTATGRAIN', 'psow cutatgrain'), manual: 'psowcutatgrain', dataPanel: true, mono: true,
    intro: 'Cuts the sound exactly at a grain start, so that the parts can be joined again without splices. Mode 1 keeps what comes before the grain, mode 2 keeps the grain and what follows.',
    modes: [{label: 'Keep the sound before the grain'}, {label: 'Keep the grain and what follows'}],
    params: [{id: 'time', native: 'time', type: 'number', desc: 'Time at which to cut', unit: 's', range: [0, d => d], rangeText: '0 to source duration; click the waveform', init: d => d / 2}],
    markers: [P.marker('time', 'time')],
    modules: P.modules({
      // The two parts of the sound around the chosen grain; the mode decides which is kept.
      chunks: (cuts, c) => {
        const i = at(cuts, c), N = c.source.samples.length; if (i < 0) return [];
        const before = c.mode === 1;
        return [{a: 0, b: cuts[i], kept: before, label: before ? 'kept' : 'removed'}, {a: cuts[i], b: N, kept: !before, label: before ? 'removed' : 'kept'}];
      },
      select: (list, c) => list.length ? (c.mode === 1 ? 0 : 1) : null,
      check: (cuts, c) => at(cuts, c) < 0 ? 'time is after the last grain start (' + P.secs(c, cuts.at(-1)) + '); CDP stops with “Cut Time is not within the input sound”.' : '',
      help: 'Grain starts found by CDP with the pitch trace above. CDP cuts at the first grain start at or after time; the part the mode keeps is shaded. Drag to pan; Ctrl-wheel zooms.',
      // Predicted output: the kept part.
      predict: (list, c) => {
        const k = list.find(ch => ch.kept); if (!k) return {segments: [], caption: ''};
        return {segments: [{t0: 0, t1: (k.b - k.a) / c.source.rate, chunk: k.i}], caption: 'Output ' + P.secs(c, k.b - k.a) + ' (' + (k.b - k.a) + ' samples), cut at ' + P.secs(c, list[1].a) + '.'};
      }}),
    argv: ['@module:pitchTrace', 'time'],
    notes: [...P.NOTES,
      P.note('CUTATGRAIN', 'The usage text and the manual say the file is cut at the grain start “nearest” to time; CDP cuts at the first one at or after time. A cut at the very start of the file is refused (“No change to source sound”).')]
  });
})();
