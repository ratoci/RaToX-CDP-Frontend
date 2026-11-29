// Standalone TREMOLO, dev/new/tremolo.c.
(() => {
  const {define, curve, integer, sourceClock} = ENVEL;
  define('squeezedtremolo', {
    program: 'tremolo', argv0: 'tremolo', title: 'TREMOLO · WIDTH CONTROLLED',
    intro: 'Apply tremolo and narrow its pulse by raising the modulation contour to an integer power.',
    modes: [{label: 'Linear frequency interpolation'}, {label: 'Logarithmic frequency interpolation'}],
    timeline: sourceClock,
    params: [
      curve('frequency', 'frq', 'Tremolo rate', [0, 500], 15, {unit: 'Hz', group: 'Modulation'}),
      curve('depth', 'depth', 'Tremolo depth', [0, 1], 1, {group: 'Modulation'}),
      curve('gain', 'gain', 'Output gain', [0, 1], 1, {group: 'Level'}),
      integer('fineness', 'fineness', 'Width exponent', [1, 100], 1)
    ],
    argv: ['frequency', 'depth', 'gain', 'fineness']
  });
})();
