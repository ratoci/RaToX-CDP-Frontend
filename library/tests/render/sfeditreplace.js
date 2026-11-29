// Render scenarios for SFEDIT REPLACE (tests/render.js).
const second = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'seconds', auxWav: second, argv: ['replace', '1', '/in.wav', '/in2.wav', '-f/out.wav', '0.5', '1', '-w15', '-l1']},
    {name: 'level 0.8', auxWav: second, parameters: {time: 1, endtime: 1.8, level: .8, splice: 5}},
    {name: 'level that clips', auxWav: second, parameters: {level: 2}, renderError: 'gain has caused insertfile to distort'},
    {name: 'insert shorter than the gap', auxWav: second, parameters: {time: .1, endtime: 1.9}, problem: /shorter than the part replaced/},
    {name: 'mode 2 fails in CDP (SFEDIT-006)', mode: 2, auxWav: second, renderError: 'CANNOT ACHIEVE TASK'}
  ]
};
