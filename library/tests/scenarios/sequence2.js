// SEQUENCE2 scenarios. kind 'score': each case builds a preset on the original page from
// refs (reference MIDI pitch per bank slot, in bank order) and events [slot, time, pitch, gain, limit|null].
module.exports = {
  kind: 'score',
  wavs: ['mono-a.wav', 'mono-b.wav'],
  cases: [
    {name: 'two events, full length', refs: [60, 60], events: [[1, 0, 60, 1, null], [2, .5, 62, 1, null]]},
    {name: 'limits, gains, microtones', refs: [60, 60], events: [[1, 0, 60.5, .25, 1], [2, .5, 62, .5, .3], [1, 1.5, 63, .25, .75], [2, 2.5, 64, .5, null]]},
    {name: 'reference pitches differ', refs: [57, 64.25], events: [[1, 0, 69, 1, null], [2, .25, 52, .8, null], [1, 1, 45, .6, .5]]},
    {name: 'attenuation and splice', refs: [60, 60], atten: .5, splice: 15, events: [[1, 0, 60, 1, .4], [2, .1, 67, 1, .2]]},
    {name: 'unisons at one time', refs: [60, 62], events: [[1, .5, 60, .7, null], [2, .5, 60, .7, null], [1, .5, 60, .3, .25]]},
    {name: 'tiny time (no exponent in score)', refs: [60, 60], events: [[1, 1e-7, 60, 1, null], [2, 2.5e-6, 61, 3e-7, .01]]},
    {name: 'bank order swapped', refs: [48, 72], swap: true, events: [[1, 0, 60, 1, null], [2, .3, 70, 1, .5]]},
    {name: 'three slots, repeated WAV', wavs: ['mono-a.wav', 'mono-b.wav', 'mono-a.wav'], refs: [60, 55, 67], events: [[3, 0, 67, 1, null], [1, .2, 62, 1, null], [2, .4, 50, .5, .6]]},
    {name: 'long score', refs: [60, 60], events: Array.from({length: 40}, (_, i) => [1 + i % 2, i * .113, 48 + (i * 7) % 25, .2 + (i % 5) / 10, i % 3 ? null : .15])},
    {name: 'empty score', refs: [60, 60], events: [], noRender: true}
  ]
};
