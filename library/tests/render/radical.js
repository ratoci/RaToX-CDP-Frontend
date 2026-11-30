// Render scenarios for MODIFY RADICAL (tests/render.js).
module.exports = {
  program: 'modify', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'mode 1 reverse', mode: 1, argv: ['radical', '1', '/in.wav', '-f/out.wav']},
    {name: 'mode 2 shred', mode: 2, random: true, parameters: {repeats: 3, chunklen: .2, scatter: 2, smooth: true}},
    {name: 'mode 2 scatter too large', mode: 2, parameters: {chunklen: .9, scatter: 5}, problem: 'Scatter (-s) cannot be greater than the source duration ÷ chunklen (2.2222).'},
    {name: 'mode 3 links to the Scrub page', mode: 3, problem: 'Mode 3 is edited on its own page: open SCRUB (Scrub.html).'},
    {name: 'mode 4 lose resolution, stereo', mode: 4, wav: 'stereo.wav', parameters: {bits: 6, srdiv: 3}, argv: ['radical', '4', '/in.wav', '-f/out.wav', '6', '3']},
    {name: 'mode 5 ring modulation curve', mode: 5, automation: {ringfrq: {curve: true, points: [[0, 30], [2, 900]]}}},
    {name: 'mode 5 ring modulation, Curved frequency', mode: 5, automation: {ringfrq: {curve: true, glissando: true, points: [[0, 110], [2, 880]], handles: [[[.25, 10], [.75, -6]], null]}}},
    {name: 'mode 6 cross modulation', mode: 6, auxWav: {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'}, argv: ['radical', '6', '/in.wav', '/in2.wav', '-f/out.wav']},
    {name: 'mode 6 without the second sound', mode: 6, problem: 'Load source 2: Second sound (infile2).'},
    {name: 'mode 7 quantise', mode: 7, parameters: {bits: 4}}
  ]
};
