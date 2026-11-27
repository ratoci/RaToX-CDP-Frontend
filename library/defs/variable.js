// FILTER VARIABLE · definition for cdp-lib
// CDP: filter variable mode infile outfile acuity gain frq [-ttail]
// Modes as the engine outputs them (VARIABLE-001): 1 notch, 2 band-pass, 3 low-pass, 4 high-pass.
// Ranges from the CDP8 source (tklib1.c, filtcon.h) and checked with cdp-wasm 0.7.0.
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
CDP.process({
  key: 'variable', program: 'filter', argv0: 'variable', title: 'VARIABLE', processId: 'cdp.filter.variable',
  paths: {cdp: 'Time domain › FILTER › VARIABLE', soundshaper: 'not yet verified', command: 'filter variable'},
  manual: 'variable', engine: ['filter'], output: '-f',
  intro: 'One state-variable filter whose frequency and acuity can change over the source. Smaller acuity values give a narrower filter. The modes are listed as the engine outputs them (see VARIABLE-001).',
  modes: [{label: 'Notch (band reject)'}, {label: 'Band-pass'}, {label: 'Low-pass'}, {label: 'High-pass'}],
  timeline: {sourceClock: true},
  params: [
    {id: 'acuity', native: 'acuity', type: 'curve', desc: 'Acuity', range: [.0001, 1], rangeText: '0.0001–1', note: 'smaller = narrower', init: .05, view: [.0001, 1]},
    {id: 'gain', native: 'gain', type: 'number', desc: 'Overall gain', range: [.001, 10000], rangeText: '0.001–10000', note: 'rule of thumb: acuity (1/3)ⁿ → gain (2/3)ⁿ', init: 1, common: 'gain'},
    {id: 'frq', native: 'frq', type: 'curve', desc: 'Filter frequency', unit: 'Hz', range: [.1, (_d, r) => r / 2], rangeText: '0.1 Hz to nyquist', init: 440, view: [20, 8000], pitch: 'hz', glissando: true},
    {id: 'tail', native: 'tail', flag: '-t', type: 'number', desc: 'Decay tail', unit: 's', range: [0, 20], note: '0 = until the output falls below −96 dB', init: 1}
  ],
  modules: [{use: 'responsePlot', label: 'Filter response at the timeline cursor',
    response: (f, ctx) => window.VARIABLE_RESPONSE(ctx.mode, f, ctx.curves.atCursor('acuity'), ctx.curves.atCursor('frq'), 1, ctx.rate),
    gain: ctx => ctx.state.gain,
    markers: ctx => [{f: ctx.curves.atCursor('frq'), label: 'frq ' + CDP.util.fmt(ctx.curves.atCursor('frq'), 5) + ' Hz'}],
    info: ctx => 'Orange: response at ' + CDP.util.seconds(ctx.curves.cursor) + ' (acuity ' + CDP.util.fmt(ctx.curves.atCursor('acuity'), 4) + '), from the CDP filter equations. 0 dB = unchanged level. Stable up to ' + Math.floor(window.VARIABLE_FAULTS ? window.VARIABLE_FAULTS.limitHz(ctx.curves.atCursor('acuity'), ctx.rate) : ctx.rate / 2) + ' Hz at this acuity (VARIABLE-002).'}],
  argv: ['acuity', 'gain', 'frq', 'tail'],
  // Monophonic roll on frq: CDP recomputes the filter coefficient once per 128-sample block (BSIZE, filtcon.h), so each
  // held note changes at a block boundary, with a two-point step half a block wide that ends 32 samples before it (VARIABLE-007).
  rollLookupRate: ctx => ctx.rate / 128,
  check: (s, c) => window.VARIABLE_FAULTS ? window.VARIABLE_FAULTS.check(c) : '',
  notes: [
    {id: 'VARIABLE-001', text: 'Mode order. The HTML manual and the mode names in the source (modeno.h) give 1 high-pass, 2 low-pass, 3 band-pass, 4 notch. multifilter() is called with its state arguments in a different order from its declaration (filters0.c), so the engine outputs 1 notch, 2 band-pass, 3 low-pass, 4 high-pass, as the usage text says. This page labels the modes by the engine output. Verified with white-noise renders.'},
    {id: 'VARIABLE-002', text: 'Instability. The filter uses coefficient c = 2π × frq / sample rate with damping = acuity, and is unstable when c² + 2 × acuity × c ≥ 4: about 14 kHz at 44.1 kHz for small acuity, 8.7 kHz for acuity 1. CDP then writes invalid (NaN) samples. MODIFIED EDITOR: the fault layer defs/variable-faults.js blocks such settings.'},
    {id: 'VARIABLE-006', text: 'Mode 1 is a weak notch. multifilter() computes the high-pass term from the previous low-pass and band-pass values, then updates the band-pass, then the low-pass from the new band-pass. In this order the notch output (low-pass + high-pass) has no true zero: at acuity 0.3 the centre is cut by 6.5 dB; at acuity 0.05 it rises by 2 dB instead. The plot shows the response the engine produces (checked against white-noise renders).'},
    {id: 'VARIABLE-003', text: 'Breakpoints. CDP moves frq and acuity geometrically (by a constant ratio per 128-sample block), not linearly. The curve lanes draw straight segments.'},
    {id: 'VARIABLE-004', text: 'Ranges. The manual gives frq 10 Hz to nyquist; the engine accepts 0.1 Hz to nyquist. -t tail is accepted though not documented (default 1 s, 0–20 s). A value above 0 adds exactly that many seconds after the source; 0 means “until the output falls below −96 dB”, checked a buffer at a time, not “no tail”.'},
    {id: 'VARIABLE-007', text: 'Glissando and note roll on frq. Both write ordinary frq breakpoints; CDP needs nothing new. Between two breakpoints CDP moves frq by a constant ratio per 128-sample block (VARIABLE-003), which is a straight line in pitch, so a glissando curve sampled densely is followed closely. CDP sets the filter coefficient only at the start of each 128-sample block, so a note in the roll starts at the next block boundary (2.9 ms at 44.1 kHz), not at the exact time drawn.'},
    {id: 'VARIABLE-005', text: 'Overflow. When a sample exceeds ±1, CDP multiplies the gain by 0.9999 and counts an overflow (reported in the log). Band-pass and low- or high-pass with small acuity boost the filter frequency strongly (see the plot); reduce the gain.'}
  ],
  readout: (s, c) => 'At cursor · frq ' + CDP.util.fmt(c.curves.atCursor('frq'), 6) + ' Hz · acuity ' + CDP.util.fmt(c.curves.atCursor('acuity'), 4)
});
