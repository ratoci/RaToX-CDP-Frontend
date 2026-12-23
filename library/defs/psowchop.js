// PSOW CHOP · definition for cdp-lib
// CDP: psow chop infile outfile pitch-brkpnt-data time-grain-pairs
// time-grain-pairs: a breakpoint file of “time graincount” lines (graincount 1 to the source length in samples, at most
// 998 lines). Outputs: outfile, outfile_001, outfile_002 … (one more file than lines).
// psow.c case PSOW_CHOP: for each line it finds the grain that contains time (the last grain start at or before it) and
// ends the current file there. The next file starts graincount SAMPLES later, not graincount grains (PSOW-012). A time
// inside the first grain, or before it, makes psow.c read a grain start from before its list (PSOW-011).
(function () {
  const P = window.PSOW_COMMON;
  // Reads the 'time graincount' pairs.
  function pairs(text) {
    const rows = [];
    for (const line of text.split('\n')) {
      const t = line.replace(/;.*/, '').trim(); if (!t) continue;
      const v = t.split(/\s+/).map(Number);
      if (v.length !== 2 || v.some(x => !Number.isFinite(x))) throw Error('Each line needs two numbers: time and graincount (“' + t + '”).');
      rows.push({t: v[0], n: v[1]});
    }
    return rows;
  }
  // The files CDP writes, and the grain chunks it means to skip, in samples.
  function plan(cuts, c) {
    const rows = pairs(c.module('pairs').text()), r = c.source.rate, N = c.source.samples.length, files = [], marks = [];
    let start = 0;
    rows.forEach((row, i) => {
      const j = P.grainAt(cuts, Math.round(row.t * r));
      if (j < 1) throw Error('Line ' + (i + 1) + ': time ' + row.t + ' s is in or before the first grain (starts ' + P.secs(c, cuts[0]) + ', next ' + P.secs(c, cuts[1] ?? N) + '). psow.c then reads a grain start from before its list; use a later time.');
      if (j + row.n > cuts.length) throw Error('Line ' + (i + 1) + ': only ' + (cuts.length - j) + ' grains from ' + row.t + ' s to the end (CDP: “Insufficient segments”).');
      const here = cuts[j];
      if (here < start) throw Error('Line ' + (i + 1) + ': the cut at ' + P.secs(c, here) + ' comes before the start of the current file (' + P.secs(c, start) + '); give the times in order, one grain chunk apart.');
      files.push({a: start, b: here}); marks.push({a: here, b: j + row.n < cuts.length ? cuts[j + row.n] : N, n: row.n});
      start = here + row.n;
    });
    files.push({a: start, b: N});
    return {files, marks};
  }
  const name = i => 'out' + (i ? '_' + String(i).padStart(3, '0') : '') + '.wav';
  CDP.process({
    key: 'psowchop', ...PSOW_CMD('psow', 'chop'), title: 'PSOW CHOP', processId: 'cdp.psow.chop',
    paths: P.paths('CHOP', 'psow chop'), manual: 'psowchop', dataPanel: true, mono: true,
    outputPath: () => '/out.wav', outPattern: '^out(_\\d+)?\\.wav$',
    intro: 'Cuts the sound into several files at grain starts, around the grain chunks named in the time-grain pairs, so that a chunk can be processed on its own (GRAB, INTERP) and the pieces joined again without splices.',
    params: [],
    modules: [...P.modules({
      chunks: (cuts, c) => { try { const p = plan(cuts, c); return [...p.files.map((f, i) => ({...f, label: name(i)})), ...p.marks.map(m => ({...m, kept: false, label: m.n + (m.n > 1 ? ' grains' : ' grain') + ' meant to be skipped'}))].sort((x, y) => x.a - y.a); } catch (e) { return []; } },
      check: (cuts, c) => { try { plan(cuts, c); return ''; } catch (e) { return e.message; } },
      help: 'Grain starts found by CDP with the pitch trace above. The files CDP writes are shaded and named; the darker chunks are the grains named in each line. CDP skips only graincount samples there, not graincount grains. Drag to pan; Ctrl-wheel zooms.',
      // Predicted output: the pieces one after another. CDP writes each to its own file.
      predict: (list, c) => {
        const files = list.filter(ch => ch.kept !== false), r = c.source.rate; let t = 0; const segments = [];
        for (const f of files) { segments.push({t0: t, t1: t + (f.b - f.a) / r, chunk: f.i}); t += (f.b - f.a) / r; }
        return {segments, caption: files.length + ' files, shown one after the other: ' + files.map(f => f.label + ' ' + P.secs(c, f.b - f.a)).join(', ') + '.'};
      }}),
      {use: 'textFile', key: 'pairs', file: '/pairs.txt', loadFromPanel: true, rows: 5, init: '0.3 2\n0.8 1\n',
        label: 'Time-grain pairs (time-grain-pairs: one “time graincount” line per cut, times in order)'},
      {use: 'numberedWavs', label: 'Output file'}],
    // Validate the table before the FOF map tries to schedule its cuts.
    check(_state, ctx) {
      try {
        const rows = pairs(ctx.module('pairs').text());
        if (!rows.length) return 'Give at least one time-grain pair.';
        if (rows.length > 998) return 'CDP takes at most 998 lines.';
        for (const [i, {t, n}] of rows.entries()) {
          if (t < 0) return 'Times must be 0 or more.';
          if (i && t <= rows[i - 1].t) return 'Times must increase (line ' + (i + 1) + ').';
          if (!Number.isInteger(n) || n < 1) return 'graincount must be a whole number, 1 or more (line ' + (i + 1) + ').';
        }
        return '';
      } catch (error) { return error.message; }
    },
    argv: ['@module:pitchTrace', '@module:pairs'],
    notes: [...P.NOTES,
      P.note('PSOW-011', 'Engine. A time in the first grain, or before it, makes psow.c read a grain start from before the start of its list. The page asks for a later time.'),
      P.note('PSOW-012', 'Engine. After each cut the next file should begin after the graincount grains named in the line; psow.c adds graincount to the sample position instead (startsamp = here + seglen, seglen being the count), so the next file begins graincount samples after the cut and the grains stay in it. The FOF map shows both.'),
      P.note('CHOP', 'CDP names the files out.wav, out_001.wav, out_002.wav …; there is one more file than lines.')]
  });
})();
