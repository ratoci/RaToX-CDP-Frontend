// Render scenarios for SFEDIT INSERT (tests/render.js).
const second = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'push apart', auxWav: second, argv: ['insert', '1', '/in.wav', '/in2.wav', '-f/out.wav', '0.5', '-w15', '-l1']},
    {name: 'overwrite, level 0.5, sample count', mode: 2, auxWav: second, parameters: {timeN: 5000, level: .5, over: true, splice: 40}},
    {name: 'overwrite past the end', auxWav: second, parameters: {time: 1, over: true}, problem: /must end before the end/},
    {name: 'second sound missing', problem: /Load source 2/}
  ]
};
