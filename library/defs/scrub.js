// MODIFY RADICAL 3 (SCRUB) · definition for cdp-lib
// CDP: modify radical 3 infile outfile dur [-hup] [-ldown] [-sstart] [-eend] [-f]
// Both semitone flags are supplied on every run. With -f (one forward stroke) the editor writes its own
// duration allowance, because a short dur can truncate the stroke inside CDP.
(function () {
  const step = c => c.source.channels / c.source.rate;
  const maxDuration = c => Math.min(32767, Math.floor(2147483646 / c.source.channels) / c.source.rate);
  window.SCRUB_DURATION = (s, c) => s.forward ? Math.min(maxDuration(c), Math.ceil(c.source.d / Math.pow(2, s.low / 12)) + 1) : s.duration;
  // Checks the turn boundaries and pitch limits.
  window.SCRUB_CHECK = (s, c) => {
    if (c.fitPending()) return 'Choose how to transfer the turn boundaries to this source.';
    const {early, late, low, high} = s, d = c.source.d, st = step(c);
    if (![early, late, low, high].every(Number.isFinite)) return 'Enter both turn boundaries and both pitch limits.';
    if (early < 0 || early > d - st || late < st || late > d) return 'Turn boundaries must lie within the source, with room for at least one step.';
    if (early > late) return 'Place the early boundary at or before the late boundary.';
    if (low < -96 || high > 96 || low > high) return 'Set ordered pitch limits between −96 and +96 semitones.';
    const dur = SCRUB_DURATION(s, c);
    if (!Number.isFinite(dur) || dur < st || dur > maxDuration(c)) return 'Enter an output duration between ' + Number(st.toPrecision(4)) + ' and ' + Number(maxDuration(c).toFixed(3)) + ' seconds.';
    return '';
  };
})();
CDP.process({
  key: 'scrub', program: 'modify', argv0: 'radical', title: 'SCRUB', processId: 'cdp.modify.radical.3', downloadSuffix: 'scrub', fixedMode: '3',   // one mode of a multi-mode program, without a mode menu
  paths: {cdp: 'Time domain › MODIFY › RADICAL › mode 3', soundshaper: 'Soundfile › EXTEND/SEGMENT › SCRUB', command: 'modify radical 3'},
  manual: 'scrub', engine: ['modify'], output: '-f',
  intro: 'Drag Early and Late on the waveform. CDP scrubs back and forth between them, changing speed within the pitch limits.',
  params: [
    {id: 'duration', native: 'dur', type: 'number', desc: 'Minimum output', unit: 's', range: [0, 32767], init: d => d, common: 'duration',
      disabledWhen: s => s.forward, value: (s, c) => SCRUB_DURATION(s, c)},
    {id: 'high', native: 'up', flag: '-h', type: 'number', desc: 'High', unit: 'semitones', range: [-96, 96], init: 48},
    {id: 'low', native: 'down', flag: '-l', type: 'number', desc: 'Low', unit: 'semitones', range: [-96, 96], init: -48},
    {id: 'early', native: 'start', flag: '-s', type: 'number', desc: 'Early turn boundary', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: () => 0},
    {id: 'late', native: 'end', flag: '-e', type: 'number', desc: 'Late turn boundary', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: d => d},
    {id: 'forward', flag: '-f', type: 'switch', desc: 'Single forward stroke'}
  ],
  argv: ['duration', 'high', 'low', 'early', 'late', 'forward'],
  markers: [
    {id: 'early', label: 'Early', get: s => s.early, set: (s, t, c) => { s.early = Math.max(0, Math.min(t, s.late ?? c.source.d, c.source.d - c.source.channels / c.source.rate)); }, scale: (s, k) => { s.early *= k; }},
    {id: 'late', label: 'Late', get: s => s.late, set: (s, t, c) => { s.late = Math.min(c.source.d, Math.max(t, s.early ?? 0, c.source.channels / c.source.rate)); }, scale: (s, k) => { s.late *= k; }}
  ],
  sourceCheck: (s, c) => SCRUB_CHECK(s, c),
  fitDesc: s => 'Turn boundaries were authored for ' + s.toFixed(3) + ' s.',
  readout: s => { const ratio = v => Number(Math.pow(2, v / 12).toPrecision(4)) + '×'; return 'Range −96 to +96 st' + ([s.low, s.high].every(Number.isFinite) ? ' · ' + ratio(s.low) + ' to ' + ratio(s.high) + ' speed' : ''); },
  // Presets saved by the single-file editor have no sample rate in their reference.
  importPreset: (p, ctx) => p?.process === 'cdp.modify.radical.3' && p.reference && !p.reference.rate ? {...p, mode: 1, reference: {...p.reference, rate: ctx.rate}, automation: null} : p
});
