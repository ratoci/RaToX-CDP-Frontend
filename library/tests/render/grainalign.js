// Render scenarios for GRAIN ALIGN (tests/render.js).
const b = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'align b to a', auxWav: b},
    {name: 'offset and gate2', auxWav: b, parameters: {offset: .1}, automation: {gate2: {value: .2}}},
    {name: 'one sound only', problem: /Load source 2/}
  ]
};
