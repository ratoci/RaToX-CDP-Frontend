// Render scenarios for GETCOL (tests/render.js). flushed: CDP leaves the output file open (SYSUTILS-001).
module.exports = {
  program: 'getcol', flushed: true, dataPanel: true, generator: true,
  list: [
    {name: 'second column', argv: ['/in.txt', '/out.txt', '2']},
    {name: 'skip a line, -e', parameters: {colno: 1, skip: 1, ign: true}, preset: {infile: 'time val\n0 1\ne\n1 2\n;comment\n2 3\n'}},
    {name: 'missing column', parameters: {colno: 3}, renderError: 'Not enough columns'}
  ]
};
