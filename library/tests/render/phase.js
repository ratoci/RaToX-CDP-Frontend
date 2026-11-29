// Render scenarios for PHASE (tests/render.js).
module.exports = {
  program: 'phase', wav: 'stereo.wav',
  list: [
    {name: 'mode 1 invert', mode: 1, argv: ['phase', '1', '/in.wav', '-f/out.wav']},
    {name: 'mode 1 mono', mode: 1, wav: 'mono-a.wav'},
    {name: 'mode 2 enhance, transfer 0.5', mode: 2, parameters: {transfer: .5}, argv: ['phase', '2', '/in.wav', '-f/out.wav', '-t0.5']},
    {name: 'mode 2 mono source', mode: 2, wav: 'mono-a.wav', problem: 'This mode works only on stereo files.'}
  ]
};
