// Render scenarios for SNDINFO PRNTSND (tests/render.js). Compares the written sample list.
module.exports = {
  program: 'sndinfo', wav: 'mono-a.wav',
  list: [
    {name: '1 ms', argv: ['prntsnd', '/in.wav', '/out.txt', '0.1', '0.101']},
    {name: 'stereo, 2 ms', wav: 'stereo.wav', parameters: {start: .5, end: .502}},
    {name: 'too long', wav: 'stereo.wav', parameters: {start: 0, end: 2.5}, problem: /200000/}
  ]
};
