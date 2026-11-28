const {pitchWindows} = require('../pitch-windows');
const notes = [[0, 220], [.2, 294], [.4, 392]];

module.exports = {
  program: 'newsynth', generator: true,
  compareAudio(a, b, {mode}) {
    if (mode === 3) return a.length === b.length && a.some(v => v) && b.some(v => v);
    return a.equals(b);
  },
  list: [
    {name: 'additive spectrum with frequency sweep', mode: 1, duration: .15,
      automation: {frq: {curve: true, points: [[0, 220], [.15, 330]]}},
      argv: ['synthesis', '1', '/out.wav', '/spectrum.txt', '44100', '0.15', '/frq.txt']},
    {name: 'wave packets with independent envelope controls', mode: 2, duration: .15, parameters: {hold: true},
      automation: {narrowing: {value: 2}, centring: {value: -.2}}},
    {name: 'additive synthesis follows three held fundamentals', duration: .6, timeline: {pitchRoll: true},
      automation: {frq: {curve: true, points: notes}}, pitchWindows: pitchWindows(notes, .6)},
    {name: 'changing partials', mode: 3, duration: .6, parameters: {chans: 2}},
    {name: 'fractal spikes', mode: 4, duration: .15},
    {name: 'Duffing oscillator', mode: 5, duration: .15},
    // Spectrum editor: the datafile text goes to CDP unchanged.
    {name: 'spectrum at five timepoints with a phase-inverted partial', mode: 1, duration: .4,
      preset: {spectrum: '0 1 1 2 .5 3 .3333 4 .25\n.1 1 1 2 0 3 .3333 4 0\n.2 1 .2 2 .7 3 1 4 .7\n.3 1 1 2 -.5 3 .3333 4 -.25\n.4 1 1 2 .5 3 .3333 4 .25\n'},
      tables: {'/spectrum.txt': '0 1 1 2 .5 3 .3333 4 .25\n.1 1 1 2 0 3 .3333 4 0\n.2 1 .2 2 .7 3 1 4 .7\n.3 1 1 2 -.5 3 .3333 4 -.25\n.4 1 1 2 .5 3 .3333 4 .25\n'}},
    {name: 'inharmonic bell in wave packets', mode: 2, duration: .2,
      preset: {spectrum: '0 1 1 2.76 .6 5.4 .4 8.93 .3 13.34 .2 18.64 .1\n'}},
    {name: 'spectrum: first partial must be 1 in mode 1', mode: 1, duration: .15, preset: {spectrum: '0 2 1 3 .5\n'},
      problem: 'Spectrum datafile (spectrum): Timepoint 1 (0 s): the first partial must be 1 in this mode.'},
    {name: 'spectrum: partial above the Nyquist frequency', mode: 1, duration: .15, preset: {spectrum: '0 1 1 101 .5\n'},
      problem: 'Spectrum datafile (spectrum): Partial 101 at 0 s is at 22220 Hz, above the Nyquist frequency (22050 Hz).'},
    {name: 'rate must be less than half the render', mode: 3, duration: .15,
      problem: 'Mean change interval must be shorter than half the duration.'}
  ]
};
