// SCRAMBLE (waveset scramble) · definition for cdp-lib
// CDP: scramble scramble 1-2   infile outfile dur  seed [-ccnt] [-ttrns] [-aatten]
//      scramble scramble 3-4   infile outfile      seed [-ccnt] [-ttrns] [-aatten]
//      scramble scramble 5-8   infile outfile cuts seed [-ccnt] [-ttrns] [-aatten]
//      scramble scramble 9-10  infile outfile      seed [-ccnt] [-ttrns] [-aatten]
//      scramble scramble 11-14 infile outfile cuts seed [-ccnt] [-ttrns] [-aatten]
// Ranges from the CDP8 source (dev/science/scramble.c: dur 1–7200 s, seed 0–256, -c "i" 1–256, -t and -a "D") and checked with cdp-wasm 0.7.0.
// Not EXTEND SCRAMBLE (Scramble.html, extend scramble), which is a different program; hence the file name WavesetScramble.html.
(function () {
  const D = window.DISTORT_COMMON;
  const cutModes = [5, 6, 7, 8, 11, 12, 13, 14];
  const order = ['in random order', 'in permuted random order (all used before any is reused)', 'by increasing size (falling pitch)', 'by decreasing size (rising pitch)',
    'by increasing size, in each segment', 'by decreasing size, in each segment', 'by increasing then decreasing size', 'by decreasing then increasing size',
    'by increasing level', 'by decreasing level', 'by increasing level, in each segment', 'by decreasing level, in each segment',
    'by increasing then decreasing level', 'by decreasing then increasing level'];
  CDP.process({
    key: 'wavesetscramble', ...DISTORT_CMD('scramble', 'scramble'), title: 'SCRAMBLE (WAVESETS)', processId: 'cdp.scramble.scramble',
    paths: D.paths('SCRAMBLE', 'scramble scramble'), manual: 'wavesetscramble', dataPanel: true,
    intro: 'The wavesets (or groups of cnt wavesets) of the source are put back together in a new order: at random, or sorted by size or level, over the whole file or within each segment between the cuts. Each waveset can also be transposed and attenuated at random.',
    modes: order.map(o => ({label: 'Reassemble ' + o})),
    timeline: {native: 'dur', desc: 'Output duration', unit: 's', range: [1, 7200], init: d => Math.max(1, d),
      label: m => m <= 2 ? 'Output duration (dur, 1–7200 s)' : 'Curve span (output time, s)'},
    params: [
      {id: 'seed', native: 'seed', type: 'integer', desc: 'Random seed', range: [0, 256], note: 'same seed and settings give the same output', init: 1, common: 'seed'},
      {id: 'cnt', native: 'cnt', flag: '-c', type: 'integer', desc: 'Wavesets per group', range: [1, 256], init: 1, omitWhen: s => s.cnt === 1},
      {id: 'trns', native: 'trns', flag: '-t', type: 'curve', desc: 'Range of random transposition', unit: 'semitones', range: [0, 12], init: 0, view: [0, 12]},
      {id: 'atten', native: 'atten', flag: '-a', type: 'curve', desc: 'Range of random attenuation', range: [0, 1], rangeText: '0–1', init: 0}
    ],
    modules: [{use: 'sourceCuts', modes: cutModes, file: '/cuts.txt', gap: .001, label: 'Segment cuts (cuts: rising times in the source; each segment is processed separately)'}],
    argv: m => [...(m <= 2 ? ['@duration'] : []), ...(cutModes.includes(m) ? ['@module:sourceCuts'] : []), 'seed', 'cnt', 'trns', 'atten'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-018', text: 'trns and atten are read at output time (usage: “can vary through (output) time”). In modes 1 and 2 the output duration is dur; in the other modes the output has about the length of the source, and the curve span field only sets the length of the curve timeline.'}
    ]
  });
})();
