// WAVEFORM MAKE · definition for cdp-lib
// CDP: waveform make 1 infile outfile time cnt | 2 infile outfile time dur | 3 infile outfile time dur balance
// Ranges (science/waveform.c): time 0–source duration (0); cnt 1–256 (1); dur 1–10000 ms (20); balance 0.001–1 (0.3). Mono input.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'waveform', ...SFEDIT_CMD('waveform', 'make'), title: 'WAVEFORM MAKE', processId: 'cdp.waveform.make',
    paths: S.paths('WAVEFORM', 'waveform make'), manual: 'waveform',
    intro: 'Cuts a short piece from a mono sound and joins it to its inversion, giving one symmetrical wave cycle (a wavetable). Mode 3 adds the cut to a sine wave of twice its length.',
    modes: [{label: 'Half-wavesets at a time (cnt)'}, {label: 'Duration at a time (dur)'}, {label: 'Duration imposed on a sine (dur, balance)'}],
    params: [{id: 'time', native: 'time', type: 'number', desc: 'Time in the source where the piece is cut', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: .5},
      {id: 'cnt', native: 'cnt', type: 'integer', desc: 'Number of half-wavesets', range: [1, 256], rangeText: '1–256', init: 8, modes: [1]},
      {id: 'dur', native: 'dur', type: 'number', desc: 'Length of the piece', unit: 'ms', range: [1, 10000], rangeText: '1–10000 ms', init: 20, modes: [2, 3]},
      {id: 'balance', native: 'balance', type: 'number', desc: 'Level of the piece against the sine', range: [.001, 1], rangeText: '0.001–1', init: .3, modes: [3]}],
    markers: [S.marker('time', 'Cut', {secondsOnly: true})],
    argv: m => ({1: ['time', 'cnt'], 2: ['time', 'dur'], 3: ['time', 'dur', 'balance']}[m]),
    sourceCheck: S.mono,
    notes: [S.note('WAVEFORM-001', 'The output is a single wave cycle, a few milliseconds long. It is meant as input for FRACTAL WAVE mode 2 or another wavetable process.')]
  });
})();
