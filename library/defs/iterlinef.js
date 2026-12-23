// ITERLINEF · definition for cdp-lib
// CDP: iterlinef iterlinef 1-2 infile1 … infile25 outfile tdata outduration delay rand pshift ampcut gain seed [-n]
//      25 inputs, one per semitone from −12 to +12. Mode 1 interpolates the transposition line; mode 2 takes the nearest breakpoint.
// RTX IterlineF uses the same definition with opts.rtx: the set is generated from one source (MODIFY SPEED 2).
window.CDP_DEFS = window.CDP_DEFS || {};
const ITERLINEF_NOTES = rtx => "<summary>Engine notes · iterlinef.c behaviour not in the manual</summary><ul>" + (rtx ? "<li>RTX IterlineF is not a CDP process. It runs CDP MODIFY SPEED mode 2 25 times (−12 to +12 semitones, 32-bit float output) on the loaded sound, then ITERLINEF on those 25 files. The commands are listed under the transposition set.</li>" : '') + "\n<li>Each iteration plays the file nearest to the line value (rounded to the semitone: −12 → file 1, 0 → file 13, +12 → file 25) and transposes it by the remainder plus the random pshift, by changing its playback speed. Each iteration's length changes with that speed.</li>\n<li>The line must stay within −12 to +12 semitones. Mode 2 uses the breakpoint nearest in time, so steps fall halfway between breakpoints unless you use the monophonic roll.</li>\n<li>Engine fault: the first iteration does not play at the line's starting pitch. CDP renders in two passes and does not reset the transposition between them, so the first iteration takes the line value of the last iteration. For example, a line from −12 to +12 starts with a note near the top instead of the bottom. ITERLINE has the same fault.</li>\n<li>outduration must be at least the length of file 1. The output runs past it by the length of the last iteration.</li>\n<li>CDP takes the smallest peak of the 25 files as the input level. A silent file stops the render, and -n normalises to that smallest peak.</li>\n<li>The printed usage shows one input and lettered options. The engine requires 25 inputs and positional delay, rand, pshift, ampcut, gain and seed. The editor writes that form.</li>\n<li>Output is 16-bit, as with ITERLINE.</li>\n</ul>";
// One definition for ITERLINEF and RTX ITERLINEF. The RTX page first makes the 25 transposed files from one source
// with MODIFY SPEED.
CDP_DEFS.iterlinef = (opts = {}) => ({
  key: 'iterlinef', program: 'iterlinef', argv0: 'iterlinef', title: opts.rtx ? 'RTX ITERLINEF' : 'ITERLINEF', processId: 'cdp.iterlinef.iterlinef',
  paths: opts.rtx ? {group: 'RTX Processes', cdp: 'Time domain › Iteration · CDP MODIFY SPEED 2, then ITERLINEF', commandHTML: '<code>modify speed 2</code> × 25 · <code>iterlinef iterlinef</code>'}
    : {cdp: 'Time domain › EXTEND › ITERLINEF', soundshaper: 'Soundfile › EXTEND/SEGMENT › ITERLINEF', command: 'iterlinef iterlinef'},
  manual: 'iterlinef', engine: ['iterlinef'], rollStyle: 'frame-step',
  intro: opts.rtx ? 'Each iteration plays the varispeed transposition nearest to the line, so lower notes are longer and higher notes shorter, as with tape. The remaining fraction of a semitone is corrected by resampling. Mode 1 interpolates the line. Mode 2 uses the breakpoint nearest in time. Monophonic roll places changes at the drawn boundaries in either mode.' :
    'Each iteration plays the file of the set nearest to the transposition line, then corrects the remaining fraction of a semitone by resampling. Mode 1 interpolates the line. Mode 2 uses the breakpoint nearest in time. Monophonic roll places changes at the drawn boundaries in either mode.',
  modes: [{label: 'Interpolated transposition'}, {label: 'Nearest breakpoint'}],
  timeline: {native: 'outduration', desc: 'Output duration', unit: 's', range: [0, 32767], rangeText: 'length of file 1 to 32767 s', init: d => Math.min(32767, 2 * d)},
  params: [
    {id: 'gain', native: 'gain', type: 'number', desc: 'Overall gain', range: [0, 1], note: '0 = automatic', init: 0, common: 'gain'},
    {id: 'seed', native: 'seed', type: 'integer', desc: 'Random seed', range: [0, 32767], note: '0 = different every run', init: 0, common: 'seed'},
    {id: 'normalise', flag: '-n', type: 'switch', desc: 'Match input peak', note: 'positive seed required'},
    {id: 'pitch', native: 'tdata', type: 'curve', desc: 'Transposition from file 13', unit: 'st', range: [-12, 12], init: 0, pitch: 'st', alwaysFile: true, startAsCurve: true, nearestModes: [2]},
    {id: 'spacing', native: 'delay', type: 'curve', desc: 'Iteration delay', unit: 's', range: [.000002, 100], init: d => Math.min(100, Math.max(.000002, d)),
      view: d => [.000002, Math.min(100, Math.max(1, 2 * d))],
      laneCheck: (v, c) => v.some(x => Math.round(x * c.rate) < 1) ? 'Delay must advance by at least one sample frame.' : ''},
    {id: 'scatter', native: 'rand', type: 'curve', desc: 'Delay variation', range: [0, 1], init: 0},
    {id: 'pitchScatter', native: 'pshift', type: 'curve', desc: 'Pitch variation', unit: 'st', range: [0, 12], init: 0},
    {id: 'ampCut', native: 'ampcut', type: 'curve', desc: 'Amplitude reduction', range: [0, 1], init: 0}
  ],
  groups: {musical: {'Transposition and pitch variation': ['pitch', 'pitchScatter'], 'Iteration timing': ['spacing', 'scatter'], 'Level': ['ampCut']}},
  argv: ['pitch', '@duration', 'spacing', 'scatter', 'pitchScatter', 'ampCut', 'gain', 'seed', 'normalise'],
  modules: [{use: 'transpositionSet', generate: !!opts.rtx}], notesHTML: ITERLINEF_NOTES(!!opts.rtx),
  check: (s, c) => c.bank[0] && c.duration < c.bank[0].d ? 'Output duration must be at least the length of file 1' + (opts.rtx ? ', the −12 transposition' : '') + ' (' + CDP.util.seconds(c.bank[0].d) + ').' : s.normalise && !s.seed ? 'Choose a positive seed to use normalisation.' : ''
});
