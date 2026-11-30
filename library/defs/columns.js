// COLUMNS · definition for cdp-lib
// CDP: columns infile [outfile] -flag[@] [{threshold|}threshold] [--cCOLCNT]        (tabedit/columns*.c)
// The operations are those listed by "columns -f" and described by "columns -g -l -m -M -R". Left out: the
// operations that read or write several files (-C concatenate, -J join, -S separate, -N and -Nr partition).
// The threshold ({ = less than, } = greater than) applies only to R, a, m, d, P and c.
(function () {
  const S = window.SYSUTILS;
  // [flag, value: '@' required, '[@]' optional, '' none, description, group]
  const OPS = [
    ['a', '@', 'Add @', 'Arithmetic'], ['m', '@', 'Multiply by @', 'Arithmetic'], ['d', '@', 'Divide by @', 'Arithmetic'],
    ['P', '@', 'Raise positive values to the power @', 'Arithmetic'], ['R', '[@]', 'Reciprocals 1/N (with @: @/N)', 'Arithmetic'],
    ['A', '@', 'Approximate to multiples of @', 'Arithmetic'], ['fl', '@', 'Floor: values below @ become @', 'Arithmetic'],
    ['li', '@', 'Limit: values above @ become @', 'Arithmetic'], ['bg', '@', 'Values above @ reduced to bound @', 'Arithmetic'],
    ['bl', '@', 'Values below @ raised to bound @', 'Arithmetic'],
    ['g', '', 'Find the greatest', 'Statistics'], ['l', '', 'Find the least', 'Statistics'], ['t', '', 'Find the total', 'Statistics'],
    ['p', '', 'Find the product', 'Statistics'], ['M', '', 'Find the mean', 'Statistics'], ['c', '', 'Count values', 'Statistics'],
    ['cl', '', 'Count lines', 'Statistics'], ['mg', '@', 'Mark values above @', 'Statistics'], ['ml', '@', 'Mark values below @', 'Statistics'],
    ['i', '', 'Intervals between successive values', 'Intervals'], ['ra', '', 'Ratios between successive values', 'Intervals'],
    ['im', '@', 'Multiply intervals by @', 'Intervals'], ['ia', '@', 'Add @ to intervals', 'Intervals'],
    ['iL', '@', 'Limit intervals to below @', 'Intervals'], ['il', '@', 'Limit intervals to above @', 'Intervals'],
    ['ir', '@', 'Repeat the intervals @ times, from the last entry', 'Intervals'], ['iv', '', 'Intermediate values', 'Intervals'],
    ['sl', '@', 'Change the slope by factor @', 'Intervals'], ['sd', '[@]', 'Sum of absolute differences (@ = overlap)', 'Intervals'],
    ['so', '@', 'Sum minus overlaps (@ = overlap)', 'Intervals'], ['sn', '@', 'Sum @ values at a time', 'Intervals'],
    ['s', '[@]', 'Stack values from 0 (@ = overlap)', 'Intervals'],
    ['o', '', 'Sort into ascending order', 'List'], ['rr', '', 'Reverse the list', 'List'], ['As', '', 'Alphabetic sort', 'List'],
    ['e', '@', 'Eliminate the value @', 'List'], ['ed', '@', 'Eliminate duplicates within @', 'List'], ['ee', '', 'Eliminate even items', 'List'],
    ['eg', '@', 'Eliminate values above @', 'List'], ['el', '@', 'Eliminate values below @', 'List'],
    ['dl', '@', 'Duplicate the list @ times', 'List'], ['dv', '@', 'Duplicate each value @ times', 'List'],
    ['sk', '@', 'Take 1 value, skip @', 'List'], ['sK', '@', 'Take @ values, skip 1', 'List'],
    ['G', '@', 'Regroup: every @th item from the first, then from the second …', 'List'], ['F', '@', 'Format in @ columns', 'List'],
    ['cc', '', 'Columnate', 'List'], ['I', '', 'Interleave: columns to one list', 'List'],
    ['E', '[@]', 'Values end to end in 2 columns (@ = overshoot)', 'List'],
    ['v', '[@]', 'Rank by number of occurrences (within ±@)', 'List'],
    ['Mh', '', 'MIDI to Hz', 'Pitch'], ['hM', '', 'Hz to MIDI', 'Pitch'], ['Mt', '', 'MIDI to note names', 'Pitch'],
    ['tM', '', 'Note names to MIDI', 'Pitch'], ['th', '', 'Note names to Hz', 'Pitch'], ['Ir', '', 'Intervals (semitones) to frequency ratios', 'Pitch'],
    ['q', '@', 'Quantise over @', 'Pitch'], ['iM', '', 'Invert the motif (MIDI)', 'Pitch'], ['ih', '', 'Invert the motif (Hz)', 'Pitch'],
    ['rm', '@', 'Rotate the motif by @', 'Pitch'], ['Mm', '@', 'Major to minor (MIDI), key @', 'Pitch'], ['mM', '@', 'Minor to major (MIDI), key @', 'Pitch'],
    ['TM', '[@]', 'Temper MIDI data (@: notes per octave)', 'Pitch'], ['Th', '[@]', 'Temper Hz data (@: notes per octave)', 'Pitch'],
    ['do', '@', 'Duplicate the values at @ octaves (MIDI)', 'Pitch'], ['dO', '@', 'Duplicate the values at @ octaves (Hz)', 'Pitch'],
    ['Mr', '[@]', 'Avoid MIDI pitch-class repeats (within @ notes)', 'Pitch'], ['fr', '[@]', 'Avoid frequency pitch-class repeats (within @ notes)', 'Pitch'],
    ['V', '@', 'Rank frequencies by occurrence (@ semitones = equal)', 'Pitch'], ['H', '@', 'Generate @ harmonics', 'Pitch'],
    ['Hr', '@', 'Generate @ subharmonics', 'Pitch'], ['Hg', '[@]', 'Group frequencies as harmonics (@ = tolerance, semitones)', 'Pitch'],
    ['B', '', 'Plain Bob: 8 bells', 'Pitch'],
    ['DB', '', 'dB to gain', 'Level and time'], ['db', '', 'Gain to dB', 'Level and time'], ['st', '@', 'Sample count to time (@ = sample rate)', 'Level and time'],
    ['Tc', '@', 'Times from crotchet counts, tempo @', 'Level and time'], ['Tl', '@', 'Times from crotchet lengths, tempo @', 'Level and time'],
    ['td', '@', 'Start times for a density of @ sounds, from durations', 'Level and time'],
    ['At', '@', 'Accelerating time sequence, total duration @ (from 2 or 3 values)', 'Generate'],
    ['Ad', '@', 'Accelerating durations, total duration @ (from 2 values)', 'Generate'],
    ['D', '@', '@ equal divisions between 2 values', 'Generate'], ['L', '@', '@ log-equal divisions between 2 values', 'Generate'],
    ['Q', '@', '@ quadratic steps between 2 values (3rd = curvature)', 'Generate'], ['i=', '@', 'Equal intervals of @ between 2 values', 'Generate'],
    ['ic', '@', 'Create @ intervals of the size in the file', 'Generate'],
    ['Ro', '[@]', 'Randomise the order (again @ times)', 'Random'], ['Ra', '@', 'Add a random value within ±@', 'Random'],
    ['RA', '@', 'Add a random value between 0 and @', 'Random'], ['Rm', '@', 'Multiply by a random value between 0 and @', 'Random'],
    ['Rs', '@', 'Random scatter (@ = 0–1) of ascending values', 'Random'], ['Re', '@', 'Eliminate @ items at random', 'Random'],
    ['Rc', '@', 'Chop @ into random chunks (min and max lengths in the file)', 'Random'],
    ['Rg', '', 'Random 0s and 1s (count in the file)', 'Random'], ['Rv', '@', '@ random values (min and max in the file)', 'Random']];
  const THRESHOLD = ['R', 'a', 'm', 'd', 'P', 'c'];
  const op = s => OPS[s.op] || OPS[0];
  const num = v => String(Math.round(v * 1e6) / 1e6);
  S.define('columns', {
    intro: 'Arithmetic, list editing, pitch conversion and generation on a column of numbers in a text file. Choose one operation; @ is its value. Random operations (R…) differ on each render.',
    modules: [S.input('infile', '/in.txt', 'infile: numbers (one column, or several with --c)', '60\n62\n64\n65\n67\n')],
    outputPath: () => '/out.txt',
    params: [
      {id: 'op', native: 'flag', type: 'choice', desc: 'Operation', options: OPS.map(([f, v, d, g]) => g + ' · ' + d + ' (-' + f + (v === '@' ? '@' : v) + ')'),
        init: 0, value: s => '-' + op(s)[0] + (op(s)[1] === '@' || (op(s)[1] === '[@]' && s.useVal) ? num(s.val) : '')},
      {id: 'useVal', native: '@', type: 'switch', desc: 'Give the optional value @', activeWhen: s => op(s)[1] === '[@]'},
      {id: 'val', native: '@', type: 'number', desc: 'Value @ of the operation', range: [-1e9, 1e9], rangeText: 'any number; the operation sets its own limits', init: 1,
        activeWhen: s => op(s)[1] === '@' || (op(s)[1] === '[@]' && s.useVal), omitWhen: () => true},
      {id: 'thr', native: 'threshold', type: 'choice', desc: 'Apply only to values', options: ['All values', 'Below the threshold ({)', 'Above the threshold (})'], init: 0,
        activeWhen: s => THRESHOLD.includes(op(s)[0]), value: s => (s.thr === 1 ? '{' : '}') + num(s.thv), omitWhen: s => !s.thr},
      {id: 'thv', native: 'threshold', type: 'number', desc: 'Threshold', range: [-1e9, 1e9], rangeText: 'any number', init: 0,
        activeWhen: s => THRESHOLD.includes(op(s)[0]) && s.thr > 0, omitWhen: () => true},
      {id: 'col', native: 'COLCNT', flag: '--c', type: 'integer', desc: 'Column of multicolumn data to process', range: [0, 64], rangeText: '0 = flag left out', init: 0, omitWhen: s => !s.col}],
    argv: ['@module:infile', '@out', 'op', 'useVal', 'val', 'thr', 'thv', 'col'],
    notes: [...S.NOTES,
      S.note('COLUMNS-001', 'Documentation. The page leaves out the operations that read or write several files (-C, -J, -S, -N, -Nr). Not every operation accepts multicolumn data (--c).'),
      S.note('COLUMNS-002', 'Single results (greatest, total, count …) are written to the output file as one line; without an output file CDP prints them.')]
  });
})();
