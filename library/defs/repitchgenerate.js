// REPITCH GENERATE · definition for cdp-lib
// CDP: repitch generate outpitchdatafile midipitch-data srate [-cpoints] [-ooverlap]
// midipitch-data: time and MIDI pairs, times from 0 and increasing (ap_repitch.c get_the_pitches; equal times are refused:
// “Times do not advance”). srate 16000–96000, points 2–32768 (default 1024), overlap 1–4 (default 3) (tklib1.c P_GEN).
// REPITCH-001: the length of the file is taken from param[SS_DUR], which for this process is the srate (both index 0,
// include/pnames.h), so CDP writes srate seconds of windows (44100 s at 44.1 kHz, about 60 MB), holding the last pitch.
(() => {
  const R = REPITCH;
  // Fault layer REPITCH-001 (marked option, on by default): cut the file to the timeline duration with repitch cut 2.
  CDP.modules.generateTrim = ctx => ({
    // The page opens with the pitch line in the Monophonic roll (design note: GENERATE is a roll page).
    mount() { setTimeout(() => { const m = document.getElementById('pitchmode'); if (m && m.value !== 'roll') { m.value = 'roll'; m.dispatchEvent(new Event('change')); } }); },
    // REPITCH-001 fault layer: GENERATE writes a file that is far too long, so REPITCH CUT trims it to the drawn
    // length.
    renderJob() {
      if (!ctx.state.trim) return null;
      const {argv, tables} = ctx.command(), end = String(Number(ctx.curves.duration.toFixed(6)));
      return {message: {custom: 'generateTrim', argv, tables, inputs: {}, end}, tables,
        commandText: 'repitch ' + argv.join(' ') + ' · repitch cut 2 /out.frq /cut.frq ' + end + '   (cut to the pitch-line length)'};
    }
  });
  R.process('repitchgenerate', 'generate', {
    input: 'none', dataPanel: true,
    timeline: {native: 'last time', desc: 'Length of the drawn pitch line', unit: 's', range: [.01, 3600], init: 4, sectionTitle: 'Pitch line'},
    intro: 'Make a binary pitch file from a line of MIDI pitches over time, as REPITCH GETPITCH would write it for a sound. Draw notes in the roll or a continuous line. The file can be used by the other REPITCH processes, for example COMBINE with the pitch of a sound to retune it.',
    params: [
      {id: 'pitch', native: 'midipitch-data', type: 'curve', desc: 'Pitch line', unit: 'MIDI', range: R.midiRange, rangeText: 'MIDI 0–127 (note names are also accepted in a loaded text)',
        init: 60, view: [48, 84], pitch: 'midi', glissando: true, rollTransitions: true, alwaysFile: true, startAsCurve: true},
      {id: 'srate', native: 'srate', type: 'integer', desc: 'Sample rate of the sound the pitch file is meant for', unit: 'Hz', range: [16000, 96000], init: 44100},
      {id: 'points', native: 'points', flag: '-c', type: 'integer', desc: 'FFT points', range: [2, 32768], rangeText: '2–32768, a power of 2', init: 1024},
      {id: 'overlap', native: 'overlap', flag: '-o', type: 'integer', desc: 'Overlap factor', range: [1, 4], init: 3},
      {id: 'trim', native: 'repitch cut 2', type: 'switch', desc: 'Cut the file to the pitch-line length', init: true}
    ],
    argv: ['@out', 'pitch', 'srate', 'points', 'overlap'], outputPath: () => '/out.frq', outPattern: '^(out|cut)\\.frq$',
    check: s => (s.points & (s.points - 1)) ? 'FFT points must be a power of 2 (CDP usage).' : '',
    // Code added to the render worker.
    workerCode: function (CUSTOM) {
      // Worker: GENERATE, then CUT.
      CUSTOM.generateTrim = async (data, run) => {
        const made = await run(data.argv, {}, data.tables, /^out\.frq$/);
        return {outs: await run(['cut', '2', '/out.frq', '/cut.frq', data.end], {'/out.frq': made[0].bytes}, {}, /^cut\.frq$/)};
      };
    },
    modules: [{use: 'generateTrim'}, {use: 'pitchView', input: () => null, noInput: true, place: 'result', title: 'Pitch file written by CDP'},
      {use: 'pitchResult', key: 'textResult', name: () => 'generate'}],
    notes: [{id: 'REPITCH-001', text: 'Engine. GENERATE sets the length of the file from the sample rate parameter instead of from the pitch data (both are parameter 0 in CDP8), so it writes srate seconds of windows: 44100 s (12¼ hours, about 60 MB) at 44.1 kHz, holding the last pitch. The page, on by default, then runs repitch cut 2 at the length of the pitch line. Turn it off to get CDP’s file unchanged.'}]
  });
})();
