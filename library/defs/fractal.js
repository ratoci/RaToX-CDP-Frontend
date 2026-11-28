// DISTORT FRACTAL WAVE · CDP8 dev/standnew/fractal.c (Release 8 lists it under Waveset / Distort; the manual entry is in cdistort.htm)
// CDP: fractal wave 1 inf outf shape     [-mmaxfrac] [-tstr] [-iwarp] [-s] [-o]
//      fractal wave 2 inf outf shape dur [-mmaxfrac] [-tstr] [-iwarp] [-s]
// shape: time-value pairs, times from 0 rising, each value held until the next time, the last time = pattern
// duration (its value is ignored). Mode 1: semitone transpositions (−12 to 12). Mode 2: MIDI pitches (0 to 127).
// -m, -t, -i take breakpoint files, read at infile time (mode 1 default) or outfile time (mode 1 -o, mode 2).
// The shape is edited on its own clock (a second timeline, as SORTER's output spacing), as a Monophonic roll.
(function () {
  const {fmt, el, $} = CDP.util;
  const shapeLanes = [
    {id: 'trans', native: 'shape', type: 'curve', desc: 'Fractal shape', unit: 'semitones', range: [-12, 12], init: 0, view: [-12, 12],
      pitch: 'st', rollOnly: true, rollFile: 'steps', alwaysFile: true, modes: [1], initialPoints: d => [[0, 0], [d / 2, 3]]},
    {id: 'midi', native: 'shape', type: 'curve', desc: 'Fractal shape', unit: 'MIDI', range: [0, 127], init: 60, view: [48, 84],
      pitch: 'midi', rollOnly: true, rollFile: 'steps', alwaysFile: true, modes: [2], colorIndex: 2, initialPoints: d => [[0, 60], [d / 2, 62]]}
  ];
  // Module: the fractal shape on its own pattern clock (process-specific; uses the library's second timeline).
  CDP.modules.fractalShape = function (ctx) {
    const shapeDef = {timeline: {init: .5, range: [.0001, 32767]}};
    let shape = null, fresh = false;
    const lane = () => ctx.mode === 1 ? 'trans' : 'midi';
    function mount() {
      const section = CDP.timelineSection(shapeDef, 'f', {title: 'Fractal shape · pattern time', oneLane: true});
      section.id = 'shapeSection';
      $('timelineSection').before(section);
      document.querySelector('main').append(...CDP.timelineDialogs('f'));
      $('fdurationLabel').firstChild.textContent = 'Pattern duration (last time in shape, s) ';
      section.querySelector('.head').after(el('p', {class: 'subtle', text: 'Each note is one element of the pattern: CDP holds its value until the next note. The pattern is repeated inside every element, then inside every sub-element, down to the smallest time-unit. The pattern duration is the last time written; its value is ignored.'}));
      shape = CDP.curveEditor(shapeDef, shapeLanes, ctx, {
        evalLimit: v => typeof v === 'function' ? v(ctx.d, ctx.rate, 1) : v, active: p => !p.modes || p.modes.includes(ctx.mode), title: 'FRACTAL',
        markChanged: () => ctx.markChanged(), update: () => ctx.update(), drawSource: () => ctx.redrawSource(), fitPending: () => false}, 'f');
    }
    function update() { if (!fresh) { fresh = true; shape.fresh(); } shape.regroup?.(); shape.redraw(); }
    function shapeRows() { const t = {}; const path = shape.argument(lane(), t); return t[path].trim().split('\n').map(r => r.split(' ').map(Number)); }
    function problem() {
      const e = shape.problem(); if (e) return e;
      const rows = shapeRows();
      if (rows.length < 2) return 'The shape needs at least two times.';
      return '';
    }
    return {mount, update, problem, argument: tables => shape.argument(lane(), tables),
      readout: () => { const rows = shapeRows(); return rows.length - 1 + ' element' + (rows.length === 2 ? '' : 's') + ' · pattern ' + fmt(rows.at(-1)[0], 4) + ' s'; },
      save: () => ({shapeAutomation: shape.snapshot()}),
      restore(p) { if (!shape.valid(p.shapeAutomation)) throw Error('Incomplete FRACTAL preset (no shape).'); fresh = true; shape.restore(p.shapeAutomation); },
      sourceLoaded: () => shape.redraw(), get editor() { return shape; }};
  };

  CDP.process({
    key: 'fractal', program: 'fractal', argv0: 'wave', title: 'FRACTAL', processId: 'cdp.fractal.wave',
    manual: 'fractal', engine: ['fractal'], output: '-f', dataPanel: true,
    paths: {cdp: 'Time domain › DISTORT › FRACTAL WAVE', soundshaper: 'not yet verified', command: 'fractal wave'},
    intro: mode => mode === 1
      ? 'Transpose the source by the shape, then by the shape inside every element of the shape, and so on down to the smallest time-unit. Time follows pitch: upward transpositions shorten the result, downward ones lengthen it.'
      : 'Read the source as one wave cycle at the pitches of the shape, fractalised in the same way, for the given duration. Use a mono file holding one cycle (for example made with WAVEFORM).',
    modes: [{label: 'Fractally distort a sound'}, {label: 'Generate from a wave cycle'}],
    timeline: {native: 'dur', desc: 'Output duration', unit: 's', range: [1, 7200], init: 10,
      label: mode => mode === 2 ? 'Output duration (dur, 1–7200 s)' : 'Curve span (s, read at infile time, or outfile time with -o)'},
    params: [
      {id: 'maxfrac', native: 'maxfrac', flag: '-m', type: 'curve', desc: 'Maximum fractalisation', range: [0, 1000], rangeText: '0–1000, 0 = down to the smallest wavelength', init: 4, integer: true, view: [0, 16]},
      {id: 'str', native: 'str', flag: '-t', type: 'curve', desc: 'Time stretch of the pattern', range: [1, 2], init: 1},
      {id: 'warp', native: 'warp', flag: '-i', type: 'curve', desc: 'Interval warping', range: [0, 8], rangeText: '0–8, 0 = off', init: 0},
      {id: 'shrink', flag: '-s', type: 'switch', desc: 'Shrink intervals as the time-scale shrinks'},
      {id: 'otime', flag: '-o', type: 'switch', desc: 'Read the curves at outfile time (default: infile time)', modes: [1]}
    ],
    groups: {musical: {'Fractalisation': ['maxfrac'], 'Pattern': ['str', 'warp']}},
    modules: [{use: 'fractalShape'}],
    argv: mode => mode === 1 ? ['@module:fractalShape', 'maxfrac', 'str', 'warp', 'shrink', 'otime'] : ['@module:fractalShape', '@duration', 'maxfrac', 'str', 'warp', 'shrink'],
    check(state, ctx) {
      if (ctx.mode === 2 && ctx.source && ctx.source.channels !== 1) return 'Mode 2 needs a mono wave cycle.';
      return '';
    },
    readout: (s, c) => c.module('fractalShape').readout(),
    notes: [
      {id: 'FRACTAL-001', text: 'Time stretch (-t): the manual and usage say that 0 turns stretching off, but CDP checks the range 1 to 2 and rejects 0 (“Value (0.000000) out of range”). Use 1 for no stretch. Checked with cdp-wasm 0.7.0.'},
      {id: 'FRACTAL-002', text: 'Mode 2: the end splice (50 ms) is only made when the input file is longer than the splice. A wave cycle is always shorter, so CDP prints “Infile too short to enable endsplice to be made” and the output stops without a fade.'},
      {id: 'FRACTAL-003', text: 'Mode 2: CDP checks the output duration only at the end of each complete pattern, so the output is longer than dur (measured: dur 3 s gave 3.48 s with a 1 s shape).'},
      {id: 'FRACTAL-004', text: 'With maximum fractalisation 0 (CDP’s default) the pattern is fractalised down to the smallest wavelength. The transpositions add up at every level, and CDP stops with “Max pitch after max fractalisation … exceeds limit (127)” (mode 2) or an out-of-range transposition (mode 1, 8 octaves). The manual suggests 10 as a safer maximum; the page starts at 4.'},
      {id: 'FRACTAL-005', text: 'From the source (not measured): in mode 1, the infile time used to read time-varying -m, -t and -i is advanced by an entry of the pattern table that is not its duration (fracpattern[fracsize] instead of the wrap-around time at fracpattern[2 × fracsize]), so curves read at infile time may be read at the wrong times. With -o they are read at outfile time.'},
      {id: 'FRACTAL-006', text: 'This is FRACTAL WAVE. FRACTAL SPECTRUM (the spectral version, under SPECNU in the manual) needs an analysis file and is not part of this page.'}
    ]
  });
})();
