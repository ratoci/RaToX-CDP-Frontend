// Render scenarios for PUTCOL (tests/render.js).
module.exports = {
  program: 'putcol', flushed: true, dataPanel: true, generator: true,
  list: [
    {name: 'replace column 2', argv: ['/column.txt', '/into.txt', '/out.txt', '2', '-r']},
    {name: 'insert as column 1', parameters: {colno: 1, how: 1}},
    {name: 'keep a skipped line', parameters: {skip: 1}, preset: {into: 'header\n0 1\n1 0.5\n'}, argv: ['/column.txt', '/into.txt', '/out.txt', '2', '-r', '1']},
    {name: 'throw a skipped line away', parameters: {skip: 1, drop: true}, preset: {into: 'header\n0 1\n1 0.5\n2 0\n'}, argv: ['/column.txt', '/into.txt', '/out.txt', '2', '-r', '-1']}
  ]
};
