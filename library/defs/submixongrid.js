// SUBMIX ONGRID · standard mixfile output.
// ap_mix.c read_mixgrid_file: nondecreasing nonnegative times, x-marked subset, at least one time per sound.
(function () {
  const S = window.SUBMIX_COMMON;
  // Reads the grid file. After the first line marked with x, only marked times are used.
  function grid(text, count) {
    const marks = []; let marked = false, previous = 0, selected = 0, problem = '';
    for (const [i, line] of String(text).split(/\r?\n/).entries()) {
      const word = line.trim().split(/\s+/)[0]; if (!word) continue;
      const x = word.startsWith('x');
      if (x && !marked) { marked = true; previous = 0; selected = 0; marks.forEach(m => { m.used = false; }); }
      const m = (x ? word.slice(1) : word).match(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
      const time = m ? Number(m[0]) : NaN;
      if (marked && !x) { if (Number.isFinite(time) && time >= 0) marks.push({time, used: false}); continue; }
      if (!Number.isFinite(time) || time < 0) { problem = 'Grid line ' + (i + 1) + ': time must be a nonnegative number (s).'; break; }
      if (selected && time < previous) { problem = 'Grid line ' + (i + 1) + ': selected times must be in ascending order.'; break; }
      marks.push({time, used: selected < count}); previous = time; selected++;
    }
    if (!problem && selected < count) problem = 'Grid needs at least one selected time per sound (' + selected + ' times for ' + count + ' sounds).';
    return {marks, problem};
  }
  CDP.process({
    key: 'submixongrid', ...SUBMIX_CMD('submix', 'ongrid'), title: 'SUBMIX ONGRID', processId: 'cdp.submix.ongrid',
    paths: S.paths('ONGRID', 'submix ongrid'), manual: 'submixongrid', input: 'none', dataPanel: 'editor',
    intro: 'Places each listed sound at a grid time. Orange ticks are times used for the loaded sounds; grey ticks are unused grid times.',
    params: [],
    modules: [
      {use: 'textFile', key: 'grid', file: '/grid.txt', label: 'Grid file (gridfile: nonnegative times in s, ascending; x marks used times)', init: '0\n0.5\n', rows: 5, loadFromPanel: true,
        check: (text, ctx) => grid(text, ctx.module('maquette').sounds().length).problem},
      {use: 'maquette', role: 'list', minSounds: 2, output: true, inspectButtons: false,
        gridMarkers: ctx => grid(ctx.module('grid')?.text() || '', ctx.module('maquette').sounds().length).marks},
      {use: 'textResult', name: 'ongrid.mix'}],
    textResult: true, outputPath: () => '/out.mix', outPattern: '^out\\.mix$', renderLabel: 'Write mixfile',
    argv: ['@module:maquette', '@out', '@module:grid'],
    transformCommand: (cmd, ctx) => {
      const paths = ctx.module('maquette').stagedPaths(); return {...cmd, argv: cmd.argv.filter(a => !paths.has(a))};
    },
    notes: [
      S.note('Grid rules', 'CDP reads the first word on every nonblank line. If any time starts with x (no space), it uses only the marked times. Names or numbers after that time stay in the grid text, but CDP ignores them. It refuses too few times and warns about extra times, using only the number of loaded sounds. Equal times are valid.'),
      S.note('First entry', 'The output retains the requested entry times, but SUBMIX MIX skips silence before the first sound. To retain that silence, add a silent sound starting at zero.')
    ]
  });
})();
