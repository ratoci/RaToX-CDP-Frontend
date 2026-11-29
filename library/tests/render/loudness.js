// Render scenarios for MODIFY LOUDNESS (tests/render.js).
const second = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'modify', wav: 'mono-a.wav', dataPanel: true, textModes: [7],
  list: [
    {name: 'mode 1 gain curve', mode: 1, automation: {gain: {curve: true, points: [[0, 1], [2, .2]]}}},
    {name: 'mode 2 dB', mode: 2, automation: {dbgain: {value: -6}}, argv: ['loudness', '2', '/in.wav', '-f/out.wav', '-6']},
    {name: 'mode 3 normalise to 0.9', mode: 3},
    {name: 'mode 3 already above the level', mode: 3, parameters: {level: .1}, renderError: 'File is already above the specified level'},
    {name: 'mode 4 force level 0.1', mode: 4, parameters: {level: .1}},
    {name: 'mode 5 balance', mode: 5, auxWav: second, argv: ['loudness', '5', '/in.wav', '/in2.wav', '-f/out.wav']},
    {name: 'mode 6 invert phase', mode: 6},
    {name: 'mode 7 find loudest', mode: 7, textStdout: true, auxWav: second, argv: ['loudness', '7', '/in.wav', '/in2.wav']},
    {name: 'mode 7 one sound only', mode: 7, problem: 'Load source 2: Sound 2 (infile2).'},
    {name: 'mode 8 equalise three sounds', mode: 8, numberedWavs: true, collectPrefix: '/out', fileCount: 3,
      auxWavs: [second, {selector: '#lsAdd', file: 'gaps.wav', path: '/in3.wav'}]},
    {name: 'mode 11 gain envelope', mode: 11, automation: {envgain: {curve: true, points: [[0, 0], [.5, 1], [2, .3]]}}, tables: {'/envgain.txt': '0 0\n0.5 1\n2 0.3\n'}},
    {name: 'mode 12 dB envelope', mode: 12, automation: {envdb: {curve: true, points: [[0, -20], [1, 0], [2, -6]]}}}
  ]
};
