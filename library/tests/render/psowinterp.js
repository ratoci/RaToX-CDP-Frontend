// Render scenarios for PSOW INTERP (tests/render.js). The two grains were written by psow grab (dur 0) from vox01.wav
// at 0.4 s and 1.0 s.
const b = {selector: '#lsLoad1', file: 'vox01-grain-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'psow', wav: 'vox01-grain-a.wav', dataPanel: true,
  list: [
    {name: 'hold, change, hold', auxWav: b, parameters: {startdur: .25, interpdur: 1, enddur: .25}, automation: {vibdepth: {value: 0}, tremdepth: {value: 0}},
      argv: ['interp', '/in.wav', '/in2.wav', '/out.wav', '0.25', '1', '0.25', '6.5', '0', '8.34712', '0']},
    {name: 'vibrato and tremolo', auxWav: b, parameters: {startdur: .5, interpdur: 2, enddur: .5}, automation: {vibdepth: {value: .6}, vibfrq: {value: 5}, tremdepth: {value: 2}, tremfrq: {value: 1.5}}},
    {name: 'not a grain', auxWav: {selector: '#lsLoad1', file: 'vox01.wav', path: '/in2.wav'}, problem: /is not one pitch-synchronous grain/}
  ]
};
