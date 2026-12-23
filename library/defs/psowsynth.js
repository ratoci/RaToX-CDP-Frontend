// PSOW SYNTH · definition for cdp-lib
// CDP: psow synth 1-5 infile outfile [oscdatafile] pitch-brkpnt-data depth
// depth "D" 0–1 (1). oscdatafile (read_synth_data / get_data_from_tvary_infile, setup_the_special_data_ranges):
// modes 1–2 one “frequency amplitude” (mode 2: “MIDI amplitude”) pair per line; frequency 0.1 Hz to nyquist ÷ 2, MIDI
// up to 127; amplitude 0–1 (dB values such as -6dB are accepted). Modes 3–4: the FILTER VARIBANK layout, each line
// “time frq amp frq amp …”, the same number of pairs on every line, times increasing; amplitudes below 0 are set to 0.
// Mode 5: no file, the synthetic source is noise.
// psow.c case PSOW_SYNTH: for n = 1 … cutcnt, the grain envelope is laid on the synthesised tone at the output position;
// the first step covers 0–cut 1 but the write position only moves by cut 1 − cut 0, so the whole output is early by the
// first grain start, and the part after the last grain start is not written (PSOW-014). depth is read at the output time.
(function () {
  const P = window.PSOW_COMMON;
  const HZ = m => m === 1 || m === 3, VARY = m => m === 3 || m === 4;
  const INIT = {1: '220 0.5\n330 0.3\n440 0.2\n', 2: '57 0.5\n64 0.3\n69 0.2\n', 3: '0 220 0.5 330 0.3\n1 440 0.5 660 0.2\n', 4: '0 57 0.5 64 0.3\n1 69 0.5 76 0.2\n'};
  const level = w => { const m = /^(-?[\d.]+(?:e-?\d+)?)db$/i.exec(w); return m ? 10 ** (Number(m[1]) / 20) : Number(w); };
  function check(text, c) {
    const m = c.mode, lo = HZ(m) ? .1 : 12 * Math.log2(.1 / 440) + 69, hi = HZ(m) ? (c.source?.rate ?? 48000) / 4 : 127;
    const what = HZ(m) ? 'frequency' : 'MIDI pitch', range = HZ(m) ? '0.1 Hz to ' + hi + ' Hz (nyquist ÷ 2)' : Number(lo.toFixed(2)) + ' to 127';
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith(';')); if (!lines.length) return 'The oscillator file is empty.';
    let cols = 0, last = -1;
    for (let i = 0; i < lines.length; i++) {
      const w = lines[i].split(/\s+/), v = w.map(level);
      if (v.some(x => !Number.isFinite(x))) return 'Line ' + (i + 1) + ': not a number.';
      if (!VARY(m)) {
        if (w.length !== 2) return 'Line ' + (i + 1) + ': give one ' + what + ' and one amplitude.';
        if (v[0] < lo || v[0] > hi) return 'Line ' + (i + 1) + ': ' + what + ' must be ' + range + '.';
        if (v[1] < 0 || v[1] > 1) return 'Line ' + (i + 1) + ': amplitude must be 0–1.';
      } else {
        if (i === 0) { cols = w.length; if (cols < 3 || (cols - 1) % 2) return 'Line 1: give a time, then ' + what + '–amplitude pairs.'; }
        else if (w.length !== cols) return 'Line ' + (i + 1) + ': every line needs ' + cols + ' values, like line 1.';
        if (v[0] < 0) return 'Line ' + (i + 1) + ': times cannot be negative.';
        if (i && v[0] <= last) return 'Line ' + (i + 1) + ': times must increase.';
        last = v[0];
        for (let k = 1; k < cols; k += 2) if (v[k] < lo || v[k] > hi) return 'Line ' + (i + 1) + ': ' + what + ' must be ' + range + '.';
      }
    }
    return '';
  }
  CDP.process({
    key: 'psowsynth', ...PSOW_CMD('psow', 'synth'), title: 'PSOW SYNTH', processId: 'cdp.psow.synth',
    paths: P.paths('SYNTH', 'psow synth'), manual: 'psowsynth', dataPanel: true, timeline: P.timeline, mono: true,
    intro: 'Lays the grain envelopes of the voice on a synthesised sound: fixed oscillators (modes 1–2), oscillators that change over time in the FILTER VARIBANK layout (modes 3–4), or noise (mode 5). depth sets how strongly the grains shape the synthesised sound.',
    modes: [{label: 'Oscillators, frequency in Hz'}, {label: 'Oscillators, MIDI pitch'}, {label: 'Changing oscillators, Hz (varibank)'}, {label: 'Changing oscillators, MIDI (varibank)'}, {label: 'Noise'}],
    params: [{id: 'depth', native: 'depth', type: 'curve', desc: 'Depth of the grain envelopes on the synthesised sound', range: [0, 1], rangeText: '0–1', init: 1, view: [0, 1]}],
    modules: [...P.modules({
      chunks: (cuts, c) => P.grains(cuts),
      help: 'Grain starts found by CDP with the pitch trace above. Each grain gives its envelope to the synthesised sound. Drag to pan; Ctrl-wheel zooms.',
      // Predicted output: the same grains, moved to start at 0.
      predict: (list, c) => {
        const r = c.source.rate, s0 = list.length ? list[0].b : 0, segments = [];
        list.forEach((g, i) => { if (i) segments.push({t0: (g.a - s0) / r, t1: (g.b - s0) / r, chunk: i}); });
        if (segments.length) segments[0] = {t0: 0, t1: segments[0].t1, chunk: 0};
        const end = list.length ? (list.at(-1).b - s0) / r : 0;
        return {segments, caption: 'Output ' + Number(end.toFixed(4)) + ' s (source ' + Number(c.source.d.toFixed(4)) + ' s): CDP writes everything ' + P.secs(c, s0) + ' early (the first grain start) and stops at the last grain start.'};
      }}),
      {use: 'textFile', key: 'osc', file: '/osc.txt', modes: [1, 2, 3, 4], loadFromPanel: true, rows: 6, init: INIT[1], initFor: m => INIT[m] || INIT[1],
        label: 'Oscillator data (oscdatafile). Modes 1–2: one “frequency amplitude” line per oscillator (mode 2: MIDI pitch). Modes 3–4: “time frq amp frq amp …” lines, as for FILTER VARIBANK. Amplitude 0–1 or in dB (-6dB).',
        check: check}],
    argv: ['@module:osc', '@module:pitchTrace', 'depth'],
    notes: [...P.NOTES,
      P.note('PSOW-014', 'Engine. The first step of the SYNTH loop covers the sound from 0 to the second grain start, but the write position moves on only by the length of that grain, so the whole output is early by the time of the first grain start (14 ms on the test voice; measured against the source envelope). The loop also reads one cut past the end of its list (as in PSOW SPLIT), so the sound after the last grain start is not synthesised. The Predicted output shows the shift.'),
      P.note('SYNTH', 'In modes 3 and 4 CDP adds a line at time 0 if the file starts later, and holds the last line to the end. The amplitudes of a varibank file are not limited to 1.')]
  });
})();
