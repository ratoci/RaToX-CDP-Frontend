// Render scenarios for ONSET (tests/render.js). Compares the written channel list.
module.exports = {
  program: 'onset', wav: 'stereo.wav',
  list: [
    {name: 'level 0.01', argv: ['onset', '/in.wav', '/out.txt', '0.01']},
    {name: 'level 0.3', parameters: {level: .3}},
    {name: 'mono refused', wav: 'mono-a.wav', problem: 'This process works only on files with two or more channels.'}
  ]
};
