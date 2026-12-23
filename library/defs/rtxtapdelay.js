// RTX TAPDELAY · tapdelay [-f] infile outfile tapgain feedback mix taps.txt [trailtime], with computed tapgain and mix.
// Not a change to CDP's DSP: the page runs CDP TAPDELAY and chooses its arguments so that each tap is heard at the
// gain written for it (times the pan law), the dry signal at the Dry level, and each feedback pass multiplies the
// pattern by Feedback. CDP's rule (TAPDELAY-003): tap heard = amp × pan gain × G² × wet / n, dry = mix × G,
// G = tapgain × n / larger channel sum. Setting G² × wet / n = 1 and mix × G = dry gives
//   mix: m × √(n / (1 − m)) = dry (solved by bisection, m below 1),   G = √(n / (1 − m)),   tapgain = G × sum / n.
// With a time-zero tap CDP ignores mix: G = √n, mix 0. Other CDP faults it handles:
//   TAPDELAY-002 (no tap reaches one channel): a silent tap (amp 0.000001, pan 0) is added 1 ms after the last tap;
//   TAPDELAY-004 and -005 (mono output): the page always writes pan values, so the output is stereo.
(() => {
  // Finds the mix argument that gives the wanted dry level, by bisection (formula in the header).
  const solveMix = (dry, n) => {
    const f = m => m * Math.sqrt(n / (1 - Math.fround(m)));
    if (dry <= 0) return 0;
    let lo = 0, hi = .999999; if (f(hi) <= dry) return hi;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (f(mid) < dry) lo = mid; else hi = mid; }
    return Number(((lo + hi) / 2).toPrecision(12));
  };
  CDP.process({
    key: 'rtxtapdelay', program: 'tapdelay', argv0: null, title: 'RTX TAPDELAY', processId: 'cdp.reverb.tapdelay',
    paths: {group: 'RTX Processes', cdp: 'Time domain › REVERB › TAPDELAY, with tapgain and mix computed by the page', soundshaper: 'not in Soundshaper', command: 'tapdelay'}, manual: 'tapdelay',
    engine: ['tapdelay'], standaloneEngine: 'tapdelay', dataPanel: true, plotsBesideTimeline: true,
    intro: 'Each tap is heard at the gain you set (with the pan law), however many taps there are. The page runs CDP TAPDELAY and computes its tapgain and mix so that CDP’s level rescaling cancels out.',
    params: [
      {id: 'feedback', native: 'feedback', type: 'number', desc: 'Feedback, per pass of the tap pattern', range: [-1, 1], init: 0},
      {id: 'dry', native: 'mix (computed)', type: 'number', desc: 'Dry level', range: [0, 50], rangeText: '0–50, 1 = source level; ignored with a time-zero tap', init: 1},
      {id: 'tail', native: 'trailtime', type: 'number', desc: 'Tail', unit: 's', range: [0, Infinity], rangeText: '0 s or more', init: 1, common: 'duration'},
      {id: 'float', flag: '-f', type: 'switch', desc: 'Floating-point output', init: true}
    ],
    modules: [{use: 'delayTaps', key: 'taps', file: '/taps.txt', forceStereo: true,
      label: 'Delay taps (heard gain 0–1 per tap, pan −1 left to +1 right, beyond ±1 for distance)',
      init: '; Time (s), gain as heard, pan\n0.1 0.5 -1\n0.3 0.8 0\n0.55 0.4 1\n',
      params(ctx, {n, sums, mixInput}) {
        const mix = mixInput ? solveMix(ctx.state.dry, n) : 0, G = Math.sqrt(n / (mixInput ? 1 - Math.fround(mix) : 1));
        return {tapgain: G * Math.max(...sums, 0) / Math.max(n, 1), mix, feedback: ctx.state.feedback};
      },
      // Adds one silent tap when no tap reaches one of the channels (TAPDELAY-002).
      extraRows(list, pancalc) {
        const sums = [0, 1].map(c => list.reduce((a, r) => a + Math.abs(r.a * pancalc(r.p)[c]), 0));
        if (sums.every(v => v > 0)) return [];
        return [{t: Math.max(...list.map(r => r.t)) + .001, a: .000001, p: 0}];
      }}],
    argv: ['feedback', '@module:taps', 'tail', 'float'],
    transformCommand(cmd, ctx) {
      const {tapgain, mix} = ctx.module('taps').model().args;
      const i = cmd.argv.indexOf('/taps.txt');
      cmd.argv.splice(i - 1, 0, String(Number(tapgain.toPrecision(12))));   // before feedback
      cmd.argv.splice(i + 1, 0, String(mix));                               // after feedback
      if (ctx.state.float) cmd.argv.unshift(cmd.argv.pop());
      return cmd;
    },
    // A TAPDELAY preset: same tap file; tapgain and mix have no meaning here, the dry level starts at 1.
    importPreset: p => p?.parameters && p.parameters.dry === undefined ? {...p, parameters: {...p.parameters, dry: 1}} : p,
    sourceCheck: (_s, c) => c.source.channels > 2 ? 'CDP requires a mono or stereo source.' : '',
    check(s, c) {
      const m = c.module('taps').model();
      if (m.n && m.mixInput && s.dry > 0 && solveMix(s.dry, m.n) >= .999999) return 'Dry level is too high for CDP’s mix range with ' + m.n + ' taps.';
      return '';
    },
    readout(s, c) {
      const m = c.module('taps').model(), loop = Math.max(...m.sums) * m.G / m.n * Math.abs(m.fb);
      return c.module('taps').summary() + ' · sent to CDP: tapgain ' + fmt6(m.args.tapgain) + ', mix ' + fmt6(m.args.mix) +
        (loop >= 1 ? ' · Warning: with this feedback the echoes do not die away (loop gain ' + fmt6(loop) + ')' : '');
    },
    notes: [{id: 'RTX-TAPDELAY', text: 'RTX page. It sends a normal CDP TAPDELAY command; only tapgain and mix are computed (see the readout and the Render log). Rule: CDP hears a tap at amp × pan gain × G² × (1 − mix) / n and the dry signal at mix × G. The page picks mix and tapgain so that G² × (1 − mix) / n = 1 and mix × G = Dry level. Feedback then multiplies the whole tap pattern by its value on each pass. Presets move between this page and TAPDELAY (same tap file); tapgain and mix are not stored here.'},
      {id: 'TAPDELAY-002', text: 'Handled: when no tap reaches one channel, the page adds a silent tap (amp 0.000001, pan 0) 1 ms after the last tap, so CDP can build both delay lines.'},
      {id: 'TAPDELAY-004/005', text: 'Handled: the page always writes pan values, so the output is stereo. This avoids the left-only dry signal and the unscaled mono tail.'}]
  });
  function fmt6(x) { return String(Number(x.toPrecision(6))); }
})();
