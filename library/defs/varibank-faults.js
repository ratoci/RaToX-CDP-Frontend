// FILTER VARIBANK and VARIBANK2 · engine-fault layer. Separate from the definitions so the faithful pages show what CDP does.
// VARIBANK-002: with -n CDP runs the filter twice (output level, then the real pass) and never rewinds the Q table,
// so a plain Q curve gives the real pass the Q values from past the end of the source. Measured with cdp-wasm 0.7.0:
// the real pass starts at table time duration + tail. With a tail above 0 the page writes the curve twice (as BANK-007,
// Q_PASS_COPIES in defs/bank-faults.js); with -t0 the first pass length depends on the sound and the curve cannot be placed.
window.VARIBANK_Q_ROWS = function (rows, s, c) {
  if (!s.norm || !window.Q_PASS_COPIES) return rows;
  const sr = c.rate, frames = Math.round(c.d * sr), tailFrames = Math.round(s.tail * sr);
  return tailFrames > 0 ? window.Q_PASS_COPIES(rows, [(frames + tailFrames) / sr], c) : rows;
};
window.VARIBANK_FAULTS = {
  // VARIBANK2-002: CDP does not check pitch × partial against the nyquist frequency; such a filter is unstable and the
  // output grows without limit (cdp-wasm 0.7.0: peak 1.2e27 for pitch 15000 Hz, partial 2).
  check2(ctx) {
    const m = ctx.module('timedBank'); if (!m || m.problem()) return '';
    const nyq = ctx.rate / 2, lines = m.lines, parts = m.partials;
    for (const f of lines) for (const p of parts) {
      const t = Math.max(f.t, p.t), bad = m.filtersAt(t).find(x => !(x.hz < nyq));
      if (bad) return 'CDP fault VARIBANK2-002: at ' + CDP.util.seconds(t) + ' a filter lies at ' + CDP.util.fmt(bad.hz, 6) + ' Hz (pitch × partial), above the nyquist frequency ' + CDP.util.fmt(nyq, 6) + ' Hz. CDP does not check this and writes an output that grows without limit. Lower the pitch or the partial number.';
    }
    return '';
  }
};
// VARIBANK2-001: CDP builds the filters of each band in place (newfval2(), filters0.c). It first multiplies the band by
// partial 1, then multiplies that result by partial 2, 3 … So partials 2 and up are relative to partial 1, and their
// amplitudes are multiplied by the amplitude of partial 1. With partial 1 = 1 at amplitude 1 (the usual case) nothing changes.
window.VARIBANK2_EXPAND = (bands, parts) => bands.flatMap(b => {
  const base = {hz: b.p * parts[0].p, gain: Math.max(b.a, .001) * Math.max(parts[0].a, .001)};
  return [base, ...parts.slice(1).map(q => ({hz: base.hz * q.p, gain: base.gain * Math.max(q.a, .001)}))];
});
