// SUBMIX FILEFORMAT · native usage-only command (ap_mix.c usage2).
// The engine prints the format and returns USAGE_ONLY (-1), not a failure for this command.
(function () {
  const S = window.SUBMIX_COMMON;
  // Use the existing Printed result interface module; accept the documented usage-only exit
  // for this command only, with no change to the shared worker or other pages.
  CDP.modules.submixFileformatPrinted = (ctx, opts) => {
    const printed = CDP.modules.printedResult(ctx, opts);
    return {
      mount(holder) {
        holder.append(CDP.util.el('p', {}, CDP.util.el('a', {href: 'SubmixMix.html', text: 'Open SUBMIX MIX to edit a mixfile', id: 'openSubmixMix'})));
      },
      // This command prints its text and returns −1, so −1 counts as success.
      renderJob() {
        const job = printed.renderJob();
        return {...job, message: {...job.message, successCode: -1}};
      }
    };
  };
  CDP.process({
    key: 'submixfileformat', ...SUBMIX_CMD('submix', 'fileformat'), title: 'SUBMIX FILEFORMAT', processId: 'cdp.submix.fileformat',
    paths: S.paths('FILEFORMAT', 'submix fileformat'), manual: 'submixfileformat', input: 'none',
    intro: 'Displays CDP’s own description of the standard mixfile syntax. No input files or parameters are required.',
    params: [],
    modules: [{use: 'submixFileformatPrinted', name: 'mixfile-format.txt'},
      {use: 'textResult', label: 'Mixfile format printed by CDP', name: 'mixfile-format.txt'}],
    textResult: true, renderLabel: 'Show mixfile format', outputPath: () => '', argv: ['@out'],
    notes: [S.note('Usage-only exit', 'FILEFORMAT calls usage2 in ap_mix.c and returns USAGE_ONLY (-1) after printing the format. The page accepts that native exit for FILEFORMAT only and displays the printed text.')]
  });
})();
