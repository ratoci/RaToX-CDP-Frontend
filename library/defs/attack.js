// ENVEL ATTACK, dev/env/ap_envel.c and tklib1.c.
(() => {
  const {define, number, shape} = ENVEL;
  define('attack', {
    intro: 'Emphasise a detected or chosen attack with a rise and decay around it.',
    modes: [{label: 'First crossing of the gate'}, {label: 'Peak near the chosen time (±200 ms)'}, {label: 'Exact chosen time'}, {label: 'Peak of the whole source'}],
    params: [
      number('gate', 'gate', 'First threshold crossing', [0, 1], .2, {modes: [1]}),
      number('time', 'time', 'Attack position', [0, d => d - .005], d => Math.min(.5, d * .5), {unit: 's', rangeText: '0 to source duration minus 5 ms', modes: [2, 3]}),
      number('gain', 'gain', 'Attack gain', [1, 32767], 2, {common: 'gain'}),
      number('onset', 'onset', 'Onset length', [5, 32767], 50, {unit: 'ms'}),
      number('decay', 'decay', 'Decay length', [5, d => d * 1000 - 5], d => Math.min(200, Math.max(5, d * 1000 - 5)), {unit: 'ms', rangeText: '5 ms to source duration minus 5 ms'}),
      shape('envtype', '-t envtype', 'Envelope slope', {args: ['-t0', '-t1']})
    ],
    argv: ['gate', 'time', 'gain', 'onset', 'decay', 'envtype']
  });
})();
