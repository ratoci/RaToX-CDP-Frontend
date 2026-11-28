// Render scenarios for FILTER VARIBANK (tests/render.js).
const tb = lines => ({timedBank: {lines: lines.map(([time, ...v]) => ({time, values: v.reduce((a, x, i) => (i % 2 ? a[a.length - 1].push(x) : a.push([x]), a), [])}))}});
module.exports = {
  program: 'filter', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 Hz, defaults', mode: 1, preset: tb([[0, 220, 1, 330, .5], [2, 247, 1, 392, .5]]),
      argv: ['varibank', '1', '/in.wav', '-f/out.wav', '/bank.txt', '20', '1', '-t1'], tables: {'/bank.txt': '0 220 1 330 0.5\n2 247 1 392 0.5\n'}},
    {name: 'mode 2 MIDI, 3 harmonics, rolloff −3 dB, double filtering, tail 0.5', mode: 2, parameters: {hcnt: 3, rolloff: -3, double: true, tail: .5},
      preset: tb([[0, 57, 1], [1, 64, .5], [1.5, 60, 0]]),
      argv: ['varibank', '2', '/in.wav', '-f/out.wav', '/bank.txt', '20', '1', '-t0.5', '-h3', '-r-3', '-d'], tables: {'/bank.txt': '0 57 1\n1 64 0.5\n1.5 60 0\n'}},
    {name: 'first line at 0.5 s, stereo source', wav: 'stereo.wav', mode: 1, preset: tb([[.5, 440, 1], [1.5, 550, 1]])},
    {name: 'normalise with a Q curve (VARIBANK-002: two copies)', mode: 1, parameters: {norm: true, tail: 1}, preset: tb([[0, 300, 1, 900, 1]]),
      automation: {q: {curve: true, points: [[0, 5], [2, 200]]}}},
    {name: 'harmonic above nyquist rejected', mode: 1, parameters: {hcnt: 60}, preset: tb([[0, 440, 1]]),
      problem: 'Harmonics per band (-h): harmonic 60 of band 1 at timepoint 1 lies at 26400 Hz, above the nyquist frequency 22050 Hz. CDP stops with “Filter Harmonic … beyond filter limit”.'},
    {name: 'times out of order rejected', mode: 1, preset: tb([[0, 440, 1], [1, 450, 1], [.5, 460, 1]]), problem: 'Filter timepoint 3: times must increase.'},
    {name: 'MIDI above 127 rejected', mode: 2, preset: tb([[0, 128, 1]]), problem: 'Filter timepoint 1, band 1: pitch (MIDI) -76.24 to 127.'},
    {name: 'response, two bands', noise: 12, mode: 1, parameters: {tail: 0}, preset: tb([[0, 300, 1, 1000, .5]]),
      response: [100, 200, 300, 500, 1000, 1500, 3000, 6000]},
    {name: 'response, 3 harmonics, rolloff −6, Q 8', noise: 12, mode: 1, parameters: {tail: 0, hcnt: 3}, preset: tb([[0, 400, 1]]),
      automation: {q: {curve: false, value: 8}}, response: [100, 400, 600, 800, 1200, 2000, 5000]}
  ]
};
