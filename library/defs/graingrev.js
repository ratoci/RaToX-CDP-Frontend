// GRAIN GREV · definition for cdp-lib
// CDP: grain grev 1 inf outf wsiz trof gpcnt             (REVERSE)
//      grain grev 2 inf outf wsiz trof gpcnt repets      (REPEAT)
//      grain grev 3 inf outf wsiz trof gpcnt keep outof  (DELETE)
//      grain grev 4 inf outf wsiz trof gpcnt keep outof  (OMIT: silence)
//      grain grev 5 inf outf wsiz trof gpcnt tstretch    (TIMESTRETCH)
//      grain grev 6 inf out_timesfile wsiz trof gpcnt     (GET)
//      grain grev 7 inf outf in_timesfile wsiz trof gpcnt (PUT)
// Types (cdp2k/parstruct.c): wsiz "d", trof "d", gpcnt "I", repets "I", keep "I", outof "i", tstretch "D".
// Ranges (cdp2k/tklib1.c GREV): wsiz 8/srate×1000 ms to duration/3 ×1000 ms (5), trof 0.000002–0.999998 (0.2),
// gpcnt 1–100 (1), repets 1–100 (2), keep 1–255 (63), outof 2–256 (64), tstretch 0.01–100 (2). Mono sources only.
(function () {
  const G = window.GRAIN_COMMON;
  const count = (id, native, desc, lo, hi, init, modes) => ({id, native, type: 'curve', integer: true, desc, range: [lo, hi], rangeText: lo + '–' + hi, init, view: [lo, Math.min(hi, 16)], modes});
  const fixedOf = (c, id) => { const l = c.curves?.lane(id); return l && !l.curve ? l.value : null; };
  CDP.process({
    key: 'graingrev', ...GRAIN_CMD('grain', 'grev'), title: 'GRAIN GREV', processId: 'cdp.grain.grev',
    paths: G.paths('GREV', 'grain grev'), manual: 'graingrev', dataPanel: true, timeline: G.timeline,
    intro: 'Finds grains (for example syllables) at the troughs of the envelope, cutting at a zero crossing in each trough, with no gate. Groups of gpcnt grains are then reversed, repeated, deleted, silenced, spaced out, listed or placed at given times.',
    modes: [{label: 'Reverse the order of the units'}, {label: 'Repeat each unit'}, {label: 'Delete units (keep N of M)'}, {label: 'Silence units (keep N of M)'},
      {label: 'Time-stretch the gaps, not the grains'}, {label: 'Write the grain positions to a text file'}, {label: 'Place grains at the times in a file'}],
    textResult: m => m === 6, outputPath: m => m === 6 ? '/out.txt' : '/out.wav', outPattern: m => m === 6 ? '^out\\.txt$' : undefined,
    sourceCheck: (_s, c) => c.source && c.source.channels !== 1 ? 'This process works only on mono files.' : '',
    params: [
      {id: 'wsiz', native: 'wsiz', type: 'number', desc: 'Envelope window: about a third of the grains to find', unit: 'ms', range: [(_d, r) => 8 / r * 1000, d => d / 3 * 1000],
        rangeText: '8 samples to a third of the source duration', init: 5},
      {id: 'trof', native: 'trof', type: 'number', desc: 'Trough depth relative to the neighbouring peaks', range: [2e-6, 1 - 2e-6], rangeText: 'above 0 and below 1', init: .2},
      count('gpcnt', 'gpcnt', 'Grains in each unit', 1, 100, 1),
      count('repets', 'repets', 'Repetitions of each unit', 1, 100, 2, [2]),
      count('keep', 'keep', 'Units to keep in each set', 1, 255, 63, [3, 4]),
      {id: 'outof', native: 'outof', type: 'integer', desc: 'Size of each set of units', range: [2, 256], rangeText: '2–256', init: 64, modes: [3, 4]},
      {id: 'tstr', native: 'tstretch', type: 'curve', desc: 'Time-stretch of the gaps', range: [.01, 100], rangeText: '0.01–100', init: 2, view: [.25, 4], modes: [5]}],
    modules: [
      G.map({gate: null, detect: 'grev', grev: ['wsiz', 'trof'], edit: 'times', editModes: [7], timeUnit: 'samples', file: '/times.txt',
        label: 'in_timesfile: the time of each grain in seconds (the page writes sample counts, GREV-001)', init: '0\n0.3\n0.6\n0.9\n1.2\n1.5',
        help: 'Grains found by CDP itself (grain grev 6 with gpcnt 1) at the window and trough settings below. With a fixed gpcnt the labels show the unit of each grain.',
        mark: (i, n, c) => { const g = fixedOf(c, 'gpcnt'); return g > 1 ? 'u' + (Math.floor(i / g) + 1) : ''; }}),
      {use: 'textResult', modes: [6], label: 'Grain positions written by CDP (sample counts, GREV-001)', name: 'grev-positions.txt',
        openIn: [{label: 'Open in GRAIN GREV mode 7 (as seconds)', page: 'GrainGrev.html', file: '/times.txt', mode: 7, type: 'times', settings: ['wsiz', 'trof', 'gpcnt'],
          convert: (text, source) => ({name: 'grev-positions-seconds.txt', text: text.split(/\s+/).filter(Boolean).map(n => Number(n) / source.rate).join('\n') + '\n'})}]}],
    argv: m => ({1: ['wsiz', 'trof', 'gpcnt'], 2: ['wsiz', 'trof', 'gpcnt', 'repets'], 3: ['wsiz', 'trof', 'gpcnt', 'keep', 'outof'], 4: ['wsiz', 'trof', 'gpcnt', 'keep', 'outof'],
      5: ['wsiz', 'trof', 'gpcnt', 'tstr'], 6: ['wsiz', 'trof', 'gpcnt'], 7: ['@module:grainMap', 'wsiz', 'trof', 'gpcnt']}[m]),
    check: (s, c) => [3, 4].includes(c.mode) && c.curves && c.curves.highest('keep') >= s.outof ? 'Keep must stay below outof (' + s.outof + ').' : '',
    notes: [
      G.note('GREV-001', 'Documentation. The manual and usage call the files of modes 6 and 7 “times”; CDP writes and reads sample counts (mode 6 writes 100 for a grain at 100 samples). The Grain map converts mode 6 positions to seconds, and in mode 7 the page keeps seconds in the editor and writes sample counts to the file. “Open in GRAIN GREV mode 7” converts the positions to seconds. A mode 6 file loaded by hand is read as seconds: divide by the sample rate first, or use the file directly in the Data files panel.'),
      G.note('GREV-002', 'CDP accepts only mono sources (“Application doesn’t work with this type of infile”).')]
  });
})();
