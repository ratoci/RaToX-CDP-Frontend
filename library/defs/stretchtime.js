(() => {
  const S = SPECTRAL;
  // Mode 1 writes an analysis file; mode 2 writes no file and prints the output length (TSTR_LENGTH, SCREEN_MESSAGE).
  // stretchTimeResult (process-specific): shows the Analysis file result in mode 1 and CDP's printed text in mode 2.
  CDP.modules.stretchTimeResult = (ctx, opts) => {
    const analysis = CDP.modules.analysisResult(ctx, {label: () => 'Stretched analysis', suffix: () => 'stretch-time'});
    const text = CDP.modules.textResult(ctx, {label: 'Output length printed by CDP', name: 'stretch-time-length.txt', modes: [2],
      summary: t => 'Rendered · ' + (t.trim().split(/\r?\n/).pop() || 'no output')});
    let a, b;
    const sync = () => { if (a) a.hidden = ctx.mode !== 1; if (b) b.hidden = ctx.mode !== 2; };
    return {
      mountResult(holder) {
        a = document.createElement('div'); b = document.createElement('div'); holder.append(a, b);
        analysis.mountResult(a); text.mountResult(b); sync();
      },
      rendered: data => ctx.mode === 1 ? analysis.rendered(data) : text.rendered(data),
      update: () => { sync(); text.update?.(); },
      hasData: () => ctx.mode === 1 ? analysis.hasData() : text.hasData(),
      get bytes() { return analysis.bytes; }, get analysis() { return analysis.analysis; }, get text() { return text.text; }
    };
  };
  const base = S.result('StretchTime analysis');
  S.process('STRETCH', 'stretchtime', 'stretch', 'time', {
    ...base,
    intro: 'Stretch or shrink the analysis in time without changing its frequencies. Mode 2 only reports the output length.',
    params: [S.curve('timestretch', 'Time stretch', [0.0001, 10000], 2, '×', {note: 'above 1 lengthens, below 1 shortens'})],
    argv: ['@out', 'timestretch'],
    outputPath: mode => mode === 2 ? '' : '/out.ana',
    modes: S.modes('Stretch the analysis', 'Calculate the output length only'),
    modules: [{use: 'stretchTimeResult', key: 'textResult'}, {use: 'printedResult', modes: [2], name: 'stretch-time-length.txt'}],
    notes: [{id: 'STRETCH-001', text: 'Mode 2 writes no file. CDP prints the output length, which the page shows as text.'}]
  });
})();
