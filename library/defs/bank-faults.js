// FILTER BANK · engine-fault layer. Separate from the definition so the faithful page shows what CDP does.
// BANK-003: in mode 4 a negative offset can put bands below 0 Hz. CDP's resonator for a negative frequency has a pole
// outside the unit circle: the output is clipped noise (cdp-wasm 0.7.0: 312,090 overflows for lofrq 100, offset −250).
window.BANK_FAULTS = {
  check(ctx) {
    if (ctx.mode !== 4) return '';
    const {hz, problem} = window.BANK_FRQS(4, ctx.state.lof, ctx.state.hif, ctx.state.offset); if (problem) return '';
    const i = hz.findIndex(h => h < 0); if (i < 0) return '';
    const lof = Math.min(ctx.state.lof, ctx.state.hif);
    return 'CDP fault: band ' + (i + 1) + ' would lie at ' + CDP.util.fmt(hz[i], 4) + ' Hz (lofrq × ' + (i + 1) + ' + offset). CDP filters a negative frequency with an unstable resonator and writes clipped noise. Use an offset of at least ' + CDP.util.fmt(-2 * lof, 4) + ' Hz (−2 × lofrq).';
  }
};
// BANK-007: CDP reads the Q breakpoint table on three passes (input level, output level, the real pass) and never
// rewinds it. Measured with cdp-wasm 0.7.0: the real pass starts at table time 2 × duration + tail when the tail is
// above 0. Writing the curve once per pass makes every pass, including the real one, follow it. With -t0 the second
// pass runs until the output dies away, a length that depends on the sound, so the table cannot be placed: the page
// then writes the plain curve and shows the single Q CDP will use.
window.BANK_Q_PASSES = function (rows, s, c) {
  const sr = c.rate, frames = Math.round(c.d * sr), tailFrames = Math.round(s.tail * sr);
  if (!(tailFrames > 0)) return rows;
  return window.Q_PASS_COPIES(rows, [frames / sr, (2 * frames + tailFrames) / sr], c);
};
// One copy of a Q curve per pass of a multi-pass FILTER process: the first at 0, the others at the table times in
// `starts` where each later pass begins (shared by BANK-007 and VARIBANK-002).
window.Q_PASS_COPIES = function (rows, starts, c) {
  const sr = c.rate, B = 128 / sr, M = 256 / sr, L1 = starts[0];
  if (rows.every(n => n.v === rows[0].v) || L1 <= 2 * (M + B)) return rows;
  // Value of the lane at time t as CDP reads it: a constant ratio per second between two timepoints, not a straight
  // line.
  const valueAt = t => {
    const i = rows.findIndex(n => n.t >= t); if (i < 0) return rows.at(-1).v; if (i === 0) return rows[0].v;
    const a = rows[i - 1], b = rows[i]; return b.t === a.t ? b.v : a.v * (b.v / a.v) ** ((t - a.t) / (b.t - a.t));   // CDP: constant ratio per block
  };
  // A pass starts with the filter coefficients of the previous pass's last 128-sample block, so every copy after the
  // first is preceded by its start value, held for two blocks (M) and reached by a one-block step (B).
  const copy = (offset, len) => {
    const head = offset > 0 ? [{t: offset - M, v: rows[0].v}] : [];
    const body = len === undefined ? rows : [...rows.filter(n => n.t < len - M - B - 1e-9), {t: len - M - B, v: valueAt(len - M - B)}];
    return [...head, ...body.map(n => ({t: n.t + offset, v: n.v}))];
  };
  const at = [0, ...starts];
  return at.flatMap((o, i) => copy(o, i + 1 < at.length ? at[i + 1] - o : undefined));
};
