// Render scenarios for MODIFY REVECHO (tests/render.js).
module.exports = {
  program: 'modify', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'mode 1 resonant delay with tail', mode: 1, parameters: {delay: 5, tail: 1}, automation: {feedback: {value: .8}}, argv: ['revecho', '1', '/in.wav', '-f/out.wav', '5', '0.5', '0.8', '1', '-p1']},
    {name: 'mode 1 mix and feedback curves, inverted dry', mode: 1, parameters: {invert: true, prescale: .5}, automation: {mix: {curve: true, points: [[0, 0], [2, 1]]}, feedback: {curve: true, points: [[0, -.5], [2, .5]]}}},
    {name: 'mode 2 flanger', mode: 2, parameters: {delay: 8, lfomod: .5, lfofreq: 1, feedback2: .4, tail: .5}},
    {name: 'mode 2 random oscillation, seeded', mode: 2, parameters: {delay: 10, lfomod: .3, lfofreq: -3, seed: 7}},
    {name: 'mode 3 stadium', mode: 3, parameters: {count: 40, size: 1.5, normalise: true}},
    {name: 'mode 3 stereo source', mode: 3, wav: 'stereo.wav'}
  ]
};
