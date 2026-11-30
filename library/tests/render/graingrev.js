// Render scenarios for GRAIN GREV (tests/render.js).
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true, textModes: [6],
  list: [
    {name: 'reverse', mode: 1, argv: ['grev', '1', '/in.wav', '/out.wav', '5', '0.2', '1']},
    {name: 'repeat', mode: 2, automation: {repets: {value: 3}}},
    {name: 'delete', mode: 3, parameters: {outof: 3}, automation: {keep: {value: 2}}},
    {name: 'silence', mode: 4, parameters: {outof: 3}, automation: {keep: {value: 2}}},
    {name: 'stretch gaps', mode: 5},
    {name: 'positions', mode: 6},
    {name: 'place at times', mode: 7},
    {name: 'stereo refused', mode: 1, wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
