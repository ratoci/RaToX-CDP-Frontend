// ENVEL SCALED scales the time axis of the envelope file to the source duration.
(() => {
  const {define, table, tableClock} = ENVEL;
  define('scaled', {
    intro: 'Stretch the authored gain envelope to the length of the source, then apply it.',
    timeline: tableClock,
    params: [table('shape', 'imposed-brkfile', false)],
    argv: ['shape', '@out']
  });
})();
