// STUTTER · definition for cdp-lib
// CDP: stutter stutter infile outfile datafile dur segjoins silprop silmin silmax seed [-ttrans] [-aatten] [-bbias] [-mmindur] [-p]
// datafile: the interior cut times, edited on the source waveform. silmin and silmax are written as 0 when silprop is 0.
CDP.process({
  key: 'stutter', program: 'stutter', argv0: 'stutter', title: 'STUTTER', processId: 'cdp.stutter.stutter',
  paths: {cdp: 'Time domain › EXTEND › STUTTER', soundshaper: 'Soundfile › RE-ORDER › STUTTER', command: 'stutter stutter'},
  manual: 'stutter', engine: ['stutter'],
  intro: 'STUTTER draws segments from the starts of the marked elements. Joined elements extend the available segment length.',
  timeline: {native: 'dur', desc: 'Target output', unit: 's', range: [1, 7200], rangeText: '1–7200 s', init: 20},
  params: [
    {id: 'joins', native: 'segjoins', type: 'integer', desc: 'Maximum joined elements', range: [1, 8], init: 1},
    {id: 'sil', native: 'silprop', type: 'number', desc: 'Silence proportion', range: [0, 1], rangeText: '0–1 in steps of 1/20 in the render', init: 0},
    {id: 'min', native: 'silmin', type: 'number', desc: 'Minimum silence', unit: 's', range: [0, 10], init: .1, value: s => s.sil ? s.min : 0, disabledWhen: s => s.sil === 0},
    {id: 'max', native: 'silmax', type: 'number', desc: 'Maximum silence', unit: 's', range: [0, 10], init: .5, value: s => s.sil ? s.max : 0, disabledWhen: s => s.sil === 0},
    {id: 'seed', native: 'seed', type: 'integer', desc: 'Random seed', range: [0, 256], init: 1, common: 'seed'},
    {id: 'mindur', native: 'mindur', flag: '-m', type: 'number', desc: 'Minimum segment duration', unit: 'ms', range: [8, 250], init: 50},
    {id: 'perm', flag: '-p', type: 'switch', desc: 'Permute elements'},
    {id: 'trans', native: 'trans', flag: '-t', type: 'curve', desc: 'Transposition', unit: 'st', range: [0, 3], init: 0},
    {id: 'atten', native: 'atten', flag: '-a', type: 'curve', desc: 'Attenuation', range: [0, 1], rangeText: '0–1', init: 0},
    {id: 'bias', native: 'bias', flag: '-b', type: 'curve', desc: 'Segment length bias', range: [-1, 1], rangeText: '−1 to +1', init: 0}
  ],
  modules: [{use: 'sourceCuts', modes: [1], gap: .016, inclusive: true, early: true, clearOnNewSource: true, message: 'Enter interior source cuts at least 16 ms apart.',
    label: 'Source cuts (datafile, 0.016 s to source end − 0.016 s, minimum spacing 0.016 s)'}],
  argv: ['@module:sourceCuts', '@duration', 'joins', 'sil', 'min', 'max', 'seed', 'trans', 'atten', 'bias', 'mindur', 'perm'],
  check: (s, c) => s.joins > (CDP.util.$('list').value.trim().split(/\s+/).filter(Boolean).length + 1) ? 'Maximum joined elements exceeds the number of source elements.'
    : c.duration < 1 || c.duration > 7200 ? 'Target output (dur) must be 1–7200 seconds.' : '',
  // Older STUTTER presets: options stored as a flag string, and no mindur or perm.
  importPreset(p) {
    if (p?.parameters && p.process === 'cdp.stutter.stutter') p = {...p, parameters: {mindur: 50, perm: false, ...p.parameters}};
    if (p?.flags?.trim()) {
      p = JSON.parse(JSON.stringify(p));
      for (const token of p.flags.trim().split(/\s+/)) {
        if (token === '-p') { p.parameters.perm = true; continue; }
        const match = /^-([tabm])(.+)$/.exec(token);
        if (!match) throw Error('Unknown legacy option ' + token);
        const id = {t: 'trans', a: 'atten', b: 'bias', m: 'mindur'}[match[1]], value = Number(match[2]);
        if (id !== 'mindur' && match[2] === '/' + id + '.txt' && p.automation?.parameters?.[id]?.curve) continue;
        if (!Number.isFinite(value)) throw Error('Cannot restore legacy option ' + token);
        if (id === 'mindur') p.parameters.mindur = value; else Object.assign(p.automation.parameters[id], {curve: false, value});
      }
    }
    return p;
  }
});
