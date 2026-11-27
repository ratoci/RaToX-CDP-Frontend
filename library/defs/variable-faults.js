// VARIABLE_FAULTS · FILTER VARIABLE engine-fault layer (CDP page only).
// MODIFIED EDITOR: the clean definition (defs/variable.js) calls this layer to block settings that make CDP write a
// broken file. Remove this file from Variable.html when the engine is fixed. Register: CDP-interface-modules.md ›
// CDP documentation discrepancy register › FILTER findings.
window.VARIABLE_FAULTS = {
  // VARIABLE-002: the state-variable filter in multifilter() (filters0.c) uses coeff = 2π·frq/srate with damping =
  // acuity. Its poles leave the unit circle when coeff² + 2·acuity·coeff ≥ 4; CDP then writes non-finite samples
  // (NaN) from that point on. Checked at the boundary with cdp-wasm 0.7.0 (acuity 1: 8600 Hz runs, 8750 Hz fails).
  unstable(acuity, frq, rate) { const c = 2 * Math.PI * frq / rate; return c * c + 2 * acuity * c >= 4; },
  limitHz(acuity, rate) { return rate / (2 * Math.PI) * (Math.sqrt(acuity * acuity + 4) - acuity); },
  // Returns a message when any combination the engine will reach is unstable. Curves are sampled at their
  // breakpoints and 2000 points between (the engine updates every 128 samples).
  check(ctx) {
    const c = ctx.curves, rate = ctx.rate, d = c.duration, times = new Set([0, d]);
    if (c.problem()) return '';   // out-of-range curve values are reported by the curve editor first
    for (const id of ['acuity', 'frq']) for (const r of c.rows(id)) times.add(r.t);
    for (let i = 0; i <= 2000; i++) times.add(d * i / 2000);
    for (const t of times) {
      const q = c.valueAt('acuity', t), f = c.valueAt('frq', t);
      if (this.unstable(q, f, rate)) return 'CDP fault VARIABLE-002: at ' + CDP.util.seconds(t) + ' the filter frequency ' + CDP.util.fmt(f, 6) + ' Hz is above the stable limit of ' + Math.floor(this.limitHz(q, rate)) + ' Hz for acuity ' + CDP.util.fmt(q, 4) + ' at this sample rate. CDP would write invalid samples. Lower the frequency or the acuity.';
    }
    return '';
  }
};
