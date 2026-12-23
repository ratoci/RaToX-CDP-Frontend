// ENVSPEAK · definition for cdp-lib
// CDP: envspeak envspeak 1-12 infile outfile wsize splice [offset ...]       (syllables found from the envelope)
//      envspeak envspeak 13-24 infile outfile cutsfile splice [offset ...]   (the same operations on a cut list)
//      envspeak envspeak 25 infile outfile timesfile                          (remove silent gaps)
//      Output takes the -f prefix; modes 10 and 22 write one file per syllable.
// The page loads defs/envspeak-faults.js (ENVSPEAK_FAULTS) before this file: the CDP page shows what the engine
// plays. RTX EnvSpeak uses the same definition without the fault layer.
window.CDP_DEFS = window.CDP_DEFS || {};
// One definition for ENVSPEAK and RTX ENVSPEAK; opts holds what differs.
CDP_DEFS.envspeak = function (opts = {}) {
  const base = m => m > 12 && m < 25 ? m - 12 : m;
  const ops = ['Repeat each syllable', 'Forwards then backwards', 'Attenuate N in every N+1', 'Attenuate all but N in every N+1', 'Repeat, shrinking from the end', 'Repeat, shrinking from the start', 'Repeat one fraction of each syllable', 'Repeat, each shorter, cutting the end', 'Repeat, each shorter, cutting the start', 'Extract each syllable to a file', 'Shuffle syllable order', 'Reverse order in groups'];
  const range = (a, b) => Array.from({length: b - a + 1}, (_, i) => a + i);
  const lanes = {repet: [1, 5, 6, 8, 9], div: [7], which: [7], nwise: [12], rand: [1, 5, 6, 7, 8, 9], ratio: [8, 9]};
  const lane = (id, native, desc, init, lo, hi, extra = {}) => ({id, native, type: 'curve', desc, init, range: [lo, hi], activeWhen: (s, c) => c.mode !== 25 && lanes[id].includes(base(c.mode)), ...extra});
  return {
    key: 'envspeak', program: 'envspeak', argv0: 'envspeak', title: opts.title || 'ENVSPEAK', processId: 'cdp.envspeak.envspeak',
    paths: opts.paths || {cdp: 'Time domain › EXTEND › ENVSPEAK', soundshaper: 'Soundfile › EXTEND/SEGMENT › ENVSPEAK', command: 'envspeak envspeak'},
    manual: 'envspeak', engine: ['envspeak'], output: '-f', onlyModes: opts.onlyModes,
    workerCode: opts.rtx?.workerCode, downloadSuffix: opts.downloadSuffix,
    intro: opts.intro || 'ENVSPEAK cuts the source into syllables and processes each one. Modes 1–12 find the syllables from the envelope; modes 13–24 do the same operations on cuts you place; mode 25 closes silent gaps. The waveform shows the syllables CDP will use. CDP takes one curve value per syllable, read at the end of the syllable (ratio: at its start). With the grid set to Syllables, points snap to those times, and the bars in each lane show the value every syllable receives.',
    modes: [...ops.map(l => ({label: l + ' · envelope'})), ...ops.map(l => ({label: l + ' · cut list'})), {label: 'Remove silent gaps'}],
    firstMode: opts.firstMode || opts.onlyModes?.[0],
    timeline: {sourceClock: true, snap: true},
    fitExempt: m => m === 25,
    params: [
      {id: 'wsize', native: 'wsize', type: 'integer', desc: 'Envelope window', unit: 'ms', range: [5, 1000], note: 'whole ms', init: 50, modes: range(1, 12)},
      {id: 'splice', native: 'splice', type: 'integer', desc: 'Splice', unit: 'ms', range: [2, 100], note: 'whole ms', init: 15, modes: range(1, 24), common: 'splice'},
      {id: 'offset', native: 'offset', type: 'integer', desc: 'Syllables left unchanged at the start', range: [0, 100], init: 0, modes: [...range(1, 9), ...range(13, 21)]},
      {id: 'attencnt', native: 'attencnt', type: 'integer', desc: 'Group size', range: [1, 100], note: 'N in every N+1', init: 1, modes: [3, 4, 15, 16]},
      {id: 'dbatten', native: 'dbatten', type: 'number', desc: 'Attenuation', unit: 'dB', range: [-96, 0], init: -12, modes: [3, 4, 15, 16]},
      {id: 'seed', native: 'seed', type: 'integer', desc: 'Random seed', range: [0, 64], note: 'also checked as offset', init: 0, modes: [11, 23], common: 'seed'},
      {id: 'z', flag: '-z', type: 'switch', desc: 'Repeated fractions keep their length', modes: [7, 19]},
      lane('repet', 'repet', 'Repetitions', 2, 1, 100, {unit: '×', rangeText: '1–100', integer: true}),
      lane('div', 'div', 'Divisions', 3, 1, 100, {integer: true}),
      lane('which', 'which', 'Fraction to repeat', 1, 1, 100, {rangeText: '1–div', integer: true}),
      lane('nwise', 'Nwise', 'Group size for reversal', 2, 1, 100, {integer: true}),
      lane('rand', 'rand', 'Length variation', 0, 0, 1),
      lane('ratio', 'ratio', 'Shortening ratio', .5, .1, 1)
    ],
    groups: {musical: {'Repetition': ['repet', 'div', 'which', 'nwise'], 'Length': ['rand', 'ratio']}},
    modules: [{use: 'syllables', faults: opts.faults, rtx: opts.rtx}],
    argv: m => {
      if (m === 25) return ['@module:syllables'];
      const b = base(m), head = [m > 12 ? '@module:syllables' : 'wsize', 'splice'];
      if (b === 10) return head;
      if (b === 11) return [...head, 'seed'];
      if (b === 12) return [...head, 'nwise'];
      if (b === 2) return [...head, 'offset'];
      if (b === 3 || b === 4) return [...head, 'offset', 'attencnt', 'dbatten'];
      if (b === 7) return [...head, 'offset', 'div', 'rand', 'which', 'z'];
      if (b === 8 || b === 9) return [...head, 'offset', 'repet', 'rand', 'ratio'];
      return [...head, 'offset', 'repet', 'rand'];
    },
    notesHTML: opts.notesHTML
  };
};
