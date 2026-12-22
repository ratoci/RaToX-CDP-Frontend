module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryModes: [1, 2], random: true,
  list: [
    {name: 'Equal variation, fixed timestep', mode: 1,
      argv: ['randomise', '1', '/in.frq', '/out.frq', '1', '50']},
    {name: 'Downward bias, transposition output', mode: 2, parameters: {slew: -3},
      automation: {maxinterval: {curve: true, points: [[0, 1], [1, 3]]}, timestep: {value: 20}},
      argv: ['randomise', '2', '/in.frq', '/out.trn', '/maxinterval.txt', '20', '-s-3']},
    {name: 'Slew dead band', mode: 1, parameters: {slew: 1}, problem: /slew above 1 or below/},
    {name: 'Large timestep curve reproduces the conversion fault', mode: 1,
      automation: {timestep: {curve: true, points: [[0, 1100], [1, 1200]]}},
      argv: ['randomise', '1', '/in.frq', '/out.frq', '1', '/timestep.txt'], renderError: 'use a fixed timestep'}
  ]
};
