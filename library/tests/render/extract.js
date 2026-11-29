module.exports = {
  program: 'envel', wav: 'mono-a.wav', binaryModes: [1], textModes: [2], dataPanel: true,
  list: [
    {name: 'binary envelope from source windows', mode: 1, parameters: {window: 20},
      argv: ['extract', '1', '/in.wav', '/out.evl', '20']},
    {name: 'reduce text breakpoints', mode: 2, parameters: {window: 20, reduce: .02},
      argv: ['extract', '2', '/in.wav', '/out.txt', '20', '-d0.02']}
  ]
};
