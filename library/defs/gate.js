(() => {
  const {define, modes, field} = HOUSEKEEP;
  define('gate', {
    program: 'gate', mono: true,
    modes: modes('Replace low-level sound with silence', 'Edit low-level sound out'),
    intro: 'Gate a mono WAV at the chosen level. Mode 1 retains the original duration. Mode 2 removes the low-level sections and shortens the file.',
    params: [field('gate', 'gatelevel', 'Gate level', [-96, 0], -26, {unit: 'dB', note: 'linear amplitude must exceed 1 / sample rate'})],
    argv: ['gate'],
    check: (s, {rate}) => 10 ** (s.gate / 20) <= 1 / rate
      ? 'Choose a gate above ' + CDP.util.fmt(-20 * Math.log10(rate), 5) + ' dB for this sample rate.' : '',
    notes: [{id: 'GATE-001', text: 'Mode 1 can print a truncation warning in the WASM log even when it returns a complete WAV with the original frame count.'}]
  });
})();
