// Render scenarios for FILTER VARIBANK2 (tests/render.js).
const rows = lines => lines.map(([time, ...v]) => ({time, values: v.reduce((a, x, i) => (i % 2 ? a[a.length - 1].push(x) : a.push([x]), a), [])}));
const tb = (lines, partials) => ({timedBank: {lines: rows(lines), partials: rows(partials)}});
module.exports = {
  program: 'filter', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1, partials over time', mode: 1, preset: tb([[0, 110, 1, 165, .7], [2, 98, 1, 196, .7]], [[0, 1, 1, 2, .5, 3, .3], [2, 1, 1, 2.5, .5, 4, .3]]),
      argv: ['varibank2', '1', '/in.wav', '-f/out.wav', '/bank.txt', '20', '1', '-t1'],
      tables: {'/bank.txt': '0 110 1 165 0.7\n2 98 1 196 0.7\n#\n0 1 1 2 0.5 3 0.3\n2 1 1 2.5 0.5 4 0.3\n'}},
    {name: 'mode 2 MIDI, double filtering, normalise, stereo', wav: 'stereo.wav', mode: 2, parameters: {double: true, norm: true, tail: .5},
      preset: tb([[0, 48, 1]], [[0, 1, 1, 2, .5]])},
    {name: 'first time not 0 rejected', mode: 1, preset: tb([[.5, 220, 1]], [[0, 1, 1]]), problem: 'The first filter timepoint must be at time 0 (CDP: “first time value … must be zero”).'},
    {name: 'partial below 1 rejected', mode: 1, preset: tb([[0, 220, 1]], [[0, .5, 1]]), problem: 'Partials timepoint 1, partial 1: partial number 1 to 220500.'},
    {name: 'VARIBANK2-002 between breakpoints: pitch falls while the partial rises', mode: 1, preset: tb([[0, 20000, 1], [1, 2000, 1]], [[0, 1, 1], [1, 10, 1]]),
      problem: /^CDP fault VARIBANK2-002: at 0\.\d+ s a filter lies at/},
    {name: 'VARIBANK2-002 filter above nyquist blocked', mode: 1, preset: tb([[0, 15000, 1]], [[0, 1, 1, 2, 1]]),
      problem: 'CDP fault VARIBANK2-002: at 0 s a filter lies at 30000 Hz (pitch × partial), above the nyquist frequency 22050 Hz. CDP does not check this and writes an output that grows without limit. Lower the pitch or the partial number.'},
    {name: 'response, partials 1, 2, 3', noise: 12, mode: 1, parameters: {tail: 0}, preset: tb([[0, 220, 1]], [[0, 1, 1, 2, .5, 3, .25]]),
      response: [110, 220, 330, 440, 550, 660, 1000, 3000]},
    {name: 'response, VARIBANK2-001 partial 1 = 2', noise: 12, mode: 1, parameters: {tail: 0}, preset: tb([[0, 220, 1]], [[0, 2, 1, 3, .5]]),
      response: [220, 440, 660, 880, 1320, 2000, 4000]}
  ]
};
