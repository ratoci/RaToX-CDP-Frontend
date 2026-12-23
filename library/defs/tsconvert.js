(function () {
  const {number, option, toggle, tableArg, series, text, requireSeries, numberData, process} = SYNTH_FIELDS;
  const positive = (id, flag, native, desc, unit) => number(id, desc, [Number.MIN_VALUE, Number.MAX_VALUE], null, unit,
    option(flag, {native, blank: 1, rangeText: 'greater than 0' + (unit ? ' ' + unit : '') + ', blank = off'}));
  process('Tsconvert', 'tsconvert', '', {
    intro: 'Map a numeric series into a new range and generate a numeric list or a time–value breakpoint file.',
    outputPath: () => '/out.txt', textResult: true, outPattern: '^out\\.txt$', successCode: 1,
    modules: [series, text('times', 'fixtimes', 'Sample times', 'ascending nonnegative seconds, requires -d', '0 .25 .5 .75\n',
      {flag: '-f', legacyField: '-f', activeWhen: s => s.useTimes}), {use: 'textResult', name: 'tsconvert.txt'}],
    params: [
      number('min', 'Output minimum', [-Number.MAX_VALUE, Number.MAX_VALUE], 0, '', {rangeText: 'any finite value'}),
      number('max', 'Output maximum', [-Number.MAX_VALUE, Number.MAX_VALUE], 1, '', {rangeText: 'any finite value'}),
      positive('compact', '-c', 'minstep', 'Compact steps', ''),
      toggle('rectify', '-r', 'Rectify around mean'),
      toggle('quantise', '-q', 'Quantise'), toggle('deduplicate', '-Q', 'Quantise and suppress repeats'),
      positive('duration', '-d', 'outdur', 'Breakpoint duration', 's'),
      {id: 'useTimes', type: 'switch', label: 'Use sample-time file (-f fixtimes, off/on with -d)'},
      positive('cutoff', '-m', 'maxoutdur', 'Maximum duration', 's'),
      toggle('logarithmic', '-l', 'Logarithmic mapping')
    ],
    argv: [tableArg('series'), '@out', 'min', 'max', 'compact', 'rectify', 'quantise', 'deduplicate',
      'duration', tableArg('times'), 'cutoff', 'logarithmic'],
    check(s, ctx) {
      const error = requireSeries(ctx);
      if (error) return error;
      if ([s.compact !== null, s.rectify, s.quantise, s.deduplicate].filter(Boolean).length > 1) return 'Choose one of compaction, rectification or quantisation.';
      if (s.useTimes) {
        if (s.duration === null) return 'Sample times require a breakpoint duration.';
        const times = numberData(ctx, 'times');
        if (!times.length || times.some((v, i) => !Number.isFinite(v) || v < 0 || (i > 0 && times[i - 1] >= v))) return 'Enter strictly increasing nonnegative sample times.';
      }
      if ([s.compact !== null, s.rectify, s.quantise, s.deduplicate, s.duration !== null, s.useTimes, s.cutoff !== null, s.logarithmic].filter(Boolean).length > 4) {
        return 'CDP fault: use at most four options.';
      }
      return '';
    },
    // Converts a preset of the earlier page.
    convertLegacy(p, {fields}) {
      p.parameters.useTimes = !!fields['-f']?.enabled;
      return p;
    },
    notes: [{id: 'TSCONVERT-001', text: 'The engine reports success with exit status 1 and accepts up to four option arguments.'}]
  });
})();
