// Render scenarios for SNDINFO MAXSAMP2 (tests/render.js).
module.exports = {
  program: 'sndinfo', wav: 'mono-a.wav', textStdout: true,
  list: [
    {name: '0.5 to 1.5 s', parameters: {start: .5, end: 1.5}, argv: ['maxsamp2', '/in.wav', '0.5', '1.5']},
    {name: 'whole sound', wav: 'gaps.wav'},
    {name: 'end before start', parameters: {start: 1, end: .5}, problem: 'The end must be after the start.'}
  ]
};
