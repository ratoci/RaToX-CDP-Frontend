// TREMENV, dev/science/tremenv.c.
(() => {
  const {define, number, integer} = ENVEL;
  define('tremenv', {
    program: 'tremenv',
    intro: 'Extract the source envelope and apply tremolo with a narrower pulse after each peak.',
    params: [
      number('rate', 'frq', 'Tremolo rate', [0, 500], 15, {unit: 'Hz'}),
      number('depth', 'depth', 'Tremolo depth', [0, 1], 1),
      integer('window', 'winsize', 'Envelope window', [1, 40], 10, {unit: 'ms'}),
      number('fineness', 'fineness', 'Width exponent', [1, 100], 1)
    ],
    argv: ['rate', 'depth', 'window', 'fineness']
  });
})();
