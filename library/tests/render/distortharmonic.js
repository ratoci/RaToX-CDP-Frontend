// Render scenarios for DISTORT HARMONIC (tests/render.js). The harmonics-file is edited in the Spectrum editor (preset key harmonics).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'two harmonics', parameters: {}, tables: {'/harmonics.txt': '2 0.5\n3 0.25\n'}},
    {name: 'pre-attenuation 1 (omitted)', parameters: {pre: 1}, preset: {harmonics: '2 0.3\n5 0.1\n9 0.05\n'}},
    {name: 'eight harmonics, one at level 0', parameters: {pre: .3}, preset: {harmonics: '2 .8\n3 0\n4 .4\n5 .3\n6 .2\n8 .1\n12 .05\n16 .02\n'}},
    {name: 'negative level refused', preset: {harmonics: '2 0.5\n3 -0.2\n'}, problem: /outside 0–32/},
    {name: 'decimal ratio refused (DISTORT-023)', preset: {harmonics: '2 0.5\n2.5 0.3\n'}, problem: /not a whole harmonic number/}
  ]
};
