// REPITCH QUANTISE · definition for cdp-lib
// CDP: repitch quantise mode pitchfile outfile q-set [-o]
// Modes 1–2 (get_maxmode P_QUANTISE = 2). q-set: a text file of (possibly fractional) MIDI pitches, separated by spaces or
// on separate lines (PITCHQUANTISE_SET, cdp2k/special.c); -o repeats the set in every octave (parstruct.c "o").
(() => {
  const R = REPITCH;
  const values = c => (c.module('qset')?.text() || '').split(/[\s,]+/).filter(Boolean).map(Number).filter(Number.isFinite);
  // Pitches of the set, repeated in all octaves when that option is on.
  const shown = c => {
    const v = values(c); if (!c.state.octaves) return v;
    const out = new Set(); for (const m of v) for (let k = -11; k <= 11; k++) { const x = m + 12 * k; if (x >= 0 && x <= 127) out.add(x); }
    return [...out];
  };
  R.process('repitchquantise', 'quantise', {
    sourceFile: R.source, modes: R.outputModes, dataPanel: true,
    intro: 'Snap each pitch of the trace to the nearest pitch of a set. The set is drawn on the trace as dashed lines. With “all octaves” CDP repeats the set in every octave. Mode 2 writes the change as a transposition file, for REPITCH TRANSPOSE or TRANSPOSEF mode 4.',
    params: [{id: 'octaves', flag: '-o', type: 'switch', desc: 'Repeat the set in all octaves', init: true}],
    argv: ['@module:qset', 'octaves'],
    outputPath: mode => mode === 2 ? '/out.trn' : '/out.frq', outPattern: '^out\\.(frq|trn)$',
    modules: [
      {use: 'chordInput', files: [1, 2].map(() => ({key: 'qset', unit: 'midi', range: R.midiRange}))},
      {use: 'textFile', key: 'qset', native: 'q-set', file: '/qset.txt', label: 'Pitch set (q-set, MIDI pitches 0–127, fractions allowed)', init: '60 62 64 65 67 69 71\n', loadFromPanel: true,
        check: t => { const v = t.split(/[\s,]+/).filter(Boolean).map(Number); return !v.length ? 'Enter at least one pitch in the set.' : v.some(x => !(x >= 0 && x <= 127)) ? 'Pitches in the set must be MIDI 0–127.' : ''; }},
      {use: 'pitchView', lines: shown},
      {use: 'pitchResult', key: 'textResult', name: mode => R.outName('quantise', mode)}]
  });
})();
