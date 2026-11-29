(() => {
  const {define, modes, integer, wavSet} = HOUSEKEEP;
  define('housekeepgate', {
    process: 'gate', title: 'HOUSEKEEP GATE',
    modes: modes('Split at zeros', 'Split at zeros (alias)', 'Split at zeros (alias)', 'Split at zeros (alias)', 'Split at zeros (alias)'),
    intro: 'Split the source into separate numbered soundfiles at runs of zeros in the first channel. The required output argument controls the float flag; CDP derives the numbered names from the source instead.',
    params: [
      integer('zeros', 'zerocnt', 'Consecutive zero samples per channel', [1, 33], 4, {flag: '-z'}),
      HOUSEKEEP.toggle('float', '-f', 'Output sample format', {states: ['source format', '32-bit float']})
    ],
    argv: ['zeros'],
    outputPath: (_mode, state) => (state.float ? '-f' : '') + '/out.wav',
    modules: [{use: 'housekeepSplitSource'}, ...wavSet('Audition segment')],
    outPattern: '^slice-[0-9]+\\.wav$',
    notes: [{id: 'HOUSEKEEP-GATE-001', text: 'The Release 8 parser requires a mode (1–5) although its help omits it. The process ignores the mode and runs the same splitter for each accepted value.'},
      {id: 'HOUSEKEEP-GATE-002', text: 'The filename supplied as the output is ignored for naming. The engine replaces the last character of the input stem with a segment number.'},
      {id: 'HOUSEKEEP-GATE-003', text: 'For multichannel input the engine tests only channel 1 for silence. A gap on channel 1 can cut sounding material in the other channels.'}]
  });
})();
