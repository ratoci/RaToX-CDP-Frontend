// FILTER VFILTERS · definition for cdp-lib
// CDP: filter vfilters inpitchfile outfile
// Each line of the pitch file becomes a VARIBANK datafile for a fixed set of pitches: outfile0.txt, outfile1.txt …
// The values are copied as written (MIDI or Hz: the VARIBANK mode decides), each with amplitude 1, at times 0 and 10000.
CDP.process({
  key: 'vfilters', ...FILTER_CMD('vfilters'), title: 'VFILTERS', processId: 'cdp.filter.vfilters',
  plotsBesideTimeline: true, dataPanel: true, input: 'none',
  paths: {cdp: 'Time domain › FILTER › VFILTERS', soundshaper: 'not yet verified', command: 'filter vfilters'},
  manual: 'vfilters', outputPath: () => '/out.txt', outPattern: '^out\\d+\\.txt$', textResult: true,
  intro: 'Turns a list of pitches into VARIBANK datafiles: each line of the list becomes one file holding those pitches as fixed filters, each at amplitude 1. Use MIDI values or Hz; “Open in VARIBANK” passes the file shown to the VARIBANK page in the matching mode.',
  params: [],
  modules: [
    {use: 'textFile', file: '/pitches.txt', label: 'Pitch list (inpitchfile: one or more MIDI or Hz values per line; one output file per line). Type or paste here, or load a text file.', init: '48 55 60 64\n50 57 62 65\n', rows: 8},
    {use: 'textResult', label: 'VARIBANK datafiles written by CDP', name: 'out.txt', set: true, from: 'VFILTERS',
      openIn: [{label: 'Open in VARIBANK as Hz (mode 1)', page: 'Varibank.html', key: 'varibank', file: '/bank.txt', mode: 1},
        {label: 'Open in VARIBANK as MIDI (mode 2)', page: 'Varibank.html', key: 'varibank', file: '/bank.txt', mode: 2}],
      summary: (_t, files) => 'Rendered · ' + files.length + ' datafile' + (files.length === 1 ? '' : 's')}
  ],
  argv: ['@module:textFile', '@out'],
  check: (s, c) => {
    const text = c.module('textFile')?.text() ?? '', lines = text.split(/\r?\n/).filter(l => l.trim());
    if (!lines.length) return 'Enter at least one line of pitches.';
    for (const [i, l] of lines.entries()) if (!l.trim().split(/[\s,]+/).filter(Boolean).every(w => Number.isFinite(Number(w)))) return 'Line ' + (i + 1) + ': use numbers only, separated by spaces.';
    return '';
  },
  notes: [
    {id: 'VFILTERS-001', text: 'Some pitch lists are rejected. CDP decides the kind of a text file from its contents before it runs a process, and VFILTERS accepts only some kinds. Checked with cdp-wasm 0.7.0: two values per line with the first value rising (“60 50 / 70 40”) is taken for a breakpoint file and rejected, and so are some lists whose lines hold different numbers of values (“60 64 67 / 72”), while “60 64 / 72” and “60 / 64 67” are accepted. CDP then stops with “Application doesn’t work with this type of infile”. Reordering the lines or the values usually helps.'},
    {id: 'VFILTERS-002', text: 'No range check. Values are copied as written (six decimals), including values VARIBANK will reject (above 127 in mode 2, above nyquist in mode 1, below 0.1 Hz). Each file has two lines, at 0 and 10000 s, with amplitude 1 for every pitch.'},
    {id: 'VFILTERS-003', text: 'File names. The output name gets the line number before the extension: out0.txt, out1.txt … (counting from 0).'}
  ]
});
