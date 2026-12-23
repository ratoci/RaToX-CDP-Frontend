// Responses of FILTER FIXED, LOHI and PHASING, ported from the CDP8 source (filter/fltpcon.c, fltprepro.c, filters0.c).
// Each function returns the linear magnitude of the filter at frequency f (Hz), as the engine computes it.
// Also VARIABLE_RESPONSE (FILTER VARIABLE and SWEEPING), moved here from defs/variable.js.
(function () {
  // Magnitude response of CDP's state-variable filter (multifilter(), filters0.c), as the engine runs it:
  // h = acuity·b − l − x;  b −= c·h;  l −= c·b;  notch = l + h;  c = 2π·frq/srate.
  // With u = 1 − z⁻¹:  H = −X / (1 + acuity·c·z⁻¹/u + c²·z⁻¹/u²),  B = −c·H/u,  L = c²·H/u².
  // Mode 1 takes the notch (L + H), mode 2 B, mode 3 L, mode 4 H (VARIABLE-001).
  window.VARIABLE_RESPONSE = function (mode, f, acuity, frq, gain, rate) {
    const c = 2 * Math.PI * frq / rate, w = 2 * Math.PI * f / rate;
    const C = (re, im) => ({re, im}), add = (a, b) => C(a.re + b.re, a.im + b.im), mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
    const div = (a, b) => { const m = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / m, (a.im * b.re - a.re * b.im) / m); }, sc = (a, k) => C(a.re * k, a.im * k);
    const zi = C(Math.cos(w), -Math.sin(w)), u = C(1 - zi.re, -zi.im);
    const H = div(C(-1, 0), add(add(C(1, 0), div(sc(zi, acuity * c), u)), div(sc(zi, c * c), mul(u, u))));
    const B = div(sc(H, -c), u), L = div(sc(H, c * c), mul(u, u)), out = [add(L, H), B, L, H][mode - 1];
    return Math.hypot(out.re, out.im) * gain;
  };
})();
(function () {
  const PII = 3.141592653589793238462643, ROOT2OF2 = 0.7071067811965475244, SPN = 1.65436e-24;
  // |(a0 + a1 z⁻¹ + a2 z⁻²) / (1 + b1 z⁻¹ + b2 z⁻²)| at z = e^{iw}
  function biquad(c, w) {
    const cr = Math.cos(w), ci = -Math.sin(w), c2r = Math.cos(2 * w), c2i = -Math.sin(2 * w);
    const nr = c.a0 + c.a1 * cr + c.a2 * c2r, ni = c.a1 * ci + c.a2 * c2i;
    const dr = 1 + c.b1 * cr + c.b2 * c2r, di = c.b1 * ci + c.b2 * c2i;
    return Math.hypot(nr, ni) / Math.hypot(dr, di);
  }
  // ---- FILTER FIXED: Andy Moorer's shelving and presence filters (fltpcon.c)
  function establish(cf, boost) {
    const a = Math.tan(PII * (cf - 0.25)), asq = a * a, A = 10 ** (boost / 20);
    const F = boost < 6 && boost > -6 ? Math.sqrt(A) : A > 1 ? A / Math.sqrt(2) : A * Math.sqrt(2);
    const F2 = F * F; return {a, asq, A, F, F2, tmp: A * A - F2};
  }
  const tvars = g => { const g2 = g * g, p1 = 1 + g2, s = 2 * ROOT2OF2 * g; return [p1 + s, -2 * (1 - g2), p1 - s]; };
  const bilinear = (a, [t0, t1, t2], asq) => [t0 + a * t1 + asq * t2, 2 * a * (t0 + t2) + (1 + asq) * t1, asq * t0 + a * t1 + t2];
  // Shelving filter coefficients (fltpcon.c). The high shelf is the low shelf with the signs of the middle terms
  // changed.
  function shelve(cf, boost, high) {
    const {a, asq, A, F2, tmp} = establish(cf, boost);
    const gd = Math.abs(tmp) <= SPN ? 1 : ((F2 - 1) / tmp) ** .25, gn = Math.sqrt(A) * gd;
    const tn = tvars(gn), td = tvars(gd); if (high) { tn[1] = -tn[1]; td[1] = -td[1]; }
    const [a0, a1, a2] = bilinear(a, tn, asq), [b0, b1, b2] = bilinear(a, td, asq);
    return {a0: a0 / b0, a1: a1 / b0, a2: a2 / b0, b1: b1 / b0, b2: b2 / b0};
  }
  // Bandwidth after the frequency warping of the bilinear transform.
  function bw2angle(a, bw) {
    const T = Math.tan(2 * PII * bw), a2 = a * a, a4 = a2 * a2; let d = 2 * a2 * T;
    const sn = (1 + a4) * T, cs = 1 - a4, mag = Math.hypot(sn, cs); d /= mag;
    const delta = Math.atan2(sn, cs), asnd = Math.asin(d); let theta = .5 * (PII - asnd - delta); const tmp = .5 * (asnd - delta);
    if (tmp > 0 && tmp < theta) theta = tmp; return theta / (2 * PII);
  }
  // Presence (peak) filter coefficients.
  function presence(cf, boost, bw) {
    const {a, asq, A, F2, tmp} = establish(cf, boost), C = 1 / Math.tan(2 * PII * bw2angle(a, bw));
    const ad = Math.abs(tmp) <= SPN ? C : Math.sqrt(C * C * (F2 - 1) / tmp), an = A * ad;
    const b0 = 1 + asq + ad * (1 - asq);
    return {a0: (1 + asq + an * (1 - asq)) / b0, a1: 4 * a / b0, a2: (1 + asq - an * (1 - asq)) / b0, b1: 4 * a / b0, b2: (1 + asq - ad * (1 - asq)) / b0};
  }
  // mode 1 low shelf, 2 high shelf, 3 band (presence); prescale scales the input
  window.FIXED_COEFFS = (mode, boost, frq, bw, rate) => mode === 3 ? presence(frq / rate, boost, bw / rate) : shelve(frq / rate, boost, mode === 2);
  window.FIXED_RESPONSE = (f, mode, boost, frq, bw, prescale, rate) => prescale * biquad(window.FIXED_COEFFS(mode, boost, frq, bw, rate), 2 * Math.PI * f / rate);

  // ---- FILTER LOHI (fltprepro.c: establish_order_of_filter, calculate_filter_poles_lphp; filters0.c: lphp_filt_chan)
  // Returns the sections CDP computes, the order it reports, and whether it is a low-pass.
  window.LOHI_DESIGN = function (atten, pass, stop, rate) {
    const nyq = rate / 2, low = pass < stop;
    const fp = Math.PI * (low ? pass : nyq - pass) / rate, fs = Math.PI * (low ? stop : nyq - stop) / rate;
    const tp = Math.tan(fp), tc = Math.tan(fs), tt = (tc / tp) ** 2;
    const g = Math.exp(Math.abs(atten) * Math.log(10) / 10) - 1, xx = Math.log(g) / Math.log(tt);
    let yy = Math.floor(xx); if (xx - yy === 0) yy -= 1;
    let order = yy + 1; if (order <= 1) order = 2;
    let cnt = Math.floor(order / 2); const reported = 2 * cnt; cnt = Math.min(cnt, 200);   // FLT_LBF (filtcon.h)
    const ss = Math.PI / (2 * 2 * cnt), sign = low ? -1 : 1, sections = [];
    for (let k = 0; k < cnt; k++) {
      const aa = -Math.sin((2 * (k + 1) - 1) * ss), tp2 = tp * tp, cc = 1 - 2 * aa * tp + tp2;
      sections.push({den1: sign * 2 * (tp2 - 1) / cc, den2: -(1 + 2 * aa * tp + tp2) / cc, cn: tp2 / cc});
    }
    return {sections, order: reported, used: 2 * cnt, low, mul: low ? 2 : -2};
  };
  // CDP feeds every section the same input sample and keeps only the last section's output (LOHI-002):
  // y = cn·x + den1·y⁻¹ + den2·y⁻² + mul·cn·x⁻¹ + cn·x⁻²
  window.LOHI_RESPONSE = function (f, design, prescale, rate, cascade) {
    const w = 2 * Math.PI * f / rate, one = s => biquad({a0: s.cn, a1: design.mul * s.cn, a2: s.cn, b1: -s.den1, b2: -s.den2}, w);
    if (!design.sections.length) return prescale;
    return prescale * (cascade ? design.sections.reduce((m, s) => m * one(s), 1) : one(design.sections.at(-1)));
  };

  // ---- FILTER PHASING (filters0.c: allpass): H = (−g + z^−D) / (1 − g z^−D); mode 2 output = (prescale·H + 1) / 2
  window.PHASING_SAMPLES = (ms, rate) => Math.max(1, Math.round(ms / 1000 * rate));
  // FILTER PHASING: gain at frequency f. Mode 1 is the allpass alone, mode 2 the mix of allpass and source.
  window.PHASING_RESPONSE = function (f, mode, gain, ms, prescale, rate) {
    const D = window.PHASING_SAMPLES(ms, rate), w = 2 * Math.PI * f / rate * D, cr = Math.cos(w), ci = -Math.sin(w);
    const nr = -gain + cr, ni = ci, dr = 1 - gain * cr, di = -gain * ci, den = dr * dr + di * di;
    const hr = (nr * dr + ni * di) / den, hi = (ni * dr - nr * di) / den;
    return mode === 1 ? prescale * Math.hypot(hr, hi) : Math.hypot((prescale * hr + 1) / 2, prescale * hi / 2);
  };
})();
// ---- FILTER SWEEPING (filters0.c: do_sweep_filter, getfrq; fltpcon.c: convert_sfrq, phase conversion)
// Every 128-sample block CDP takes frq = lofrq + (hifrq − lofrq)·(cos θ + 1)/2, then advances θ by
// 2π·sweepfrq·128/srate. θ starts at (phase + 0.5)·2π, so phase 0 starts at lofrq and 0.5 at hifrq. Breakpoint
// values move by a constant ratio per block (as in VARIABLE). sweepfrq 0 is replaced by FLT_MINSWEEP.
(function () {
  // Value of a lane at time t with a constant ratio between timepoints; a straight line where a value is 0.
  const geomAt = (rows, t) => {
    if (t <= rows[0].t) return rows[0].v;
    for (let i = 1; i < rows.length; i++) if (t <= rows[i].t) {
      const a = rows[i - 1], b = rows[i]; if (b.t === a.t) return b.v;
      const k = (t - a.t) / (b.t - a.t); return a.v > 0 && b.v > 0 ? a.v * (b.v / a.v) ** k : a.v + (b.v - a.v) * k;
    }
    return rows.at(-1).v;
  };
  window.FILTER_GEOM_AT = geomAt;
  // rows: {lo, hi, swp} breakpoint rows ([{t, v}]); returns {times, frq} sampled once per block up to `seconds`.
  window.SWEEP_PATH = function (rows, phase, rate, seconds, minSweep) {
    const block = 128 / rate, n = Math.ceil(seconds / block) + 1, times = new Float64Array(n), frq = new Float64Array(n);
    let theta = ((phase + .5) % 1) * 2 * Math.PI;
    for (let k = 0; k < n; k++) {
      const t = k * block, lo = geomAt(rows.lo, t), hi = geomAt(rows.hi, t); let s = geomAt(rows.swp, t); if (Math.abs(s) < 1e-12) s = minSweep;
      times[k] = t; frq[k] = lo + (hi - lo) * (Math.cos(theta) + 1) * .5;
      theta = (theta + s * block * 2 * Math.PI) % (2 * Math.PI);
    }
    return {times, frq, at: t => frq[Math.min(n - 1, Math.max(0, Math.floor(t / block)))]};
  };
})();
