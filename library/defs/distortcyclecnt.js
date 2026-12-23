// DISTORT CYCLECNT · definition for cdp-lib
// CDP: distort cyclecnt infile
// CDP writes no file: it prints the count. The page runs it in a worker job that keeps CDP's printed text as the result.
(function () {
  const D = window.DISTORT_COMMON;
  // MODULE: cycle count. Replaces the normal render, because CDP prints the count instead of writing a file.
  CDP.modules.distortCyclecnt = function (ctx) {
    // The render job for the custom worker function below.
    return {renderJob: () => {
      const run = ctx.command().argv;
      return {message: {custom: 'distortCyclecnt', argv: run, tables: {}, inputs: {'/in.wav': ctx.source.bytes}}, commandText: 'distort ' + run.join(' '), tables: {}};
    }};
  };
  CDP.process({
    key: 'distortcyclecnt', ...DISTORT_CMD('distort', 'cyclecnt'), title: 'DISTORT CYCLECNT', processId: 'cdp.distort.cyclecnt',
    paths: D.paths('CYCLECNT', 'distort cyclecnt'), manual: 'distortcyclecnt', textResult: true, renderLabel: 'Count wavecycles',
    intro: 'Counts the wavecycles (stretches between zero crossings of the same direction) in a mono file and prints the number. Other DISTORT processes count in the same way.',
    params: [],
    modules: [{use: 'distortCyclecnt'}, {use: 'textResult', label: 'Text printed by CDP', name: 'cyclecnt.txt',
      summary: text => { const m = /(\d+) cycles found/.exec(text); return m ? 'Rendered · ' + m[1] + ' wavecycles' : 'Rendered'; }}],
    argv: ['@out'], outputPath: () => '',   // no output file: '@out' with an empty path leaves it out of the command
    workerCode: function (CUSTOM) {
      // Worker: runs CYCLECNT and returns CDP's printed lines as a text file. The missing output file is expected.
      CUSTOM.distortCyclecnt = async ({argv, inputs}, run, stdout) => {
        try { await run(argv, inputs, {}, /^out\.wav$/); }
        catch (e) { if (!/wrote no output file/.test(e.message)) throw e; }
        return {outs: [{name: 'cyclecnt.txt', bytes: new TextEncoder().encode(stdout.join('\n') + '\n')}]};
      };
    },
    sourceCheck: D.mono
  });
})();
