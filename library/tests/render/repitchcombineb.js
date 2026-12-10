const base = require('./repitchcombine');
module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, prepareInputs: base.prepareInputs,
  textOutput: '/out.txt',
  list: [
    {name: 'Pitch + pitch file → transposition breakpoints', mode: 1, input2: 'pitch', argv: ['combineb', '1', '/in.frq', '/in2.frq', '/out.txt', '-d0.25']},
    {name: 'Pitch + drawn transposition → pitch breakpoints, coarse reduction', mode: 2, parameters: {draw2: true, dred: 1}, automation: {trans2: {curve: true, points: [[0, -5], [1, 5]]}}},
    {name: 'Input 2 missing', mode: 1, problem: 'Load input 2, or switch on “Draw input 2”.'}
  ]
};
