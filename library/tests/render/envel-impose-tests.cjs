const {envelope, envelopeWav, shape, db, automation} = require('./envel-fixtures.cjs');
module.exports = (key) => ({
  program: 'envel', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'mode 1 from another WAV with a different channel count', mode: 1, assets: [envelopeWav], parameters: {window: 20},
      argv: [key, '1', '/in.wav', '/other.wav', '-f/out.wav', '20']},
    {name: 'mode 2 from a binary envelope', mode: 2, assets: [envelope],
      argv: [key, '2', '/in.wav', '/in.evl', '-f/out.wav']},
    ...[[3, 'shape', shape], [4, 'decibels', db]].map(([mode, lane, points]) => ({
      name: 'mode ' + mode + ' from a drawn breakpoint file', mode, parameters: {window: 20},
      automation: {[lane]: automation(points)},
      argv: [key, String(mode), '/in.wav', '/' + lane + '.txt', '-f/out.wav', ...(key === 'replace' ? ['20'] : [])]
    })),
    {name: 'mode 2 requires a binary envelope', mode: 2, problem: /Load envelope/}
  ]
});
