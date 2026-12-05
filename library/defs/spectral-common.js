// Controls shared by analysis-file processes. Ranges follow CDP8's tklib1.c and speccon.h.
(() => {
  const nyq = (_d, rate) => rate / 2;
  const bins = (_d, _rate, _channels, analysis) => analysis?.bins ?? 513;
  const frames = (_d, _rate, _channels, analysis) => analysis?.frames ?? 345;
  const hop = (_d, _rate, _channels, analysis) => analysis ? 1 / analysis.frameRate : 128 / 44100;
  const width = (d, rate, channels, analysis) => nyq(d, rate) / (bins(d, rate, channels, analysis) - 1);
  const number = (id, desc, range, init, unit = '', extra = {}) =>
    ({id, native: id, desc, type: 'number', range, init, unit, ...extra});
  const integer = (id, desc, range, init, unit = '', extra = {}) =>
    number(id, desc, range, init, unit, {...extra, type: 'integer'});
  const curve = (id, desc, range, init, unit = '', extra = {}) =>
    number(id, desc, range, init, unit, {...extra, type: 'curve'});
  const toggle = (id, flag, desc, extra = {}) => ({id, flag, desc, type: 'switch', ...extra});
  const modes = (...labels) => labels.map(label => ({label}));
  const textFile = (key, label, init, check) => ({
    use: 'textFile', key, file: '/' + key + '.txt', label, init, check, loadFromPanel: true
  });
  const result = title => ({
    textResult: true, resultTitle: 'Analysis result', outputPath: () => '/out.ana', outPattern: '^out\\.ana$',
    modules: [{use: 'analysisResult', key: 'textResult', label: () => title}]
  });
  const formants = [
    {id: 'spacing', type: 'choice', desc: 'Envelope spacing', label: 'Envelope spacing (-f frequency or -p pitch)',
      options: ['Frequency channels', 'Bands per octave'], init: 0},
    integer('channels', 'Channels per envelope point', [1, (d, r, c, a) => Math.floor((bins(d, r, c, a) - 1) / 2)],
      (d, r, c, a) => Math.min(4, Math.floor((bins(d, r, c, a) - 1) / 2)), '', {flag: '-f', native: 'N', rangeText: '1 to half the non-DC bins', activeWhen: s => s.spacing === 0}),
    integer('bands', 'Envelope bands per octave', [1, 12], 4, '', {flag: '-p', native: 'N', activeWhen: s => s.spacing === 1}),
    toggle('quick', '-i', 'Quick formant search')
  ];
  const formantArgs = ['channels', 'bands', 'quick'];
  const bound = (id, desc, init, flag) =>
    curve(id, desc, [5, nyq], init, 'Hz', {flag, rangeText: '5 Hz to Nyquist', view: [5, 8000]});
  const report = [
    bound('bt', 'Low search frequency', 5, '-b'), bound('tp', 'High search frequency', nyq, '-t'),
    integer('val', 'Stability window', [2, 4097], 9, 'frames', {flag: '-s'})
  ];
  const reportArgs = ['bt', 'tp', 'val'];
  const process = (family, key, program, argv0, def) => {
    const title = (program + ' ' + argv0).trim().toUpperCase();
    const parts = def.params ?? [], curveParams = parts.filter(p => p.type === 'curve');
    const timeline = curveParams.length ? {sourceClock: true, sectionTitle: 'Analysis timeline'} : undefined;
    const groups = {};
    for (const p of curveParams) {
      const group = p.group || (p.unit === 'Hz' ? 'Frequencies' : 'Other parameters');
      (groups[group] ??= []).push(p.id);
    }
    CDP.process({key, title, processId: 'cdp.' + program + (argv0 ? '.' + argv0 : ''), program, argv0, engine: [program],
      paths: {cdp: 'Spectral domain › ' + family + ' › ' + title, command: [program, argv0].filter(Boolean).join(' ')},
      manual: key, sourceFile: CDP.analysisSource, refreshInitials: true, timeline,
      ...(curveParams.length > 1 ? {groups: {musical: groups}} : {}),
      dataPanel: curveParams.length > 0, ...def, params: parts});
  };
  window.SPECTRAL = {nyq, bins, frames, hop, width, modes, number, integer, curve, toggle, textFile, result,
    formants, formantArgs, report, reportArgs, bound, process};
})();
