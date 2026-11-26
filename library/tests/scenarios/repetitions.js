// The single-file REPETITIONS has nodePreset()/restore() and command(); onsets and level live in its preset parameters.
const ons = list => list.map((t, i) => ({id: 'onset-' + (i + 1), timeSeconds: t}));
module.exports = {
  wavs: ['mono-a.wav'],
  old: {
    apply: `const p = nodePreset(); p.reference.seconds = source.d;
      p.parameters.onsets = sc.onsets.map((t, i) => ({id: 'onset-' + (i + 1), timeSeconds: t}));
      if (sc.level) p.parameters.level = sc.level;
      if (sc.span) p.editor.span = sc.span;
      restore(p); return nodePreset();`,
    problem: `return validation().errors[0] || '';`,
    command: true,
    result: 'result'
  },
  cases: [
    {name: 'three onsets, level 1', onsets: [0, 1.5, 2.25]},
    {name: 'fixed level 0.6, overlapping copies', onsets: [0, .3, .7, 3], level: {curve: false, value: .6, points: [], distribution: null}},
    {name: 'level envelope on the source', onsets: [0, 1, 2.5], level: {curve: true, value: 1, points: [{t: 0, v: 1}, {t: .5, v: .2}, {t: 1.5, v: .8}], distribution: null}},
    {name: 'exponential envelope', onsets: [.2, 2], level: {curve: true, value: 1, points: [{t: 0, v: .05}, {t: 1.8, v: 1}], distribution: {kind: 'exp', lo: 0, hi: 1, k: 9}}},
    {name: 'stereo, onsets beyond span', wavs: ['stereo.wav'], onsets: [0, 4.5, 6], span: 4}
  ]
};
