(() => {
  const {define, field, toggle} = HOUSEKEEP;
  define('endclicks', {
    intro: 'Trim and splice the start, the end, or both, using the gate level to find usable signal.',
    params: [
      field('gate', 'gate', 'Gate level', [0, 1], .02, {unit: 'linear'}),
      field('splice', 'splicelen', 'Splice length', [0, 200], 2, {unit: 'ms', common: 'splice'}),
      toggle('start', '-b', 'Trim the start', {init: true}),
      toggle('end', '-e', 'Trim the end', {init: true})
    ],
    argv: ['gate', 'splice', 'start', 'end'],
    check: s => !s.start && !s.end ? 'Enable trim at the start, the end, or both.' : ''
  });
})();
