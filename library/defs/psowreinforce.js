// PSOW REINFORCE · definition for cdp-lib
// CDP: psow reinforce 1 infile outfile reinforcement-data pitch-brkpnt-data [-ddelay] [-s]
//      psow reinforce 2 infile outfile reinforcement-data pitch-brkpnt-data [-wweight]
// Data file (read_reinforcement_data / read_inharmonics_data): one “harmonic level” pair per line. Mode 1: harmonic a whole
// number 2–256 (read with %d, so 2.5 is read as 2), no repeats; mode 2: a number above 1 up to 256, no repeats. level
// above 0 up to 16. Flags: mode 1 -d delay 0–1000 ms (0), -s; mode 2 -w weight 1–256 (4).
// psow.c case PSOW_REINF, for each grain (0–cut 0, cut 0–cut 1 …; the sound after the last grain start is not written):
// mode 1, harmonic h on line m: h copies of the grain × level, at grain start + (m+1) × delay + j × grain length ÷ h
// (j = 0 … h−1; with -s, j = 0 and the copies that fall on a lower harmonic's copies are left out). Mode 2: copies at
// j × grain length ÷ h for j = 1 … while j < h × weight. Two passes: the first finds the peak, the second writes the
// output scaled to a peak of 0.999 when the sum would be louder.
(function () {
  const P = window.PSOW_COMMON;
  const DEF = {1: '2 0.5\n3 0.3\n4 0.2\n', 2: '2.5 0.4\n3.7 0.2\n'};
  // Reads 'harmonic level' pairs; the accepted harmonics depend on the mode.
  function rows(text, mode) {
    const out = [];
    text.split(/\r?\n/).forEach((line, i) => {
      const w = line.trim().split(/\s+/).filter(Boolean); if (!w.length || line.trim().startsWith(';')) return;
      if (w.length !== 2) throw Error('Line ' + (i + 1) + ': give a harmonic number and a level.');
      let h = Number(w[0]); const v = Number(w[1]);
      if (!Number.isFinite(h) || !Number.isFinite(v)) throw Error('Line ' + (i + 1) + ': not a number.');
      if (mode === 1) { h = Math.trunc(h); if (h < 2 || h > 256) throw Error('Line ' + (i + 1) + ': harmonic number must be a whole number from 2 to 256.'); }
      else if (!(h > 1 && h <= 256)) throw Error('Line ' + (i + 1) + ': harmonic number must be above 1, up to 256.');
      if (!(v > 1e-6 && v <= 16)) throw Error('Line ' + (i + 1) + ': level must be above 0, up to 16.');
      if (out.some(r => Math.abs(r.h - h) < 1e-6)) throw Error('Line ' + (i + 1) + ': harmonic ' + h + ' is repeated.');
      out.push({h, v});
    });
    if (!out.length) throw Error('Give at least one “harmonic level” line.');
    return out;
  }
  // The original grains and the added copies for each harmonic, as CDP places them.
  function plan(cuts, c) {
    const r = c.source.rate, mode = c.mode, list = rows(c.module('reinf').text(), mode);
    const D = mode === 1 ? Math.round(c.state.delay * .001 * r) : 0, W = c.state.weight;
    let here = 0, end = 0, copies = 0; const segments = [];
    cuts.forEach((b, n) => {
      const L = b - here; end = Math.max(end, b); segments.push({t0: here / r, t1: b / r, chunk: n});
      list.forEach(({h}, m) => {
        if (mode === 1) for (let j = 0; j < h; j++) { const o = Math.round(here + (m + 1) * D + j * L / h); end = Math.max(end, o + L); copies++; }
        else for (let j = 1; j < h * W; j++) { const o = Math.round(here + j * L / h); end = Math.max(end, o + L); copies++; }
      });
      here = b;
    });
    return {segments, end, copies, list};
  }
  CDP.process({
    key: 'psowreinforce', ...PSOW_CMD('psow', 'reinforce'), title: 'PSOW REINFORCE', processId: 'cdp.psow.reinforce',
    paths: P.paths('REINFORCE', 'psow reinforce'), manual: 'psowreinforce', dataPanel: true, mono: true,
    intro: 'Adds copies of each grain inside the grain, spaced at a fraction of its length, so that the sound gains harmonics (mode 1, whole numbers) or inharmonic partials (mode 2, fractional numbers). The list gives each harmonic number and its level.',
    modes: [{label: 'Harmonics'}, {label: 'Inharmonic partials'}],
    params: [
      {id: 'delay', native: 'delay', flag: '-d', type: 'number', desc: 'Delay of the added harmonics (each line later by this much)', unit: 'ms', range: [0, 1000], rangeText: '0–1000 ms', init: 0, modes: [1], omitWhen: s => !s.delay},
      {id: 'nodup', flag: '-s', type: 'switch', desc: 'Leave out copies that fall on a lower harmonic’s copies (and the copy at the grain start)', modes: [1]},
      {id: 'weight', native: 'weight', flag: '-w', type: 'number', desc: 'Sustain of the inharmonic partials', range: [1, 256], rangeText: '1–256; a very high weight may overflow CDP’s buffers', init: 4, modes: [2]}],
    modules: [...P.modules({
      chunks: (cuts, c) => P.grains(cuts),
      check: (cuts, c) => { try { plan(cuts, c); return ''; } catch (e) { return e.message; } },
      help: 'Grain starts found by CDP with the pitch trace above. Every grain gets its copies; the sound after the last grain start is not written. Drag to pan; Ctrl-wheel zooms.',
      // Predicted output with the number of added copies.
      predict: (list, c) => {
        let p; try { p = plan(c.module('fofMap').cuts, c); } catch (e) { return {segments: [], caption: e.message}; }
        const r = c.source.rate;
        return {segments: p.segments, caption: 'Output ' + Number((p.end / r).toFixed(4)) + ' s (source ' + Number(c.source.d.toFixed(4)) + ' s): ' + list.length + ' grains, ' + p.copies + ' added copies for ' + p.list.length + ' line' + (p.list.length > 1 ? 's' : '') + '.' + (c.mode === 1 && c.state.nodup ? ' With -s some copies are left out; the length is an upper bound.' : '') + ' CDP scales the result to a peak of 0.999 if the sum is louder.'};
      }}),
      {use: 'textFile', key: 'reinf', file: '/reinforce.txt', loadFromPanel: true, rows: 6, init: DEF[1],
        label: 'Reinforcement data (one “harmonic level” line each; mode 1: whole numbers 2–256, mode 2: above 1 to 256; level above 0 to 16)',
        check: (text, c) => { try { rows(text, c.mode); return ''; } catch (e) { return e.message; } }}],
    argv: ['@module:reinf', '@module:pitchTrace', 'delay', 'nodup', 'weight'],
    notes: [...P.NOTES,
      P.note('REINFORCE', 'Mode 1 writes h copies of each grain for harmonic h, the first at the grain start, so the fundamental is reinforced too unless -s is on. -d delays each line of the file by one more delay step than the line before (line 1 by delay, line 2 by 2 × delay …). In mode 1 a fractional harmonic number is cut to a whole number (2.5 is read as 2). The Predicted output matched CDP’s output lengths to the sample on the test voice.')]
  });
})();
