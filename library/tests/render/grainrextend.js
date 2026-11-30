// Render scenarios for GRAIN R_EXTEND (tests/render.js). Modes 1–2 replay the units in a random order (random).
module.exports = {
  program: 'grain', wav: 'rolled.wav', dataPanel: true,
  list: [
    {name: 'marked part', mode: 1, random: true, randomLength: true, parameters: {stt: .2, end: 1}},
    {name: 'found part', mode: 2, random: true, randomLength: true},
    {name: 'cut into parts', mode: 3, numberedWavs: true, collectPrefix: '/out', parameters: {stt: .2, end: 1}},
    {name: 'end before start', mode: 1, parameters: {stt: 1, end: .5}, problem: 'The end of the iterated part must come after its start.'}
  ]
};
