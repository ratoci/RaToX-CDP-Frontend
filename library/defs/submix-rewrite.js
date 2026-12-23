// Standard SUBMIX mixfile rewriting pages: range fields and native argv staging.
// Keep these definition helpers separate from the shared page shell.
(function () {
  const active = m => m.doc.items.filter(i => i.kind === 'entry').map(i => i.entry);
  const maxLine = () => Math.max(1, CDP.page?.module('maquette') ? active(CDP.page.module('maquette')).length : 32767);
  // Optional first and last line of the mixfile to change.
  const lines = modes => [
    {id: 'start', flag: '-s', native: 'STARTLINE', desc: 'First sound line', type: 'integer', range: [1, maxLine],
      rangeText: '1 to active sound-line count; 1 = first, comments and muted lines excluded', init: 1, modes,
      omitWhen: s => s.start === 1},
    {id: 'end', flag: '-e', native: 'ENDLINE', desc: 'Last sound line', type: 'integer', range: [1, maxLine],
      rangeText: 'first to last active sound line, inclusive; blank = last', init: null, optional: true, modes}
  ];
  const selected = (m, s) => active(m).slice(s.start - 1, s.end ?? undefined);
  const rangeProblem = s => s.end !== null && s.end < s.start ? 'Last sound line (-e) must not precede first sound line (-s).' : '';
  const transformCommand = (cmd, ctx) => {
    const paths = ctx.module('maquette').stagedPaths(); return {...cmd, argv: cmd.argv.filter(a => !paths.has(a))};
  };
  // Settings shared by the pages that rewrite a mixfile as text.
  const page = (name, options = {}) => {
    const key = 'submix' + name.toLowerCase(), S = window.SUBMIX_COMMON;
    return {key, ...SUBMIX_CMD('submix', name.toLowerCase()), title: 'SUBMIX ' + name,
      processId: 'cdp.submix.' + name.toLowerCase(), paths: S.paths(name, 'submix ' + name.toLowerCase()),
      manual: key, input: 'none', textResult: true, outputPath: () => '/out.mix', outPattern: '^out\\.mix$',
      renderLabel: 'Write mixfile', transformCommand, ...options};
  };
  const modules = (opts = {}, extra = []) => [
    {use: 'maquette', format: 'standard', output: true, inspectButtons: false, ...opts},
    ...extra, {use: 'textResult', name: 'output.mix'}
  ];
  window.SUBMIX_REWRITE = {active, maxLine, lines, selected, rangeProblem, page, modules};
})();
