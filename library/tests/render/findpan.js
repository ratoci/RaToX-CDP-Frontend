// Render scenarios for MODIFY FINDPAN (tests/render.js). The stereo test sound is not a panned mono sound, so the
// position is only a number to compare with the direct run.
module.exports = {
  program: 'modify', wav: 'stereo.wav', textStdout: true,
  list: [
    {name: 'pan position at 1 s', parameters: {time: 1}, argv: ['findpan', '/in.wav', '1']},
    {name: 'pan position at the start', parameters: {time: 0}},
    {name: 'mono source', wav: 'mono-a.wav', problem: 'This mode works only on stereo files.'}
  ]
};
