// DISTORT CYCLECNT · definition for cdp-lib
// CDP: distort cyclecnt infile
// CDP writes no file: it prints the count. The page runs it in a worker job that keeps CDP's printed text as the result.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.modules.distortCyclecnt = function (ctx) {
    return {renderJob: () => {
      const {argv} = ctx.command(), run = argv.filter(a => a !== '/out.wav');
      return {message: {custom: 'distortCyclecnt', argv: run, tables: {}, inputs: {'/in.wav': ctx.source.bytes}}, commandText: 'distort ' + run.join(' '), tables: {}};
    }};
  };
  CDP.process({
    key: 'distortcyclecnt', ...DISTORT_CMD('distort', 'cyclecnt'), title: 'DISTORT CYCLECNT', processId: 'cdp.distort.cyclecnt',
    paths: D.paths('CYCLECNT', 'distort cyclecnt'), manual: 'distortcyclecnt', textResult: true, renderLabel: 'Count wavecycles',
    intro: 'Counts the wavecycles (stretches between zero crossings of the same direction) in a mono file and prints the number. Other DISTORT processes count in the same way.',
    params: [],
    modules: [{use: 'distortCyclecnt'}, {use: 'textResult', label: 'Text printed by CDP', name: 'cyclecnt.txt',
      summary: text => { const m = /(\d+)\s+wavecycles/i.exec(text) || /(\d+)/.exec(text); return m ? 'Counted · ' + m[1] + ' wavecycles' : 'Counted'; }}],
    argv: [],
    workerCode: function (CUSTOM) {
      CUSTOM.distortCyclecnt = async ({argv, inputs}, run, stdout) => {
        try { await run(argv, inputs, {}, /^out\.wav$/); }
        catch (e) { if (!/wrote no output file/.test(e.message)) throw e; }
        return {outs: [{name: 'cyclecnt.txt', bytes: new TextEncoder().encode(stdout.join('\n') + '\n')}]};
      };
    },
    sourceCheck: D.mono
  });
})();
