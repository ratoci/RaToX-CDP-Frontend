(() => {
  const {define, integer} = HOUSEKEEP;
  const range = [1, (_d, _r, channels) => Math.min(8, channels)];
  const rangeText = '1 to source channel count, up to 8';
  define('pairex', {
    program: 'pairex',
    intro: 'Extract two different channels as an ordered stereo pair. The command joins their channel numbers into one value (for example 42).',
    params: [
      integer('left', 'pair first digit', 'Left source channel', range, 1, {rangeText, value: s => 10 * s.left + s.right}),
      integer('right', 'pair second digit', 'Right source channel', range, 2, {rangeText})
    ],
    argv: ['left'],
    sourceCheck: (s, {source}) => source.channels <= 2
      ? 'Load a WAV with more than two channels.' : HOUSEKEEP_FAULTS.pairexRight(s, source),
    check: s => s.left === s.right ? 'Choose two different source channels.' : '',
    notes: [{id: 'PAIREX-001', text: 'The engine checks the first channel against the input twice. The editor requires both digits to name channels present in the input.'}]
  });
})();
