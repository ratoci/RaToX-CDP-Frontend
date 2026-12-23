// Mode 16 is present in CDP8 WARP, RESHAPE and REPLOT. These commands compute a count,
// then create no usable result file. RESHAPE and REPLOT also report a write error after the count.
const ENVEL_PEAK_COUNT = (() => {
  // Code added to the render worker for the peak-count mode.
  function worker(CUSTOM) {
    // Worker: runs mode 16 and reads the count from CDP's log. The write error that follows is a known fault.
    CUSTOM.envelPeakCount = async (data, run, stdout) => {
      let error;
      try {
        await run(data.argv, data.inputs, data.tables, /^out\.(wav|evl|txt)$/);
      } catch (e) {
        error = e;
      }
      const line = stdout.map(text => text.match(/INFO: Number of peaks = \d+/)?.[0]).find(Boolean);
      if (!line || (error && !/CDP wrote no output file|Can't write to output soundfile|fput_brk\(\): Problem writing brkpnt/.test(error.message))) {
        throw error || Error('CDP did not report a peak count.');
      }
      return {outs: [{name: 'peak-count-display', bytes: new TextEncoder().encode(line.replace('INFO: ', ''))}]};
    };
  }
  // MODULE: peak count. Sends mode 16 to the worker function above.
  CDP.modules.envelPeakCount = (ctx, {kind}) => ({
    // The render job for mode 16; other modes use the normal render.
    renderJob() {
      if (ctx.mode !== 16) return null;
      const {argv, tables} = ctx.command();
      const inputs = kind === 'warp' ? {'/in.wav': ctx.source.bytes} : ctx.module('envelInput')?.inputFiles() || {};
      return {message: {custom: 'envelPeakCount', argv, inputs, tables}, commandText: 'envel ' + argv.join(' '), tables};
    }
  });
  // The fault note shown for this mode.
  const note = (kind) => ({
    id: kind.toUpperCase() + '-001',
    text: 'The CDP8 source includes mode 16 (peak count), which the manual omits. CDP prints the count to its log' +
      (kind === 'warp' ? ' without a WAV.' : ' and then reports a write error without a usable output file.') +
      ' The page displays the actual count and leaves the native messages in the Render log.'
  });
  return {worker, note};
})();
