// PTOBRK · definition for cdp-lib
// CDP: ptobrk withzeros binary-pitchfile outtextfile min-pitch-dur
// min-pitch-dur "d" 1–1000 ms (20) (standalone/ptobrk.c). The input is CDP's binary pitch file (.frq), which the browser does
// not have, so the page makes it as the PSOW manual does: pvoc anal 1 → repitch getpitch 1 (settings in the Pitch trace
// panel), then runs ptobrk withzeros on it. The result is the text file ptobrk writes, unchanged: the pitch-brkpnt-data of
// the PSOW programs, with −2 where there is no signal.
(function () {
  const P = window.PSOW_COMMON;
  // The render runs the three programs with the pitchtrace job of the PSOW pages (cdp-lib.js PSOW_JOBS).
  CDP.modules.ptobrkJob = ctx => ({renderJob() {
    const d = ctx.module('pitchTrace').detection();
    return {message: {custom: 'pitchtrace', wav: ctx.source.bytes, flags: d.flags, minDur: ctx.state.mindur}, tables: {},
      commandText: 'pvoc anal 1 in.wav a.ana · repitch getpitch 1 a.ana o.ana p.frq' + (d.flags.length ? ' ' + d.flags.join(' ') : '') + ' · ptobrk withzeros p.frq p.txt ' + ctx.state.mindur};
  }});
  CDP.process({
    key: 'ptobrk', ...PSOW_CMD('ptobrk', 'withzeros'), title: 'PTOBRK', processId: 'cdp.ptobrk.withzeros', workerCode: CDP.psowJobs,
    paths: P.paths('PTOBRK', 'ptobrk withzeros'), manual: 'ptobrk', mono: true, textResult: true, outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    intro: 'Writes the pitch trace of a sound as a text file of time and frequency pairs, the pitch-brkpnt-data that the PSOW, FOFEX and TWEET programs read. The page analyses the sound (pvoc anal, repitch getpitch) and then runs ptobrk withzeros, as the PSOW manual describes. Places with no signal are written as −2.',
    params: [{id: 'mindur', native: 'min-pitch-dur', type: 'number', desc: 'Shortest pitched passage kept', unit: 'ms', range: [1, 1000], rangeText: '1–1000 ms; the manual uses 20', init: 20}],
    modules: [
      {use: 'pitchTrace', readOnly: true, minDur: c => c.state.mindur,
        help: 'A view of the file ptobrk writes with these settings: the page runs the three programs when a sound is loaded, and again with Re-detect. The render writes the file unchanged; to edit a trace, use it on a PSOW page.'},
      {use: 'ptobrkJob'},
      {use: 'textResult', label: 'Text file written by ptobrk', name: 'pitch.txt',
        summary: text => { const rows = text.split(/\r?\n/).filter(l => l.trim()); return 'Rendered · ' + rows.length + ' timepoints, ' + rows.filter(l => Number(l.split(/\s+/)[1]) < 0).length + ' of them no signal (−2)'; }}],
    argv: ['mindur'],
    notes: [
      P.note('PTOBRK', 'In CDP the input is a binary pitch file (.frq) made with repitch getpitch. The page makes it from the sound with pvoc anal 1 and repitch getpitch 1 (the settings in the Pitch trace panel), and ptobrk then writes the text file. The command shown after a render lists all three steps.'),
      P.note('PSOW-001', 'Documentation. The PSOW usage texts say the pitch data “may contain zeros (no signal) but NOT pitch-zeros (no pitch)”. ptobrk withzeros writes no signal as −2 (NOT_SOUND), not as 0.')]
  });
})();
