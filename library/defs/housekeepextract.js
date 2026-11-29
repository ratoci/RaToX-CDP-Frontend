(() => {
  const {define, modes, field, integer, toggle, wavSet, text} = HOUSEKEEP;
  const cuts = [1, 6];
  const gate = (id, label, flag, extra = {}) => field(id, id, label, [0, 1], 0, {flag, unit: 'linear', ...extra});
  const switchFlag = (id, flag, label) => toggle(id, flag, label, {modes: [3]});
  const args = ['gate', 'endgate', 'threshold', 'backtrack', 'initial', 'minsize', 'gatewindow'];
  define('housekeepextract', {
    process: 'extract', title: 'HOUSEKEEP EXTRACT',
    modes: modes('Extract significant events', 'Preview the analysis envelope', 'Top and tail', 'Shift DC offset', 'Modify by hand (retired)', 'Write onset times'),
    intro: mode => [
      'Gate the sector envelope and write a separate WAV for every accepted event.',
      'Read the sector peak envelope as a short soundfile. Use its values to choose a gate for modes 1 and 6.',
      'Trim low-level signal at the beginning and end. Either boundary can be kept.',
      'Offset each sample by the chosen amount. CDP reduces the level if necessary to avoid clipping.',
      'The native executable retains this mode number and rejects the sample-value file before processing.',
      'Detect significant events and write their onset times in seconds.'
    ][mode - 1],
    modules: [
      {use: 'housekeepSplitSource', modes: [1]},
      ...wavSet('Audition extracted event', [1]),
      text('sampleValues', '/values.txt', 'Sample values (valsfile, sample-number and sample-value pairs, retired mode)', {modes: [5]}),
      {use: 'textResult', modes: [6], name: 'onsets.txt', label: 'Onset times (seconds)'}
    ],
    params: [
      gate('gate', 'Opening gate', mode => mode === 6 ? '' : '-g', {modes: [1, 3, 6], init: .025}),
      {id: 'splice', type: 'number', native: 'splice', flag: '-s', desc: 'Splice length', unit: 'ms', range: [0, 200],
        rangeText: '2–200 ms in mode 1, 0–200 ms in mode 3', init: 15, modes: [1, 3], common: 'splice'},
      gate('endgate', 'End gate', mode => mode === 6 ? '' : '-e', {modes: cuts, note: '0 = opening gate'}),
      gate('threshold', 'Minimum event peak', mode => mode === 6 ? '' : '-t', {modes: cuts, native: 'threshold'}),
      integer('hold', 'hold', 'Hold until this many sectors before the next start', [0, 64], 0, {flag: '-h', modes: [1], unit: 'sectors'}),
      integer('backtrack', 'baktrak', 'Look back before gate opens', [0, 64], 0, {flag: mode => mode === 6 ? '' : '-b', modes: cuts, unit: 'sectors'}),
      gate('initial', 'Backtrack level', mode => mode === 6 ? '' : '-i', {native: 'initlevel', modes: cuts, note: 'used with backtracking'}),
      field('minsize', 'minsize', 'Minimum event length', [0, duration => duration], duration => Math.min(.03, duration), {
        modes: cuts, flag: mode => mode === 6 ? '' : '-l', rangeText: '0 to source duration in seconds'}),
      integer('gatewindow', 'gatewin', 'Closing-gate window', [0, 64], 0, {
        modes: cuts, flag: mode => mode === 6 ? '' : '-w', unit: 'sectors', note: '0 or 1 uses the current sector only'}),
      toggle('stop', '-n', 'Stop when a numbered output already exists', {modes: [1]}),
      switchFlag('keepStart', '-b', 'Keep the start'),
      switchFlag('keepEnd', '-e', 'Keep the end'),
      field('shift', 'shift', 'DC offset to add', [-1, 1], 0, {modes: [4], unit: 'linear'})
    ],
    argv: mode => [
      ['@out', 'gate', 'splice', 'endgate', 'threshold', 'hold', 'backtrack', 'initial', 'minsize', 'gatewindow', 'stop'],
      [], ['gate', 'splice', 'keepStart', 'keepEnd'], ['shift'], ['@module:sampleValues'], args
    ][mode - 1],
    outputPath: mode => mode === 1 ? '' : mode === 6 ? '/onsets.txt' : '/out.wav',
    outPattern: mode => mode === 1 ? '^slice-[0-9]+\\.wav$' : mode === 6 ? '^onsets\\.txt$' : HOUSEKEEP.wavPattern,
    textResult: mode => mode === 6,
    check(s, {mode}) {
      if (mode === 1 && (!Number.isInteger(s.splice) || s.splice < 2)) return 'Mode 1 requires an integer splice length of 2–200 ms.';
      if (mode === 3 && s.keepStart && s.keepEnd) return 'Leave at least one boundary available to trim.';
      return HOUSEKEEP_FAULTS.retiredExtraction(mode);
    },
    notes: [
      {id: 'HOUSEKEEP-EXTRACT-001', text: 'Mode 5 is a reserved command address. The CLI rejects it as “THIS PROCESS IS NO LONGER AVAILABLE”.'},
      {id: 'HOUSEKEEP-EXTRACT-002', text: 'Mode 6 requires an output text filename between the source and the seven numeric parameters. The one-line executable usage omits that filename.'},
      {id: 'HOUSEKEEP-EXTRACT-003', text: 'At end of file, mode 6 calls the two-array cut recorder even though onset mode reserves only one array. The two-onset regression with a sounding final segment currently succeeds.'}
    ]
  });
})();
