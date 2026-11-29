// Render scenarios for SNDINFO LOUDCHAN (tests/render.js).
module.exports = {
  program: 'sndinfo', wav: 'stereo.wav', textStdout: true,
  list: [
    {name: 'loudchan', argv: ['loudchan', '/in.wav']},
    {name: 'loudchan of another sound', wav: 'stereo.wav'},
    {name: 'mono refused', wav: 'mono-a.wav', problem: 'This process works only on stereo files.'}
  ]
};
