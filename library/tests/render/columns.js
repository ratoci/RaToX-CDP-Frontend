// Render scenarios for COLUMNS (tests/render.js). Random operations (R…) are not compared.
module.exports = {
  program: 'columns', flushed: true, dataPanel: true, generator: true,
  list: [
    {name: 'add 1', argv: ['/in.txt', '/out.txt', '-a1']},
    {name: 'add 5 above 62', parameters: {op: 0, val: 5, thr: 2, thv: 62}, argv: ['/in.txt', '/out.txt', '-a5', '}62']},
    {name: 'reciprocals with @', parameters: {op: 4, useVal: true, val: 2}, argv: ['/in.txt', '/out.txt', '-R2']},
    {name: 'total', parameters: {op: 12}},
    {name: 'MIDI to Hz', parameters: {op: 50}},
    {name: 'format in 2 columns', parameters: {op: 45, val: 2}},
    {name: 'column 2 of 2', parameters: {op: 1, val: 2, col: 2}, preset: {infile: '0 1\n1 2\n2 3\n'}, argv: ['/in.txt', '/out.txt', '-m2', '--c2']}
  ]
};
