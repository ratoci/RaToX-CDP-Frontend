// TOPANTAIL2 is called as topantail2 topantail.
(() => {
  const {define, number} = ENVEL;
  define('topantail2', {
    program: 'topantail2', argv0: 'topantail',
    intro: 'Locate the beginning and end of the sound with independent level gates, then apply a splice at each boundary.',
    params: [
      number('start', 'startgate', 'Start gate', [0, 1], .05),
      number('end', 'endgate', 'End gate', [0, 1], .05),
      number('splice', 'splicelen', 'Splice length', [2, 200], 15, {flag: '-s', unit: 'ms', common: 'splice'}),
      number('backtrack', 'backtrack', 'Backtrack from the start gate', [0, 1000], 0, {flag: '-b', unit: 'ms'})
    ],
    argv: ['start', 'end', 'splice', 'backtrack']
  });
})();
