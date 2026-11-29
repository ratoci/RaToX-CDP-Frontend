// Render scenarios for SFEDIT CUT (tests/render.js).
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'seconds', argv: ['cut', '1', '/in.wav', '-f/out.wav', '0.2', '1', '-w15']},
    {name: 'sample count, stereo', wav: 'stereo.wav', mode: 2, parameters: {startN: 8821, endN: 60000, splice: 5}, argv: ['cut', '2', '/in.wav', '-f/out.wav', '8821', '60000', '-w5']},
    {name: 'grouped samples', mode: 3, parameters: {startG: 4410, endG: 30000, splice: 0}},
    {name: 'end before start', parameters: {start: 1, end: .5}, problem: 'The end must be after the start.'},
    {name: 'splice too long', parameters: {start: .2, end: .3, splice: 80}, problem: /at most half the segment/}
  ]
};
