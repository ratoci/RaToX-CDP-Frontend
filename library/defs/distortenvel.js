// DISTORT ENVEL · definition for cdp-lib
// CDP: distort envel 1-2 infile outfile         cyclecnt [-ttroughing] [-eexponent]
//      distort envel 3   infile outfile         cyclecnt troughing     [-eexponent]
//      distort envel 4   infile outfile envfile cyclecnt
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: cyclecnt "I", troughing and exponent "D";
// get_envfile_data in distort/ap_distort.c reads the envfile) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortenvel', ...DISTORT_CMD('distort', 'envel'), title: 'DISTORT ENVEL', processId: 'cdp.distort.envel',
    paths: D.paths('ENVEL', 'distort envel'), manual: 'distortenvel', dataPanel: true, timeline: D.timeline,
    intro: 'An envelope is placed over each group of cyclecnt wavecycles. Small groups change the timbre, larger groups give a granular or tremolo-like pattern that follows the irregular lengths of the wavecycles.',
    modes: [{label: 'Rising envelope'}, {label: 'Falling envelope'}, {label: 'Troughed envelope'}, {label: 'User-defined envelope'}],
    params: [
      D.count('cyclecnt', 'cyclecnt', 'Wavecycles under one envelope', 1, 1000, 4),
      {id: 'useTrof', type: 'switch', regroup: true, label: 'Set the trough depth (-t on/off; off = CDP default 0)', modes: [1, 2]},
      {id: 'trof', native: 'troughing', flag: m => m === 3 ? '' : '-t', type: 'curve', desc: 'Trough depth', range: [0, 1], rangeText: '0 = deepest trough, 1 = none', init: 0,
        modes: [1, 2, 3], activeWhen: (s, c) => c.mode === 3 || s.useTrof},
      {id: 'useExp', type: 'switch', regroup: true, label: 'Shape the rise or decay with an exponent (-e on/off; off = linear)', modes: [1, 2, 3]},
      {id: 'expon', native: 'exponent', flag: '-e', type: 'curve', desc: 'Exponent of the rise or decay', range: [.02, 50], rangeText: '0.02–50, < 1 starts fast, > 1 starts slowly', init: 1, view: [.02, 4],
        modes: [1, 2, 3], activeWhen: s => s.useExp}
    ],
    modules: [{use: 'textFile', modes: [4], file: '/envfile.txt', label: 'User envelope (envfile: time value pairs, value 0–1; times in any unit, stretched to each group)', init: '0 0\n1 1\n2 0\n'}],
    argv: m => m === 4 ? ['@module:textFile', 'cyclecnt'] : ['cyclecnt', 'trof', 'expon'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-004', text: 'Documentation. The manual writes the mode 1–2 options without brackets; both -t and -e are optional. The usage text spells the exponent as “If OMMITED envelope rise/decay is linear”: without -e CDP uses its linear envelope code.'}
    ]
  });
})();
