// Render scenarios for DISTORT SHUFFLE (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'abcd-dcba', parameters: {}, argv: ['shuffle', '/in.wav', '/out.wav', 'abcd-dcba', '-c1']},
    {name: 'abc-aabbbc, groups of 3, skip', parameters: {skip: 2}, preset: {dataText: 'abc-aabbbc'}, automation: {cyclecnt: {value: 3}}},
    {name: 'image letter not in domain', preset: {dataText: 'abc-abd'}, problem: 'Every letter of the image must be in the domain.'}
  ]
};
