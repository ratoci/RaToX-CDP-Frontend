// TAPDELAY · tapdelay [-f] infile outfile tapgain feedback mix taps.txt [trailtime]
CDP.process({
  key: 'tapdelay', program: 'tapdelay', argv0: null, title: 'TAPDELAY', processId: 'cdp.reverb.tapdelay',
  paths: {cdp: 'Time domain › REVERB › TAPDELAY', soundshaper: 'not yet verified', command: 'tapdelay'}, manual: 'tapdelay',
  engine: ['tapdelay'], standaloneEngine: 'tapdelay', dataPanel: true, plotsBesideTimeline: true,
  intro: 'Repeat the source at the times in a tap file. Each row sets a delay in seconds, a level and an optional stereo pan. Feedback repeats the pattern.',
  params: [
    {id: 'tapgain', native: 'tapgain', type: 'number', desc: 'Delay output gain', range: [0, Infinity], rangeText: 'above 0, applied twice to the delayed sound, see TAPDELAY-003', init: .25, common: 'gain'},
    {id: 'feedback', native: 'feedback', type: 'number', desc: 'Feedback', range: [-1, 1], init: 0},
    {id: 'mix', native: 'mix', type: 'number', desc: 'Dry proportion', range: [0, 1], rangeText: '0 to below 1, overridden by a time-zero tap', init: .5},
    {id: 'tail', native: 'trailtime', type: 'number', desc: 'Tail', unit: 's', range: [0, Infinity], rangeText: '0 s or more', init: 1, common: 'duration'},
    {id: 'float', flag: '-f', type: 'switch', desc: 'Floating-point output', init: true}
  ],
  modules: [{use: 'delayTaps', key: 'taps', file: '/taps.txt', gain: 'tapgain', feedback: 'feedback', mix: 'mix',
    label: 'Delay taps (taps.txt: time ≥ 0 s, amp 0–1, optional pan: −1 left to +1 right, beyond ±1 for distance)',
    init: '; Time (s), amplitude, optional pan\n0.1 0.5 -1\n0.3 0.8 0\n0.55 0.4 1\n'}],
  argv: ['tapgain', 'feedback', 'mix', '@module:taps', 'tail', 'float'],
  transformCommand(cmd, ctx) {
    if (ctx.state.float) cmd.argv.unshift(cmd.argv.pop());
    return cmd;
  },
  // An RTX TAPDELAY preset: same tap file; it stores no tapgain or mix, so CDP's typical values are used.
  importPreset: p => p?.parameters && p.parameters.tapgain === undefined ? {...p, parameters: {tapgain: .25, mix: .5, ...p.parameters}} : p,
  sourceCheck: (_s, c) => c.source.channels > 2 ? 'CDP requires a mono or stereo source.' : '',
  check(s, c) {
    if (s.tapgain <= 0) return 'Delay output gain (tapgain) must be above 0.';
    if (Math.fround(s.mix) >= 1) return 'Dry proportion (mix) must stay below 1.';
    return '';
  },
  readout: (_s, c) => c.module('taps').summary(),
  notes: [{id: 'TAPDELAY-001', text: 'CDP sums a stereo source to mono for the delay line. The third value on any tap makes the output stereo. A time-zero tap sets the direct level and pan, and repeated nonzero times are ignored.'},
    {id: 'TAPDELAY-002', text: 'Pan is not limited to ±1. Between the speakers CDP pans at constant power. Beyond ±1 the tap goes to one speaker only, at 1/distance² with distance = √(1 + pan²)/√2 (level 2/(1 + pan²): pan ±2 gives −8.0 dB, ±4 gives −18.6 dB, against 0 dB at ±1). If every tap is at +1 or beyond, or every tap at −1 or beyond, CDP fails to build the delay line of the silent channel and the render stops. The editor blocks this.'},
    {id: 'TAPDELAY-003', text: 'Output level: CDP scales by G = tapgain × number of taps / the larger channel sum of amp × pan gain, and applies G twice to the delay output (once in the delay line, once to the mix). A tap is heard at amp × pan gain × G² × (1 − mix) / number of taps, the dry signal at mix × G. Distance attenuation is therefore relative: if all taps move away together, G rises and the overall level returns. The Heard level column and the Heard echoes lane use this rule.'},
    {id: 'TAPDELAY-004', text: 'With a stereo source and no pan values (mono output), the delay line reads the mono sum of the source, but the dry signal is the left channel only.'},
    {id: 'TAPDELAY-005', text: 'Engine fault: in mono output (no pan values) CDP does not apply G to the tail written after the end of the source (tdelaymain.cpp, mono trailer loop), so the echoes change level by 1/G at that point (G = 1/3, for example, gives +9.5 dB). Stereo output is scaled correctly. Workaround within CDP: write pan values; pan 0 on every tap gives two identical channels. The Heard echoes lane states the jump.'}]
});
