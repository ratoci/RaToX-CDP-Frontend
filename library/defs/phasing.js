// FILTER PHASING · definition for cdp-lib
// CDP: filter phasing mode infile outfile gain delay [-ttail] [-sprescale] [-l]
// Response: allpass (filters0.c: allpass, varidelay_allpass), ported in defs/filter-response.js (PHASING_RESPONSE).
// Ranges from the CDP8 source (tklib1.c, filtcon.h) and checked with cdp-wasm 0.7.0.
CDP.process({
  key: 'phasing', program: 'filter', argv0: 'phasing', title: 'PHASING', processId: 'cdp.filter.phasing',
  plotsBesideTimeline: true,
  paths: {cdp: 'Time domain › FILTER › PHASING', soundshaper: 'not yet verified', command: 'filter phasing'},
  manual: 'phasing', engine: ['filter'], output: '-f',
  intro: 'An allpass filter built from one delay with feedback and feedforward. Mode 1 outputs the allpass signal: the level is unchanged at every frequency, only the phase moves. Mode 2 mixes it with the dry sound, which makes a comb of notches; a changing delay moves the notches (phasing).',
  modes: [{label: 'Allpass filter (phase shift)'}, {label: 'Phasing effect (allpass + dry)'}],
  timeline: {sourceClock: true},
  params: [
    {id: 'gain', native: 'gain', type: 'number', desc: 'Allpass gain', range: [-1, 1], rangeText: '−1 to 1', note: 'mode 2: 1 cancels the output', init: .5},
    {id: 'delay', native: 'delay', type: 'curve', desc: 'Delay', unit: 'ms', range: [(_d, r) => 1000 / r, d => d * 500], rangeText: 'one sample to half the source duration', note: 'rounded to whole samples (PHASING-002)', init: 5, view: [0, 20]},
    {id: 'tail', native: 'tail', flag: '-t', type: 'number', desc: 'Decay tail', unit: 's', range: [0, 20], note: '0 = until the output falls below −96 dB', init: 1},
    {id: 'prescale', native: 'prescale', flag: '-s', type: 'number', desc: 'Input gain', range: [-1, 1], rangeText: '−1 to 1', note: 'mode 2: scales only the allpass part', init: 1, omitWhen: s => s.prescale === 1},
    {id: 'lin', flag: '-l', type: 'switch', desc: 'Linear interpolation of a changing delay', note: 'default: logarithmic'}
  ],
  modules: [{use: 'responsePlot', label: 'Filter response at the timeline cursor',
    response: (f, ctx) => window.PHASING_RESPONSE(f, ctx.mode, ctx.state.gain, ctx.curves.atCursor('delay'), ctx.mode === 2 ? ctx.state.prescale : 1, ctx.rate),
    gain: ctx => ctx.mode === 1 ? ctx.state.prescale : undefined, gainLabel: 'Input gain (prescale)',
    markers: ctx => { const D = window.PHASING_SAMPLES(ctx.curves.atCursor('delay'), ctx.rate); return ctx.mode === 2 ? [{f: ctx.rate / D, label: '1 ÷ delay'}] : []; },
    info: ctx => { const ms = ctx.curves.atCursor('delay'), D = window.PHASING_SAMPLES(ms, ctx.rate); return 'Orange: response at ' + CDP.util.seconds(ctx.curves.cursor) + ' (delay ' + CDP.util.fmt(ms, 5) + ' ms = ' + D + ' samples), from the CDP filter equations. ' + (ctx.mode === 1 ? 'An allpass filter keeps every frequency at the same level: the curve is flat; the sound changes through phase only.' : 'Mode 2 outputs (prescale × allpass + dry) ÷ 2, so 0 dB is the dry level and the notches repeat every ' + CDP.util.fmt(ctx.rate / D, 5) + ' Hz.') + ' 0 dB = unchanged level.'; }}],
  argv: ['gain', 'delay', 'tail', 'prescale', 'lin'],
  notes: [
    {id: 'PHASING-001', text: 'Prescale range. The usage text and manual give 0 to 1; the engine accepts −1 to 1. In mode 2 the prescale multiplies only the allpass part, not the dry sound mixed with it, so it changes the depth of the notches rather than the output level.'},
    {id: 'PHASING-002', text: 'Delay. A fixed delay is rounded to whole samples (at least 1). With a delay curve, each breakpoint value is rounded to whole samples first; between breakpoints the delay moves geometrically (or linearly with -l) and is read with linear interpolation between samples. The engine accepts one sample up to half the source duration; the manual quotes one example range (0.045 to 1644.35 ms).'},
    {id: 'PHASING-003', text: 'Mode 2 level. CDP outputs (allpass + dry) × 0.5, so the peaks stay at the dry level and the notches are −∞ dB only at gain 1 with prescale 1, where the whole output is zero (as the usage text says). The plot uses the same equation and matches white-noise renders outside the deepest notches.'},
    {id: 'PHASING-004', text: 'Documentation. -t (decay tail, 0–20 s, default 1 s; 0 means “until the output falls below −96 dB”) is in the usage text but not in the manual.'}
  ],
  readout: (s, c) => { const ms = c.curves.atCursor('delay'), D = window.PHASING_SAMPLES(ms, c.rate); return 'At cursor · delay ' + CDP.util.fmt(ms, 5) + ' ms = ' + D + ' samples (' + CDP.util.fmt(D / c.rate * 1000, 5) + ' ms)' + (c.mode === 2 ? ' · notches every ' + CDP.util.fmt(c.rate / D, 5) + ' Hz' : ''); }
});
