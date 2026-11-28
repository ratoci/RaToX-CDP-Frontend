// Render scenarios for DISTMORE DOUBLE (tests/render.js).
module.exports = {
  program: 'distmore', wav: 'mono-a.wav',
  list: [
    {name: 'one octave', mode: 1},
    {name: 'two octaves', mode: 1, parameters: {mult: 2}}
  ]
};
