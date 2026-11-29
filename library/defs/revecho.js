// MODIFY REVECHO · definition for cdp-lib
// CDP: modify revecho 1 infl outfl delay mix feedback tail [-pprescale] [-i]
//      modify revecho 2 infl outfl delay mix feedback lfomod lfofreq lfophase lfodelay tail [-pprescale] [-sseed]
//      modify revecho 3 infl outfl [-ggain] [-rroll_off] [-ssize] [-ecount] [-n]
// Argument types (cdp2k/parstruct.c): mode 1 "dDDd" (mix and feedback may vary in time), mode 2 all fixed numbers,
// -s seed integer; mode 3 -g -r -s "d", -e "i". Ranges and defaults: cdp2k/tklib1.c (MOD_REVECHO).
(function () {
  const D = window.MODIFY_COMMON;
  const n = (id, native, desc, range, init, extra = {}) => ({id, native, type: 'number', desc, range, init, ...extra});
  CDP.process({
    key: 'revecho', ...MODIFY_CMD('modify', 'revecho'), title: 'REVECHO', processId: 'cdp.modify.revecho',
    paths: D.paths('REVECHO', 'modify revecho'), manual: 'revecho', output: '-f', dataPanel: true, timeline: D.timeline,
    intro: 'A delay line with feedback, mixed with the dry sound. Short delays with feedback resonate at the pitch of the delay; mode 2 sweeps the delay time with a low-frequency oscillator (flanging and chorus); mode 3 adds the echoes of a large hall.',
    modes: [{label: 'Delay with feedback (STANDARD DELAY)'}, {label: 'Delay varied by an oscillator (VARYING DELAY)'}, {label: 'Stadium echoes (STADIUM ECHO)'}],
    params: [
      n('delay', 'delay', 'Delay time', [(_d, r) => 1000 / r, 10000], 20, {unit: 'ms', rangeText: '1 sample–10000 ms', modes: [1, 2]}),
      {id: 'mix', native: 'mix', type: 'curve', desc: 'Delayed signal in the mix', range: [0, 1], rangeText: '0–1, 0 = dry only', init: .5, modes: [1]},
      {id: 'feedback', native: 'feedback', type: 'curve', desc: 'Feedback', range: [-1, 1], rangeText: '−1 to 1', init: 0, modes: [1]},
      n('mix2', 'mix', 'Delayed signal in the mix', [0, 1], .5, {rangeText: '0–1, 0 = dry only', modes: [2]}),
      n('feedback2', 'feedback', 'Feedback', [-1, 1], 0, {rangeText: '−1 to 1', modes: [2]}),
      n('lfomod', 'lfomod', 'Depth of the delay sweep', [0, 1], 0, {modes: [2]}),
      n('lfofreq', 'lfofreq', 'Sweep frequency', [-50, 50], 0, {unit: 'Hz', rangeText: '−50 to 50 Hz, negative = random oscillation', modes: [2]}),
      n('lfophase', 'lfophase', 'Start phase of the sweep', [0, 1], 0, {rangeText: '0–1 (one cycle)', modes: [2]}),
      n('lfodelay', 'lfodelay', 'Time before the sweep begins', [0, d => d], 0, {unit: 's', rangeText: '0–source duration', modes: [2]}),
      n('tail', 'tail', 'Time allowed for the echoes to decay', [0, 30], 0, {unit: 's', rangeText: '0–30 s', modes: [1, 2]}),
      n('prescale', 'prescale', 'Input level', [1 / 32767, 1], 1, {flag: '-p', rangeText: '1/32767–1', modes: [1, 2]}),
      {id: 'invert', flag: '-i', type: 'switch', desc: 'Invert the dry signal, for phasing (-i)', modes: [1]},
      n('gain', 'gain', 'Input gain', [1 / 32767, 1], .645654, {flag: '-g', rangeText: '1/32767–1', modes: [3]}),
      n('rolloff', 'roll_off', 'Loss of level across the stadium', [1 / 32767, 1], 1, {flag: '-r', rangeText: '1/32767–1', modes: [3]}),
      n('size', 'size', 'Multiplier of the average time between echoes (0.1 s)', [(_d, r) => .2 / r, 100], 1, {flag: '-s', rangeText: '0.2/sample rate–100', modes: [3]}),
      {id: 'count', native: 'count', flag: '-e', type: 'integer', desc: 'Number of echoes', range: [2, 1000], init: 23, modes: [3]},
      {id: 'normalise', flag: '-n', type: 'switch', desc: 'Normalise the output, preventing overload (-n)', modes: [3]},
      {id: 'seed', native: 'seed', flag: '-s', type: 'integer', desc: 'Random seed', range: [0, 256], rangeText: '0–256, nonzero = repeatable random oscillation', init: 0, modes: [2], common: 'seed'}
    ],
    argv: m => m === 1 ? ['delay', 'mix', 'feedback', 'tail', 'prescale', 'invert']
      : m === 2 ? ['delay', 'mix2', 'feedback2', 'lfomod', 'lfofreq', 'lfophase', 'lfodelay', 'tail', 'prescale', 'seed']
      : ['gain', 'rolloff', 'size', 'count', 'normalise'],
    notes: [
      D.note('REVECHO-001', 'Documentation. The usage text gives 1000 as the default number of stadium echoes (-e); CDP8 uses 23 (REASONABLE_ECHOCNT) and accepts 2–1000.')
    ]
  });
})();
