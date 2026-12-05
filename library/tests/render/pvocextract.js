module.exports = {
  program: 'pvoc', wav: 'mono-b.wav',
  list: [
    {name: 'odd channels with the marked float workaround', parameters: {points: 128},
      argv: ['extract', '/in.wav', '-f/out.wav', '-c128', '-d1']},
    {name: 'even channels inside explicit bounds', parameters: {points: 256, overlap: 2, dochans: 2, lochan: 4, hichan: 40},
      argv: ['extract', '/in.wav', '-f/out.wav', '-c256', '-o2', '-d2', '-l4', '-h40']},
    {name: 'bounds alone select a channel band', parameters: {points: 128, dochans: 0, lochan: 4, hichan: 40},
      argv: ['extract', '/in.wav', '-f/out.wav', '-c128', '-l4', '-h40']},
    {name: 'no channel selection is rejected before render', parameters: {dochans: 0}, problem: /Select odd or even/},
    {name: 'default PCM output reproduces PVOC-002', parameters: {float: false},
      argv: ['extract', '/in.wav', '/out.wav', '-d1'], renderError: 'attempted to write unknown sample format'}
  ]
};
