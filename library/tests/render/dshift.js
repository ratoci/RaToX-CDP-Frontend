// Render scenarios for DSHIFT (tests/render.js). The direct run compares the written transposition file.
module.exports = {
  program: 'dshift', generator: true, dataPanel: true,
  list: [
    {name: 'pass from left to right', automation: {pan: {curve: true, points: [[0, -3], [2, 0], [4, 3]]}}, argv: ['-d10', '/pan.txt', '/out.txt', '10'], tables: {'/pan.txt': '0 -3\n2 0\n4 3\n'}},
    {name: 'turn and wider speakers', parameters: {turn: 20, dist: 12.5}, automation: {pan: {curve: true, points: [[0, -1], [1.5, 1], [3, -1], [4, 0]]}}},
    {name: 'fixed position', automation: {pan: {value: .5}}, expectText: '0.000000\t0.000000\n4.000000\t0.000000\n'}
  ]
};
