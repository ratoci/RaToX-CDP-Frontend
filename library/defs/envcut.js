// ENVCUT · definition for cdp-lib
// CDP: envcut envcut 1 infile generic_outfilename envlen attack exp [-climit]
//      envcut envcut 2 infile generic_outfilename envlen step attack exp [-climit]
// Ranges (standnew/envcut.c, "D0DD" / "DDDD"): envlen and step 0.001 s–source duration (duration/4); attack 0.5 ms–half the
// source duration (1); exp 0.02–50 (1); -c 0–96 (40). Mono input. Outputs <name>0, <name>1 …
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'envcut', ...SFEDIT_CMD('envcut', 'envcut'), title: 'ENVCUT', processId: 'cdp.envcut.envcut',
    paths: S.paths('ENVCUT', 'envcut envcut'), manual: 'envcut', dataPanel: true, timeline: {sourceClock: true},
    outputPath: () => '/out', outPattern: '^out\\d+\\.wav$',
    intro: 'Cuts a sound into segments of length envlen, each with a short attack and a falling envelope, and writes each segment as its own file. In mode 2 a new segment starts every step seconds.',
    modes: [{label: 'Adjacent segments'}, {label: 'Segments every step seconds'}],
    params: [
      {id: 'envlen', native: 'envlen', type: 'curve', desc: 'Segment length', unit: 's', range: [.001, d => d], rangeText: '0.001 s to source duration', init: d => Math.round(d / 4 * 1000) / 1000},
      {id: 'step', native: 'step', type: 'curve', desc: 'Time from one segment start to the next', unit: 's', range: [.001, d => d], rangeText: '0.001 s to source duration', init: d => Math.round(d / 4 * 1000) / 1000, modes: [2]},
      {id: 'attack', native: 'attack', type: 'curve', desc: 'Attack', unit: 'ms', range: [.5, d => d / 2 * 1000], rangeText: '0.5 ms to half the source duration; less than half the segment', init: 20},
      {id: 'exp', native: 'exp', type: 'curve', desc: 'Decay shape', range: [.02, 50], rangeText: '0.02–50, 1 = linear, > 1 faster decay', init: 1, view: [.02, 4]},
      {id: 'limit', native: 'limit', flag: '-c', type: 'number', desc: 'Quietest segment kept', unit: 'dB below full scale', range: [0, 96], rangeText: '0–96 (70 = −70 dB)', note: 'CDP default 40', init: 40, omitWhen: s => s.limit === 40}],
    modules: [{use: 'numberedWavs', label: 'Segment'}],
    sourceCheck: S.mono,
    argv: m => m === 1 ? ['envlen', 'attack', 'exp', 'limit'] : ['envlen', 'step', 'attack', 'exp', 'limit'],
    notes: [S.note('ENVCUT-001', 'Documentation. The usage text CDP prints gives the order attack envlen exp; CDP reads envlen first, as the manual says. The page uses the order CDP reads.'),
      S.note('ENVCUT-002', 'Outputs. CDP numbers the files from 0 (out0.wav, out1.wav …). Segments quieter than the limit are not written.')]
  });
})();
