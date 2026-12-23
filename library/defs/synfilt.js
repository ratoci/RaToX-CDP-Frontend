(function () {
  const {number, integer, curve, pitch, duration, toggle, text, tableArg, rowsIn, process} = SYNTH_FIELDS;
  const rates = [44100, 48000, 88200, 96000];
  const lo = 69 + 12 * Math.log2(.1 / 440);
  const def = {
    intro: 'Filter white noise with a time-varying pitch or filter bank. Rendered in the page with ' + SYNFILT_KERNEL.name +
      ', which corrects faults of the CDP Release 8 program (see the notes).',
    engine: SYNFILT_KERNEL.engine,
    logNote: 'Rendered in the page with ' + SYNFILT_KERNEL.name + '. Virtual filenames used by the browser engine. The command uses native CDP syntax.',
    outputPath: () => '/out.wav', timeline: {...duration([.030001, 32767], .5),
      label: mode => mode === 1 ? 'Pitch data duration (data, greater than 0.03 s)' : 'Q editing span (seconds)' },
    modes: [{label: 'Single pitch'}, {label: 'Variable filter bank'}],
    params: [
      pitch('pitch', 'Filter pitch', [lo, 127], 60, 'MIDI', {native: 'data', modes: [1], alwaysFile: true, extendToDuration: true, view: [36, 84]}),
      SYNTH_SETTINGS.rateField('srate', rates),
      integer('chans', 'Output channels', [1, 2], 1, '', {common: 'channels'}),
      curve('Q', 'Filter Q', [.001, 10000], 15, '', {view: [1, 200]}),
      integer('hcnt', 'Harmonics', [1, 200], 1, ''),
      number('rolloff', 'Harmonic rolloff', [-96, 0], -6, 'dB'),
      integer('seed', 'Random seed', [0, 32767], 1, '', {common: 'seed'}),
      toggle('double', '-d', 'Double filtering'), toggle('overflow', '-o', 'Stop on overflow')
    ],
    modules: [
      text('bank', 'data', 'Filter bank', 'time in s, MIDI pitch and level pairs, constant number of bands',
        '0 60 1 67 .5\n.5 62 1 69 .5\n', {modes: [2]}),
      {use: 'synfiltQFault'}
    ],
    argv: ['pitch', tableArg('bank'), 'sr', 'chans', 'Q', 'hcnt', 'rolloff', 'seed', 'double', 'overflow'],
    rollLookupRate: ({state}) => state.sr,
    check: (_s, ctx) => ctx.mode === 2 && rowsIn(ctx, 'bank').length < 2 ? 'Enter at least two filter-bank rows.' : '',
    // Presets saved by the earlier page: the duration covers the last note.
    convertLegacy(p, {fields}) {
      if (p.mode === 1 && fields.data?.points?.length) {
        p.automation.duration = Math.max(.030001, p.automation.duration, fields.data.points.at(-1)[0]);
      }
      return p;
    },
    notes: [{id: 'Kernel', text: 'This page renders with ' + SYNFILT_KERNEL.name + ', built from cdp-wasm-suite/CDP8 (branch fix/synfilt). The fixes remove heap overruns, the tail fade that ran over the whole sound, the untrimmed tail and the misplaced end splice. The CDP Release 8 program (desktop CDP and Soundloom) does not have them; the command in the render log runs it unchanged.'},
      {id: 'SYNFILT-001', text: 'Fixed by the kernel: cdp-wasm 0.7.0 had no SYNFILT engine, so the page exported a script for the desktop program. cdp-wasm 0.8.0 adds it. The final pitch or bank row sets the nominal duration; a filter tail follows it until the output falls below -96 dB.'},
      {id: 'SYNFILT-002', text: 'Some native builds print an EXPLODING TAIL warning whenever they take the tail-handling path. They apply gain reduction only when the measured tail exceeds the earlier peak. The corrected source still has this message.'},
      {id: 'SYNFILT-003', text: 'Not fixed by the kernel. SYNFILT advances the Q curve during level analysis and starts the final filtering pass without rewinding it. The extra analysis pass and the tail lengths depend on the signal. The page writes the plain curve. When the last Q change is within the pitch or bank duration, the Q lane shows the final value expected during the render.'},
      {id: 'SYNFILT-004', text: 'Not fixed by the kernel. SYNFILT converts the harmonic rolloff from dB to a gain factor twice. Each harmonic above the first is 0 to 1 dB louder than the one below it, whatever rolloff is set. RTX Synfilt applies the rolloff once.'},
      {id: 'SYNFILT-005', text: 'Fixed by the kernel. In the CDP Release 8 program, when the data fits in one 262144-sample buffer (5.94 s mono or 2.97 s stereo at 44.1 kHz), the 15 ms end fade is skipped, and the render starts with a gain ramp from 2 to 3 instead of a fade-in, because the fade value is not reset between passes.'},
      {id: 'SYNFILT-006', text: 'Fixed by the kernel. In the same one-buffer case the CDP Release 8 program treats the whole file as filter tail and fades it from the start: 1 s of data at Q 2 gave 0.64 s of output, silent after about 0.1 s; with this kernel it gives 1.02 s at full level. Longer files were affected only in the last buffer, whose tail was not trimmed (8 s of data: 11.3 s of output, now 8.3 s).'}]
  };
  // RTX Synfilt (defs/rtxsynfilt.js) loads before this file and changes the definition; the faithful page does not.
  process('Synfilt', 'synfilt', 'synfilt', window.SYNFILT_RTX ? window.SYNFILT_RTX(def) : def);
})();
