(() => {
  const S = SPECTRAL;
  const {el, download, zipFiles} = CDP.util;
  const rows = text => (text || '').split(/\r?\n/).map(line => line.split(';')[0].trim()).filter(Boolean)
    .map(line => line.split(/\s+/).map(Number));
  // Lowest or highest value of a parameter, over its table or its fixed value.
  function extreme(ctx, id, operation) {
    const table = ctx.command().tables['/' + id + '.txt'];
    return table ? rows(table).reduce((a, [, v]) => operation(a, v), operation === Math.min ? Infinity : -Infinity) :
      ctx.curves.valueAt(id, 0);
  }
  // One definition for CLEAN and SUBTRACT.
  function clean(process) {
    const result = S.result(process === 'clean' ? 'Cleaned analysis' : 'Noise-subtracted analysis');
    S.process('SPECNU', 'specnu' + process, 'specnu', process, {
      ...result,
      intro: process === 'clean' ? 'Keep frequencies that remain above the reference noise threshold.' :
        'Keep frequencies that remain above the reference noise threshold and subtract the reference noise amplitude.',
      params: [
        S.number('persist', 'Time above noise threshold', [0, 1000], (...args) => S.hop(...args) * 8000, 'ms'),
        S.number('noisgain', 'Noise reference gain', [1, 40], 2, '×', {common: 'gain'})
      ],
      modules: [...result.modules, {use: 'labelledSources', analysis: true,
        roles: ['Signal analysis (sigfile)', 'Noise analysis (noisfile)']}],
      argv: ['persist', 'noisgain'],
      check(s, {source}) {
        if (source && source.frames < Math.max(1, Math.round(s.persist * .001 * source.frameRate)) + 1)
          return 'File is too short for the persist parameter used.';
        return '';
      }
    });
  }
  // Use the Analysis result for the selected member of the native file set.
  CDP.modules.specnuAnalysisSet = (ctx, opts) => {
    let files = [], select, controls, zip;
    let selected = 'analysis';
    const result = CDP.modules.analysisResult(ctx, {label: () => opts.label, suffix: () => selected});
    // Shows the file chosen in the menu.
    function show() {
      const file = files[Number(select.value)];
      selected = file.name.replace(/\.[^.]+$/, '');
      result.rendered({out: file.bytes});
    }
    return {
      mountResult(holder) {
        select = el('select', {onchange: show});
        zip = el('button', {text: 'Download all as ZIP', onclick() {
          download(ctx.key + '.zip', zipFiles(Object.fromEntries(files.map(f => [f.name, f.bytes]))), 'application/zip');
        }});
        controls = el('div', {class: 'controls', hidden: true}, el('label', {}, 'Analysis file ', select), zip);
        holder.append(controls);
        result.mountResult(holder);
      },
      // Fills the file menu after a render.
      rendered({outs}) {
        files = outs.slice().sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true}));
        select.replaceChildren(...files.map((file, i) => new Option(file.name, i)));
        controls.hidden = files.length < 2;
        show();
        return 'Rendered · ' + files.length + ' analysis ' + (files.length === 1 ? 'file' : 'files');
      },
      get bytes() { return result.bytes; }, get analysis() { return result.analysis; }, hasData: result.hasData, files: () => files
    };
  };
  function analysisSet(label, outPattern) {
    return {...S.result(label), outPattern, modules: [{use: 'specnuAnalysisSet', key: 'textResult', label}]};
  }
  // MODULE: matrix result. The generated matrix as text, together with the sound.
  CDP.modules.specnuMatrixResult = (ctx) => {
    const matrix = CDP.modules.textResult(ctx, {modes: [1], name: 'matrix.txt', label: 'Generated matrix'});
    let files, all;
    return {
      mountResult(holder) {
        matrix.mountResult(holder);
        all = el('button', {text: 'Download all as ZIP', hidden: true, onclick() {
          download('matrix.zip', zipFiles(Object.fromEntries(files.map(f => [f.name, f.bytes]))), 'application/zip');
        }});
        holder.append(all);
      },
      update() {
        matrix.update();
        all.hidden = ctx.mode !== 1 || !files;
      },
      // The render job for the worker function in defs/matrix.js.
      renderJob() {
        const {argv, tables} = ctx.command();
        return {message: {custom: 'matrix', argv, tables, inputs: ctx.inputFiles()},
          commandText: 'matrix ' + argv.join(' '), tables};
      },
      // Shows the matrix file and keeps both outputs.
      rendered(data) {
        if (ctx.mode !== 1) return;
        const file = data.outs.find(f => f.name.endsWith('.txt'));
        if (file) {
          files = data.outs;
          matrix.rendered({out: file.bytes});
          all.hidden = false;
        }
      },
      get text() { return matrix.text; }
    };
  };
  // Second timeline for the held semitone shape, independent of the source clock.
  CDP.modules.specnuShape = ctx => {
    const lane = {id: 'shape', native: 'shape', type: 'curve', desc: 'Fractal shape', unit: 'semitones',
      range: [-12, 12], init: 0, pitch: 'st', rollOnly: true, rollFile: 'steps', alwaysFile: true,
      initialPoints: d => [[0, 0], [d / 2, 3]]};
    const def = {timeline: {init: .5, range: [.0001, 32767]}};
    const {el, $} = CDP.util;
    let shape, fresh = false;
    return {
      mount() {
        const section = CDP.timelineSection(def, 'f', {title: 'Fractal shape · pattern time', oneLane: true});
        $('timelineSection').before(section);
        document.querySelector('main').append(...CDP.timelineDialogs('f'));
        $('fdurationLabel').firstChild.textContent = 'Pattern duration (last time in shape, s) ';
        section.querySelector('.head').after(el('p', {class: 'subtle', text: 'CDP holds each semitone value until the next point. The final time is the pattern duration.'}));
        shape = CDP.curveEditor(def, [lane], ctx, {
          evalLimit: v => v, active: () => true, title: 'FRACTAL SPECTRUM', markChanged: ctx.markChanged,
          update: ctx.update, drawSource: ctx.redrawSource, fitPending: () => false
        }, 'f');
      },
      update() { if (!fresh) { fresh = true; shape.fresh(); } shape.redraw(); },
      problem: () => shape.problem(),
      argument: tables => shape.argument('shape', tables),
      save: () => ({shapeAutomation: shape.snapshot()}),
      restore(preset) {
        if (!shape.valid(preset.shapeAutomation)) throw Error('Invalid fractal shape.');
        fresh = true;
        shape.restore(preset.shapeAutomation);
      }
    };
  };
  window.SPECNU_PLAIN = {analysisSet, clean, extreme, rows};
})();
