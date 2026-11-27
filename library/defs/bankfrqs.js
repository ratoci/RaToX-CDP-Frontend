// FILTER BANKFRQS · definition for cdp-lib
// CDP: filter bankfrqs 1-3 anysndfile outtextfile lofrq hifrq
//      filter bankfrqs 4-6 anysndfile outtextfile lofrq hifrq param
// Writes the frequencies FILTER BANK would use, one per line (%lf, six decimals). The sound sets only the sample rate.
// The bands are previewed with defs/bank-frqs.js; the result is the text file CDP writes (Text result module).
CDP.process({
  key: 'bankfrqs', program: 'filter', argv0: 'bankfrqs', title: 'BANKFRQS', processId: 'cdp.filter.bankfrqs',
  plotsBesideTimeline: true,
  paths: {cdp: 'Time domain › FILTER › BANKFRQS', soundshaper: 'not yet verified', command: 'filter bankfrqs'},
  manual: 'bankfrqs', engine: ['filter'], outputPath: () => '/out.txt', outPattern: '^out\\.txt$', textResult: true,
  intro: 'Writes the list of filter frequencies that FILTER BANK would use for the same mode and range, as a text file. Add a level to each line to use it with FILTER USERBANK. The sound file only sets the sample rate.',
  modes: [{label: 'Harmonic series over lofrq'}, {label: 'Odd harmonics over lofrq'}, {label: 'Subharmonic series below hifrq'},
    {label: 'Harmonic series with offset'}, {label: 'Equal steps, number of filters'}, {label: 'Equal steps, interval in semitones'}],
  params: [
    {id: 'lof', native: 'lofrq', type: 'number', desc: 'Low frequency', unit: 'Hz', range: [.1, (_d, r) => r / 2], rangeText: '0.1 Hz to nyquist', init: 100},
    {id: 'hif', native: 'hifrq', type: 'number', desc: 'High frequency', unit: 'Hz', range: [.1, (_d, r) => r / 2], rangeText: '0.1 Hz to nyquist, not reached', init: 4000},
    {id: 'offset', native: 'param', type: 'number', desc: 'Offset added to each harmonic', unit: 'Hz', range: [(_d, r) => -r / 2, (_d, r) => r / 2], rangeText: '± nyquist; not added to the first band', init: 40, modes: [4]},
    {id: 'count', native: 'param', type: 'integer', desc: 'Number of filters', range: [1, 2000], init: 8, modes: [5]},
    {id: 'interval', native: 'param', type: 'number', desc: 'Interval between filters', unit: 'semitones', range: [.25, 96], rangeText: '0.25–96 semitones', init: 5, modes: [6]}
  ],
  modules: [
    {use: 'bankPreview', label: 'Frequencies CDP will write', handles: [{id: 'lof', name: 'lofrq'}, {id: 'hif', name: 'hifrq'}],
      bands: ctx => window.BANK_FRQS(ctx.mode, ctx.state.lof, ctx.state.hif, window.BANK_PARAM(ctx.state, ctx.mode)),
      caption: ctx => (ctx.state.lof > ctx.state.hif ? 'lofrq is above hifrq: CDP swaps them. ' : '') + (window.BANK_FRQS(ctx.mode, ctx.state.lof, ctx.state.hif, window.BANK_PARAM(ctx.state, ctx.mode)).hz.some(h => h <= 0) ? 'The list holds frequencies at or below 0 Hz (BANK-003); USERBANK will reject them. ' : '')},
    {use: 'textResult', label: 'Text file written by CDP', name: 'bankfrqs.txt', userbank: true,
      summary: text => 'Rendered · ' + text.split(/\r?\n/).filter(l => l.trim()).length + ' frequencies'}
  ],
  argv: ['lof', 'hif', 'offset', 'count', 'interval'],
  notes: [
    {id: 'BANKFRQS-001', text: 'Scatter. The HTML manual lists -sscat, but the engine rejects it (“Unknown flag -s”); the usage text has it commented out. -t is rejected too. The list is therefore always the unscattered series.'},
    {id: 'BANK-002', text: 'Mode 4 offset. The first frequency stays at lofrq; the offset is added from the second frequency on (lofrq × n + offset).'},
    {id: 'BANK-003', text: 'Mode 4 negative offset. An offset below −2 × lofrq writes frequencies below 0 Hz into the file. USERBANK rejects them; FILTER BANK with the same settings writes clipped noise.'},
    {id: 'BANK-006', text: 'Frequency limits. The usage text gives 0 to sample rate / 3 and the HTML manual 10 Hz to sample rate / 3; the engine accepts 0.1 Hz to the nyquist frequency, and the editor uses the engine limits. hifrq itself is never written, and in mode 5 the top frequency is one step below hifrq. An inverted range is swapped. At most 2000 frequencies.'}
  ],
  readout: (s, c) => { const n = c.module('bankPreview').hz.length; return n ? n + ' frequenc' + (n === 1 ? 'y' : 'ies') : ''; }
});
