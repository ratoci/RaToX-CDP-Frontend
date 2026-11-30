// VECTORS · definition for cdp-lib
// CDP: vectors column1 column2 [outfile] -flag [-eERROR]        (tabedit/vectors.c; flags from "vectors -h")
// -IP x1 x2 x3 x4 (patterned interleave) is read only without an outfile (argc 8) and is left out.
(function () {
  const S = window.SYSUTILS;
  // [flag, value: '@' required, '[@]' optional, '' none, description]
  const OPS = [['a', '', 'Add the column2 value to the column1 value'], ['s', '', 'Subtract the column2 value from the column1 value'],
    ['m', '', 'Multiply the column1 value by the column2 value'], ['d', '', 'Divide the column1 value by the column2 value'],
    ['P', '', 'Raise column1 values (0 or more) to the powers in column2'],
    ['q', '', 'Quantise column1 values onto the (ascending) values of column2'],
    ['o', '@', 'Overwrite the first and every @th column1 value with the next column2 value'],
    ['i', '@', 'Insert column2 values at the start and after every @th column1 value'],
    ['I', '', 'Interleave column2 values with column1 values'],
    ['S', '@', 'Substitute each value @ in column1 by the next column2 value'],
    ['C', '[@]', 'Compare the two columns (@ = error range)'],
    ['Ra', '', 'Add a random value within ± the column2 value'], ['Rm', '', 'Multiply by a random value between 0 and the column2 value'],
    ['Rs', '', 'Random scatter of ascending column1 values, degree 0–1 in column2']];
  const op = s => OPS[s.op] || OPS[0];
  const num = v => String(Math.round(v * 1e6) / 1e6);
  S.define('vectors', {
    intro: 'Combines two columns of numbers value by value: arithmetic, quantising, insertion, interleaving, comparison or random variation. The result is column1, changed by column2. Random operations (R…) differ on each render.',
    modules: [S.input('column1', '/column1.txt', 'column1: numbers, on one line or one per line', '1\n2\n3\n4\n5\n6\n'),
      S.input('column2', '/column2.txt', 'column2: numbers, on one line or one per line', '0\n2.5\n5\n')],
    outputPath: () => '/out.txt',
    params: [
      {id: 'op', native: 'flag', type: 'choice', desc: 'Operation', options: OPS.map(([f, v, d]) => d + ' (-' + f + (v === '@' ? '@' : v) + ')'), init: 5,
        value: s => '-' + op(s)[0] + (op(s)[1] === '@' || (op(s)[1] === '[@]' && s.useVal) ? num(s.val) : '')},
      {id: 'useVal', native: '@', type: 'switch', desc: 'Give the error range @', activeWhen: s => op(s)[1] === '[@]'},
      {id: 'val', native: '@', type: 'number', desc: 'Value @ of the operation', range: [-1e9, 1e9], rangeText: 'any number; -o and -i take a count', init: 2,
        activeWhen: s => op(s)[1] === '@' || (op(s)[1] === '[@]' && s.useVal), omitWhen: () => true},
      {id: 'err', native: 'ERROR', flag: '-e', type: 'number', desc: 'Error accepted when numbers are tested for equality', range: [0, 1e9], rangeText: '0 or more; CDP default 0.000002', init: null, blank: .000002}],
    argv: ['@module:column1', '@module:column2', '@out', 'op', 'useVal', 'val', 'err'],
    notes: [...S.NOTES,
      S.note('VECTORS-001', 'Documentation. The manual describes -s as column1 subtracted from column2 and gives power as -p; CDP subtracts column2 from column1 and reads power as -P (-p is refused). The manual gives -q a value N and -o none; CDP reads -q without a value and -o with one. The manual leaves out -C and -IP.'),
      S.note('VECTORS-002', 'When column1 is longer than column2, CDP shortens column1 to the length of column2 for the operations that pair the values (it prints “truncating column1”). -C writes nothing to the file and prints its finding; the page shows the printed line.'),
      S.note('VECTORS-003', 'CDP reads the patterned interleave -IP x1 x2 x3 x4 only when no output file is given; the page always writes a file and leaves -IP out.')]
  });
})();
