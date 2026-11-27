// SYNFILT-003: native SYNFILT carries the Q table cursor through level assessment into the final pass.
// The reassessment and analysis tails depend on the signal, so leave the exported breakpoint table unchanged.
CDP.modules.synfiltQFault = function (ctx) {
  const {$, el, cdpNumber} = CDP.util;
  const notice = el('output', {id: 'synfiltQNotice', class: 'subtle msg', for: 'Qmode Qval', hidden: true});

  function update() {
    const lane = ctx.curves?.lane('Q');
    if (!lane) return;
    if (!notice.isConnected) $('Qmode').closest('.lanehead').append(notice);
    notice.hidden = !lane.curve || !lane.points.length;
    if (notice.hidden) return;

    const rows = ctx.curves.rows('Q');
    const lastQ = rows.at(-1).v;
    const lastChange = rows.findLastIndex(row => row.v !== lastQ);
    const bankEnd = ctx.mode === 2
      ? Number(SYNTH_FIELDS.rowsIn(ctx, 'bank').at(-1)?.split(/\s+/)[0])
      : ctx.duration;
    const usesLastQ = lastChange === -1 || rows[lastChange + 1].t <= bankEnd;
    const message = usesLastQ
      ? 'SYNFILT-003 · Expected render Q ' + cdpNumber(lastQ) + ' (final curve value).'
      : 'SYNFILT-003 · A single render Q cannot be predicted. The analysis passes may end before the last Q change.';
    if (notice.textContent !== message) notice.textContent = message;
  }

  return {update};
};
