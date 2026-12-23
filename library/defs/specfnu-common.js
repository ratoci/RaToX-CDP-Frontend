// SPECFNU, shared by the plain page (defs/specfnu.js) and SPECFNU+ (defs/specfnuplus.js): modes, controls, checks,
// engine notes. SPECFNU.define(extra) builds the page; extra adds or replaces definition fields.
(() => {
  const S = SPECTRAL, {el} = CDP.util;
  const modes = S.modes('Narrow formants', 'Squeeze spectrum', 'Invert formants', 'Rotate formants', 'Spectral negative', 'Suppress formants', 'Generate filter', 'Move formants by', 'Move formants to', 'Arpeggiate', 'Octave shift', 'Transpose', 'Frequency shift', 'Respace partials', 'Pitch invert', 'Pitch exaggerate or smooth', 'Pitch quantise', 'Pitch randomise', 'Randomise partials', 'See spectral envelopes', 'See spectral peaks and troughs', 'Get loudness troughs', 'Sine speech');
  const textModes = [7, 21, 22], analysisModes = modes.map((_, i) => i + 1).filter(m => ![...textModes, 20].includes(m));
  const recolour = [11, 12, 13, 14, 15, 16, 17, 18, 19], pitch = [15, 16, 17, 18];
  const d = (id, desc, range, init, modes, extra = {}) => S.number(id, desc, range, init, '', {modes, ...extra});
  const i = (id, desc, range, init, modes, extra = {}) => d(id, desc, range, init, modes, {type: 'integer', ...extra});
  const c = (id, desc, range, init, modes, extra = {}) => d(id, desc, range, init, modes, {type: 'curve', ...extra});
  const v = (id, flag, desc, modes) => S.toggle(id, flag, desc, {modes});
  const flags = [
    v('zeroTop', '-t', 'Zero spectrum above fourth formant', [1, 8, 9]),
    v('aroundTrough', '-t', 'Squeeze around the trough above centre', [2]),
    v('fundamental', '-f', 'Force fundamental as lowest formant peak', [1, 2, 7, 23]),
    v('flat', '-f', 'Leave negative spectrum unenveloped', [5]),
    v('fill', '-f', 'Fill spectrum top with additional partials', [11, 12, 13, 14]),
    v('short', '-s', 'Use short window for spectral envelope', [1, 2, 3, 4, 6, 7, 8, 9, 10, ...recolour, 20, 21, 23]),
    v('exclude', '-x', 'Exclude non-harmonic partials', [1, 2, 3, 4, 6, 8, 9, 10, ...recolour]),
    v('kill', '-k', 'Suppress harmonic partials', [1, 2, 3, 4, 8, 9]),
    v('silence', '-r', 'Replace unpitched or quiet windows with silence', [1, 2, 3, 4, 8, 9, 10, ...recolour, 23]),
    v('keepAmplitude', '-k', 'Keep relative peak amplitudes', [7]),
    v('inverseAmplitude', '-i', 'Use inverse peak amplitudes', [7]),
    v('narrowBands', '-n', 'Use narrow formant bands', [9]),
    v('down', '-d', 'Arpeggiate downwards', [10, ...recolour]),
    v('cycle', '-c', 'Arpeggiate up and down', [10, ...recolour]),
    v('tieTop', '-T', 'Tie to top of pitch range', [16]),
    v('tieFoot', '-F', 'Tie to foot of pitch range', [16]),
    v('tieMiddle', '-M', 'Tie to middle of pitch range', [16]),
    v('above', '-A', 'Change range above mean', [16]),
    v('below', '-B', 'Change range below mean', [16]),
    v('ornaments', '-o', 'Allow ornaments or fast movement', [17, 18]),
    v('noSmooth', '-n', 'Disable pitch transition smoothing', [17, 18]),
    v('killReshape', '-k', 'Disable formant reshaping', [18]),
    v('peaks', '-P', 'List loudness peaks', [22]),
    v('both', '-B', 'List both troughs and peaks', [22]),
    v('smooth', '-S', 'Smooth between pitches in formant traces', [23])
  ];
  const rows = text => text.split(/\r?\n/).map(row => row.trim()).filter(row => row && !row.startsWith(';'));
  const nums = lines => lines.flatMap(line => line.split(/\s+/).map(Number));
  const midi = value => Number.isFinite(value) && value >= 0 && value <= 127;
  // Checks the pitch-field text: a marker (#HS, #HF, …) and its rows.
  function pitchField(text, ctx, filter = false) {
    if (!filter && [18, 23].includes(ctx.mode) && ['0', '0.0'].includes(text.trim())) return '';
    const lines = rows(text), markerAt = lines.findIndex(row => row.startsWith('#'));
    const marker = lines[markerAt];
    if (!['#HS', '#HF', '#SCALE', '#ELACS', ...(!filter ? ['#THF'] : [])].includes(marker)) return 'Specify a valid pitch-field marker (#HS, #HF, #THF, #SCALE or #ELACS; filter mode excludes #THF).';
    if (filter) {
      const times = nums(lines.slice(0, markerAt));
      if (!times.length) return 'Filter segmentation times must be non-negative and strictly increasing.';
      for (let n = 0; n < times.length; n++) {
        const t = times[n];
        if (!Number.isFinite(t) || t < 0 || (n && t <= times[n - 1])) return 'Filter segmentation times must be non-negative and strictly increasing.';
        if (t >= ctx.d) break; // CDP ignores later boundaries once a time reaches the file end.
      }
    } else if (markerAt !== 0) return 'The pitch-field marker must precede the pitch data.';
    const entries = lines.slice(markerAt + 1), values = nums(entries);
    if (marker === '#THF') {
      const groups = entries.map(row => nums([row]));
      if (!groups.length || groups[0].length < 2 || groups.some(g => g.length !== groups[0].length)) return 'Timed harmonic fields need equal-length time-and-pitch timepoints.';
      if (groups[0][0] !== 0 || groups.some((g, n) => !Number.isFinite(g[0]) || (n && g[0] <= groups[n - 1][0]))) return 'Timed harmonic field times must start at zero and strictly increase.';
      if (groups.some(g => g.slice(1).some(p => !midi(p)))) return 'Pitch values must be MIDI 0–127.';
    } else if (marker === '#SCALE' || marker === '#ELACS') {
      const elastic = marker === '#ELACS', offset = elastic ? 1 : 0;
      if (values.length > 2 + offset || values.some(v => !Number.isFinite(v))) return 'Scale requires at most ' + (2 + offset) + ' numeric values.';
      if (elastic && values[0] !== undefined && (values[0] < 4 || values[0] > 48)) return 'Pseudo-octave size must be 4–48 semitones.';
      if (values[offset] !== undefined && (values[offset] < 1 || values[offset] > 100)) return 'Scale division must be 1–100.';
      if (values[offset + 1] !== undefined && !midi(values[offset + 1])) return 'Reference pitch must be MIDI 0–127.';
    } else if (!values.length || values.some(p => !midi(p))) return 'Pitch values must be MIDI 0–127.';
    return '';
  }
  const zero = text => ['0', '0.0'].includes(text.trim()) ? text.trim() : null;
  // Checks the pairs of the mapping text.
  function mappingProblem(text) {
    if (text.trim() === '0') return '';
    const values = nums(rows(text));
    return values.length && values.length % 2 === 0 && values.every(v => Number.isFinite(v) && Math.abs(v) <= 96) ? '' : 'Mapping requires pairs of intervals from −96 to 96 semitones.';
  }
  const mapping = {...S.textFile('map', 'Interval mapping (map, 0 for none, or pairs of source and target intervals −96 to 96 semitones)', '0'), modes: [15], inline: text => text.trim() === '0' ? '0' : null};
  const field = {...S.textFile('pitchfield', 'Pitch field (#HS, #HF, #THF, #SCALE, #ELACS; MIDI 0–127, scale division 1–100, pseudo-octave 4–48 semitones)', '#HF\n60 64 67\n'), modes: [17]};
  const optionalField = {...S.textFile('hffile', 'Pitch field (hffile, 0 for none, or #HS, #HF, #THF, #SCALE, #ELACS data)', '0'), modes: [18, 23], inline: zero};
  const filter = {...S.textFile('filterdata', 'Filter data (datafile, increasing segmentation times in seconds, then #HS, #HF, #SCALE or #ELACS and pitch data)', '0\n#HF\n60 64 67\n'), modes: [7]};
  // MODULE: SPECFNU result. Text in the data modes, analysis in the others.
  CDP.modules.specfnuResult = ctx => {
    const analysis = CDP.modules.analysisResult(ctx, {label: () => 'Modified analysis', suffix: () => 'specfnu-' + ctx.mode});
    const text = CDP.modules.textResult(ctx, {name: 'specfnu-data.txt'});
    const current = () => textModes.includes(ctx.mode) ? text : analysis;
    let a, t;
    return {
      mountResult(holder) { a = el('div'); t = el('div'); holder.append(a, t); analysis.mountResult(a); text.mountResult(t); },
      update() { if (a) { a.hidden = !analysisModes.includes(ctx.mode); t.hidden = !textModes.includes(ctx.mode); } },
      rendered(data) { return ctx.mode === 20 ? undefined : current().rendered(data); },
      hasData: () => ctx.mode !== 20 && current().hasData(),
      get bytes() { return analysis.bytes; }, get text() { return text.text; }
    };
  };
  const params = [
    c('narrow', 'Narrowing factor', [1, 1000], 2, [1]),
    c('squeeze', 'Squeeze factor', [1, 10], 2, [2]), i('centre', 'Centre formant', [1, 4], 1, [2]),
    c('vibrate', 'Inversion oscillation rate', [0, 300], 0, [3], {unit: 'Hz'}),
    c('rspeed', 'Spectrum rotation rate', [-300, 300], 1, [4], {unit: 'cycles/s'}),
    i('formantlist', 'Formants to suppress', [1, 1234], 1, [6], {rangeText: '1–1234, distinct digits 1–4'}),
    i('filtcnt', 'Maximum peaks per formant', [1, 12], 1, [7]),
    ...[1, 2, 3, 4].map(n => c('mov' + n, 'Formant ' + n + ' displacement', [-8000, 8000], 0, [8], {unit: 'Hz'})),
    ...[200, 1200, 2000, 3200].map((init, n) => c('frq' + (n + 1), 'Formant ' + (n + 1) + ' frequency', [10, 8000], init, [9], {unit: 'Hz'})),
    c('arprate', 'Arpeggiation rate', [-50, 50], 1, [10], {unit: 'Hz'}),
    c('octshift', 'Octave shift', [-4, 4], 1, [11], {integer: true, unit: 'octaves'}),
    c('transpos', 'Transposition', [-48, 48], 1, [12], {unit: 'semitones'}),
    c('frqshift', 'Partial frequency shift', [-1000, 1000], 100, [13], {unit: 'Hz'}),
    c('respace', 'New partial spacing', [1, 1000], 10, [14], {unit: 'Hz'}),
    c('about', 'Pivot pitch (0 uses mean)', [0, 127], 60, [15, 16], {unit: 'MIDI'}),
    c('rang', 'Pitch range factor', [0, 128], 1, [16]),
    c('range', 'Random pitch interval range', [0, 96], 2, [18], {unit: 'semitones'}),
    c('slew', 'Upward to downward variation ratio', [.1, 10], 1, [18]),
    c('rand', 'Partial randomisation', [0, 1], .1, [19]),
    c('sining', 'Degree of sinusoidisation', [0, 1], 1, [23]),
    d('gain', 'Output gain', [.01, 10], 1, analysisModes.filter(m => m !== 23), {flag: '-g', common: 'gain'}),
    i('off', 'Suppress selected formants', [0, 234], 0, [1], {flag: '-o', rangeText: '0–234, distinct digits 1–4 or 0'}),
    d('belowPitch', 'Try to include pitch below MIDI value', [0, 127], 0, [7], {native: 'below', flag: '-b', unit: 'MIDI'}),
    d('locut', 'Low frequency cutoff', [0, 10000], 0, recolour, {flag: '-l', unit: 'Hz'}),
    d('hicut', 'High frequency cutoff', [50, 10000], 2000, recolour, {flag: '-h', unit: 'Hz'}),
    c('arp', 'Arpeggiation rate', [-50, 50], 0, recolour, {native: 'arprate', flag: '-p', unit: 'Hz'}),
    d('lopch', 'Minimum accepted pitch', [4, 127], 4, pitch, {flag: '-b', unit: 'MIDI'}),
    d('hipch', 'Maximum accepted pitch', [4, 127], 127, pitch, {flag: '-t', unit: 'MIDI'}),
    d('syldur', 'Minimum syllable duration', [.05, .5], .08, [22], {flag: '-s', unit: 's'}),
    d('pktrof', 'Minimum peak height above troughs', [.01, .2], .08, [22], {flag: '-p'}),
    d('sinGain', 'Output gain', [.01, 10], 1, [23], {native: 'gain', flag: '-a', common: 'gain'}),
    ...['b','c','d','e'].map((flag,n) => c('amp' + (n + 1), 'Formant ' + (n + 1) + ' gain', [0, 10], 1, [23], {flag: '-' + flag})),
    ...['q','p','o','n'].map((flag,n) => c('qdep' + (n + 1), 'Formant ' + (n + 1) + ' quantisation depth', [0, 1], 0, [23], {flag: '-' + flag})),
    ...flags
  ];
  const digits = n => /^[1-4]+$/.test(String(n)) && new Set(String(n)).size === String(n).length;
  const startValue = (ctx, id) => ctx.curves.rows(id)[0].v;
  const baseModules = [{use: 'specfnuResult', key: 'textResult'}, mapping, field, optionalField, filter];
  // One definition for SPECFNU and Specfnu+; extra holds what differs.
  const define = (extra = {}) => S.process('SPECFNU', extra.key || 'specfnu', 'specfnu', 'specfnu', {
    ...S.result('Modified analysis'), title: 'SPECFNU', paths: {cdp: 'Spectral domain › SPECFNU', command: 'specfnu specfnu'},
    intro: 'Modify the spectral envelope and pitch in relation to four formants, or extract formant and loudness data. Plain faithful page. A dedicated interface for this process is planned.',
    modes, params, dataPanel: true, textResult: mode => mode !== 20,
    // SPECFNU-001 fault layer: the text modes count as complete when they trap after CDP has written the file.
    trapAfter: mode => mode === 22 ? 'INFO: Extracting loudness contour' : [7, 21].includes(mode) ? 'INFO: Writing output' : undefined,
    outputPath: mode => textModes.includes(mode) ? '/out.txt' : mode === 20 ? '/out.wav' : '/out.ana',
    outPattern: '^out\\.(ana|pvx|wav|txt)$',
    modules: baseModules,
    argv: ['@out', '@module:filterdata', '@module:map', '@module:pitchfield', '@module:hffile', ...params.map(p => p.id)],
    check(s, ctx) {
      const m = ctx.mode;
      // Validate the actual data files staged for CDP, including text pasted in the Data files panel.
      if ([7, 15, 17, 18, 23].includes(m)) {
        const tables = ctx.command().tables;
        let issue = '';
        if (m === 7) issue = pitchField(tables['/filterdata.txt'], ctx, true);
        if (m === 15 && '/map.txt' in tables) issue = mappingProblem(tables['/map.txt']);
        if (m === 17) issue = pitchField(tables['/pitchfield.txt'], ctx);
        if ([18, 23].includes(m) && '/hffile.txt' in tables) issue = pitchField(tables['/hffile.txt'], ctx);
        if (issue) return issue;
      }
      if ((m === 1 && s.off !== 0 && !digits(s.off)) || (m === 6 && !digits(s.formantlist))) return 'Suppress parameter must contain distinct digits 1–4.';
      if ([1, 2, 3, 4, 8, 9].includes(m) && s.exclude && s.kill) return 'Suppressing both harmonics and non-harmonics produces zero signal.';
      if (m === 7 && s.keepAmplitude && s.inverseAmplitude) return 'Cannot use peak amplitudes and their inverses together.';
      if ([10, ...recolour].includes(m) && s.down && s.cycle) return 'Cannot arpeggiate downwards and cyclically together.';
      if (recolour.includes(m) && s.locut >= s.hicut) return 'Low frequency cutoff must be below high cutoff.';
      if (pitch.includes(m) && s.lopch >= s.hipch) return 'Minimum pitch must be below maximum accepted pitch.';
      if (m === 18 && startValue(ctx, 'range') === 0) return 'Randomisation range is zero.';
      if ([3, 4].includes(m) && startValue(ctx, m === 3 ? 'vibrate' : 'rspeed') > Math.floor(ctx.source.frameRate)) return 'Rate too high for this analysis data.';
      if ([15, 16].includes(m) && ctx.curves.snapshot().parameters.about.curve && startValue(ctx, 'about') <= 0) return 'Use 0 for mean pitch only as a fixed value.';
      return '';
    },
    notes: [
      {id: 'SPECFNU-001', text: 'Modes 7, 21 and 22 write a text file and then trap ("null function or function signature mismatch"). The cause is in CDP8: complete_output() (cdp2k/writedata.c) closes the text file, and main() in science/specfnu.c then calls superfree() (added in CDP8 2e9185a, 2026), which closes it a second time (cdp2k/dzsetup.c). The text is complete before the trap. When CDP has printed "INFO: Writing output." (modes 7, 21) or "INFO: Extracting loudness contour." (mode 22) before the trap, the page reads the finished file. The CDP command is unchanged.'},
      {id: 'SPECFNU-002', text: 'With the tested 44.1 kHz voice input, analysis sizes of 128 and 256 cause Formant array too small: set_the_specenv_frqs(). A 512-point analysis succeeds for the analysis-output modes. CDP can also report a failed PEAK-data write while returning valid analysis.'},
      {id: 'SPECFNU-003', text: 'Mode 20 produces a pseudo-soundfile for visual display; the pinned engine reports inability to truncate the output file and can return an empty data chunk. With short windows, 512- and 1024-point analyses also hit the buffer-overrun check in formants_see().'},
      {id: 'SPECFNU-004', text: 'The source ranges differ from usage: mode 6 gain is 0.01–10, mode 16 rang is 0–128, and mode 23 formant gains are 0–10. Suppress values are bounded by 234 in mode 1 and 1234 in mode 6.'},
      {id: 'SPECFNU-005', text: 'Mode 23 registers the depth options in the order q, p, o, n for formants 1 through 4, the reverse of the printed usage. The controls follow the source.'},
      {id: 'SPECFNU-006', text: 'The pitch-field reader rounds pseudo-octave size and scale divisions to integers, accepts omitted scale values using its initial defaults, and requires a separate marker timepoint. The page exposes the native inputs.'},
      {id: 'BLUR-002', text: 'Use the same analysis container for native output as for the input to avoid legacy header block-alignment limits.'}
    ],
    ...extra, manual: 'specfnu'
  });
  window.SPECFNU = {define, baseModules, modes, params, textModes, analysisModes, pitchField};
})();
