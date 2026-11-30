// Render scenarios for GRAIN OMIT (tests/render.js).
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: '1 of 2', parameters: {outof: 2}, argv: ['omit', '/in.wav', '/out.wav', '1', '2', '-l0.3']},
    {name: 'keep curve, flags', parameters: {outof: 3, blen: .5, minhole: .05, winsize: .02, nolast: true}, automation: {keep: {curve: true, points: [[0, 1], [2, 2]]}}},
    {name: 'keep reaches out-of', parameters: {outof: 2}, automation: {keep: {value: 2}}, problem: 'Keep must stay below out-of (2).'}
  ]
};
