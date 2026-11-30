// Render scenarios for NEWDELAY (tests/render.js).
module.exports = {
  program: 'newdelay', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'defaults', argv: ['newdelay', '/in.wav', '-f/out.wav', '30', '0.5', '0.7']},
    {name: 'pitch curve, strong feedback', parameters: {feedback: .95, mix: .8}, automation: {pitch: {curve: true, points: [[0, 48], [1, 60], [2, 55]]}}},
    {name: 'pitch on the roll, step and curved transitions', timeline: {pitchRoll: true}, automation: {pitch: {curve: true, points: [[0, 48], [.8, 55], [1.5, 60]], slides: [null, ['curved', .25], null]}}},
    {name: 'stereo source', wav: 'stereo.wav', automation: {pitch: {value: 72}}}
  ]
};
