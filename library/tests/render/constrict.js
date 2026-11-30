// Render scenarios for CONSTRICT (tests/render.js).
module.exports = {
  program: 'constrict', wav: 'gaps.wav', dataPanel: true,
  list: [
    {name: 'halve the gaps', argv: ['constrict', '/in.wav', '/out.wav', '50']},
    {name: 'overlap (150 %)', automation: {constriction: {value: 150}}},
    {name: 'rising curve', automation: {constriction: {curve: true, points: [[0, 0], [1.9, 100]]}}}
  ]
};
