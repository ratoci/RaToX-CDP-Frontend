// Render scenarios for VECTORS (tests/render.js). Random operations (Ra, Rm, Rs) are not compared.
module.exports = {
  program: 'vectors', flushed: true, dataPanel: true, generator: true,
  list: [
    {name: 'quantise', argv: ['/column1.txt', '/column2.txt', '/out.txt', '-q']},
    {name: 'subtract', parameters: {op: 1}, preset: {column2: '10\n20\n30\n40\n50\n60\n'}},
    {name: 'insert after every 2nd', parameters: {op: 7, val: 2}, argv: ['/column1.txt', '/column2.txt', '/out.txt', '-i2']},
    {name: 'substitute 3', parameters: {op: 9, val: 3}},
    {name: 'compare within 0.1', parameters: {op: 10, useVal: true, val: .1}, preset: {column2: '1\n2\n3\n4\n5\n6.05\n'}, textStdout: true}
  ]
};
