// Render scenarios for MODIFY SHUDDER (tests/render.js).
module.exports = {
  program: 'modify', wav: 'stereo.wav', dataPanel: true,
  list: [
    {name: 'defaults', random: true},
    {name: 'curves, balance, mono source', wav: 'mono-a.wav', random: true, parameters: {starttime: .3, balance: true},
      automation: {frq: {curve: true, points: [[0, 2], [2, 20]]}, mindepth: {value: .4}, maxwidth: {value: .1}}}
  ]
};
