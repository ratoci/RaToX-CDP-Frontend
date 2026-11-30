// Render scenarios for VERGES (tests/render.js).
module.exports = {
  program: 'verges', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'three verges, nearest peak', preset: {list: '0.3 0.9 1.5'}, tables: {'/times.txt': '0.3\n0.9\n1.5\n'}},
    {name: 'exact times, falling, boost', preset: {list: '0.4 1.2'}, parameters: {exact: true, emphasis: 1}, automation: {transp: {value: -7}, glide: {value: 200}}},
    {name: 'only verges, curves', preset: {list: '0.4 1.2'}, parameters: {emphasis: 2}, automation: {slope: {curve: true, points: [[0, 1], [2, 6]]}}},
    {name: 'Curved transposition', preset: {list: '0.4 1.2'}, automation: {transp: {curve: true, glissando: true, points: [[0, 5], [2, -5]], handles: [[[.3, 3], [.7, -3]], null]}}},
    {name: 'verges too close', preset: {list: '0.30 0.33'}, parameters: {exact: true}, automation: {glide: {value: 400}}, renderError: 'insufficent'}
  ]
};
