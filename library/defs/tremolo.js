// ENVEL TREMOLO (two frequency interpolation modes).
(() => {
  const {define, curve, sourceClock} = ENVEL;
  define('tremolo', {
    intro: 'Apply periodic amplitude modulation. Each parameter can be fixed or drawn over the source waveform.',
    modes: [{label: 'Linear frequency interpolation'}, {label: 'Logarithmic frequency interpolation'}],
    timeline: sourceClock,
    params: [
      curve('frequency', 'frq', 'Tremolo rate', [0, 500], 15, {unit: 'Hz', group: 'Modulation'}),
      curve('depth', 'depth', 'Tremolo depth', [0, 1], .25, {group: 'Modulation'}),
      curve('gain', 'gain', 'Output gain', [0, 1], 1, {group: 'Level'})
    ],
    argv: ['frequency', 'depth', 'gain'],
    notes: [ENVEL_FAULTS.tremolo]
  });
})();
