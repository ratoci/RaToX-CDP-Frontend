// TAPDELAY · tapdelay [-f] infile outfile tapgain feedback mix taps.txt [trailtime]
CDP.process({
  key: 'tapdelay', program: 'tapdelay', argv0: null, title: 'TAPDELAY', processId: 'cdp.reverb.tapdelay',
  paths: {cdp: 'Time domain › REVERB › TAPDELAY', soundshaper: 'not yet verified', command: 'tapdelay'}, manual: 'tapdelay',
  engine: ['tapdelay'], standaloneEngine: 'tapdelay', dataPanel: true, plotsBesideTimeline: true,
  intro: 'Repeat the source at the times in a tap file. Each row sets a delay in seconds, a level and an optional stereo pan. Feedback repeats the pattern.',
  params: [
    {id: 'tapgain', native: 'tapgain', type: 'number', desc: 'Delay output gain', range: [0, Infinity], rangeText: 'above 0', init: .25, common: 'gain'},
    {id: 'feedback', native: 'feedback', type: 'number', desc: 'Feedback', range: [-1, 1], init: 0},
    {id: 'mix', native: 'mix', type: 'number', desc: 'Dry proportion', range: [0, 1], rangeText: '0 to below 1, overridden by a time-zero tap', init: .5},
    {id: 'tail', native: 'trailtime', type: 'number', desc: 'Tail', unit: 's', range: [0, Infinity], rangeText: '0 s or more', init: 1, common: 'duration'},
    {id: 'float', flag: '-f', type: 'switch', desc: 'Floating-point output', init: true}
  ],
  modules: [{use: 'textFile', key: 'taps', file: '/taps.txt', label: 'Delay taps (taps.txt, time ≥ 0 s, gain 0–1, optional pan −1 to +1 or beyond for distance)',
    init: '; Time (s), amplitude, optional pan\n0.1 0.5 -1\n0.3 0.8 0\n0.55 0.4 1\n', loadFromPanel: true}],
  argv: ['tapgain', 'feedback', 'mix', '@module:taps', 'tail', 'float'],
  transformCommand(cmd, ctx) {
    if (ctx.state.float) cmd.argv.unshift(cmd.argv.pop());
    return cmd;
  },
  sourceCheck: (_s, c) => c.source.channels > 2 ? 'CDP requires a mono or stereo source.' : '',
  check(s, c) {
    if (s.tapgain <= 0) return 'Delay output gain (tapgain) must be above 0.';
    if (Math.fround(s.mix) >= 1) return 'Dry proportion (mix) must stay below 1.';
    if (!c.command().tables['/taps.txt'].split(/\r?\n/).some(line => line && !line.startsWith(';'))) return 'Enter at least one delay tap.';
    return '';
  },
  notes: [{id: 'TAPDELAY-001', text: 'CDP sums a stereo source to mono for the delay line. The third value on any tap makes the output stereo. A time-zero tap sets the direct level and pan, and repeated nonzero times are ignored.'}]
});
