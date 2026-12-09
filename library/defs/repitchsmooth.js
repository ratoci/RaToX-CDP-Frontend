// REPITCH SMOOTH · definition for cdp-lib
// CDP: repitch smooth mode pitchfile outfile timeframe [-pmeanpch] [-h]
// Modes 1–2 (get_maxmode P_SMOOTH = 2): pitch file or transposition file out. timeframe ms, one window to the whole file
// (tklib1.c PS_TFRAME), time-varying; meanpch MIDI 0–127 (PS_MEAN), time-varying (parstruct.c "ph", "D0").
(() => {
  const R = REPITCH;
  R.process('repitchsmooth', 'smooth', {
    sourceFile: R.source, modes: R.outputModes, timeline: {sourceClock: true, sectionTitle: 'Pitch-file timeline'}, dataPanel: true,
    intro: 'Smooth a pitch trace: CDP averages the pitch over each time frame and interpolates between the averages. With a mean pitch, it takes the peak (largest displacement from the mean) in each frame instead. Mode 2 writes the change as a transposition file, for REPITCH TRANSPOSE or TRANSPOSEF mode 4.',
    params: [
      {id: 'timeframe', native: 'timeframe', type: 'curve', desc: 'Time frame for averaging', unit: 'ms', range: [R.frameMs, d => d * 1000],
        rangeText: 'one analysis window to the length of the file', init: 100, view: [0, 500]},
      {id: 'peak', native: '-p', type: 'switch', desc: 'Interpolate between peaks around a mean pitch', init: false},
      {id: 'meanpch', native: 'meanpch', flag: '-p', type: 'curve', desc: 'Mean pitch for the peaks', unit: 'MIDI', range: R.midiRange, rangeText: 'MIDI 0–127',
        init: 60, view: [36, 84], pitch: 'midi', glissando: true, rollTransitions: true, activeWhen: s => s.peak},
      {id: 'hold', flag: '-h', type: 'switch', desc: 'Hold the last interpolated pitch at the end', init: false}
    ],
    argv: ['timeframe', 'meanpch', 'hold'],
    outputPath: mode => mode === 2 ? '/out.trn' : '/out.frq', outPattern: '^out\\.(frq|trn)$',
    modules: [{use: 'pitchView', mean: 'meanpch', meanOn: c => c.state.peak,
        help: 'Grey: input pitch trace. Blue: mean pitch (with -p). Colour: the rendered result. Bottom strip: orange = no pitch (−1), dark = no sound (−2).'},
      {use: 'pitchResult', key: 'textResult', name: mode => R.outName('smooth', mode)}],
    errorHint: (s, c, e) => /Too much unpitched data/.test(e) && c.command().argv.includes('/timeframe.txt') ? ' (REPITCH-002: CDP cannot use a time frame curve; use a fixed value.)' : '',
    notes: [
      {id: 'REPITCH-002', text: 'Engine. A time frame given as a curve always fails with “Too much unpitched data in file”. CDP converts the breakpoint file from ms to seconds by scaling its times instead of its values (cdp2k/tklib3.c convert_msecs_to_secs, called in ap_repitch.c), so each frame becomes thousands of windows long. A fixed value works. The page keeps the curve lane, as CDP documents it.'},
      {id: 'REPITCH-003', text: 'Documentation. The mean pitch must lie within the pitch range of every time frame (CDP manual).'}]
  });
})();
