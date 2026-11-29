// REVERB · reverb [flags] infile outfile rgain mix rvbtime absorb lpfreq trtime [times.txt]
(() => {
  const {number, switchField, early, fields, mix, lpfreq, command, check, sourceCheck} = REVERB_FIELDS;
  CDP.process({
    key: 'reverb', program: 'reverb', argv0: null, title: 'REVERB', processId: 'cdp.reverb.reverb',
    paths: {cdp: 'Time domain › REVERB › REVERB', soundshaper: 'not yet verified', command: 'reverb'},
    manual: 'reverb', engine: ['reverb'], standaloneEngine: 'reverb', dataPanel: true,
    intro: 'Add a dense tail with six parallel comb filters and four all-pass filters. Set the decay time to −60 dB and choose preset or custom early reflections.',
    plotsBesideTimeline: true,
    params: [
      number('rgain', 'Dense reverb level', [0, 1], .5, {common: 'gain'}), mix,
      number('rvbtime', 'Decay to −60 dB', [0, Infinity], 1.5, {unit: 's', rangeText: 'above 0 s'}),
      number('absorb', 'High-frequency damping', [0, 1], .5, {note: '0 = off'}), lpfreq(1 / 3, 'two-thirds'),
      number('predelay', 'Override early reflection predelay', [0, Infinity], 0, {flag: '-p', unit: 'ms', rangeText: '0 = preset, otherwise positive ms', omitWhen: s => !s.predelay}),
      switchField('customTimes', '', 'Use a comb and all-pass delay file (times.txt)'),
      ...fields
    ],
    modules: [early, {use: 'textFile', key: 'times', file: '/times.txt',
      label: 'Filter delays (times.txt, 6 comb delays then 4 all-pass delays, positive milliseconds)',
      init: '50 56 61 68 72 78\n6 7 9 11\n', activeWhen: s => s.customTimes, loadFromPanel: true}],
    argv: ['rgain', 'mix', 'rvbtime', 'absorb', 'lpfreq', 'trtime', '@module:times', 'channels', '@module:early', 'float', 'lowcut', 'highcut', 'predelay'],
    transformCommand: command,
    sourceCheck,
    check(s, c) {
      if (Math.fround(s.mix) >= 1) return 'Dry proportion (mix) must stay below 1.';
      if (s.rvbtime <= 0) return 'Decay (rvbtime) must be above 0 s.';
      return check(s, c) || REVERB_FAULTS.check(c);
    },
    notes: REVERB_FAULTS.notes
  });
})();
