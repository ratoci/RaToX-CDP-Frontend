// FLATTEN, dev/science/flatten.c. A different process from ENVEL WARP mode 7.
(() => {
  const {define, number} = ENVEL;
  define('flatten', {
    program: 'flatten', mono: true,
    intro: 'Equalise the levels of sound elements in a mono source. Element size guides the search for boundaries.',
    params: [
      number('size', 'elementsize', 'Approximate element size', [.001, 100], .4, {unit: 's'}),
      number('shoulder', 'shoulder', 'Level-change shoulder', [20, 50000], 20, {unit: 'ms', rangeText: '20 ms to half element size, at most 50000 ms', common: 'splice'}),
      number('tail', 'tail', 'Tail treated as one element', [0, d => d], 0, {flag: '-t', unit: 's', rangeText: '0 to source duration'})
    ],
    argv: ['size', 'shoulder', 'tail'],
    check: s => s.shoulder > s.size * 500 ? 'The shoulder cannot exceed half the element size.' : ''
  });
})();
