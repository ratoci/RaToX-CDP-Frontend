// Render scenarios for GRAIN REORDER (tests/render.js).
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'code adb:c', argv: ['reorder', '/in.wav', '/out.wav', 'adb:c', '-l0.3']},
    {name: 'code ba:c', preset: {grainCode: 'ba:c'}}
  ]
};
