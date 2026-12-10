// REPITCH TRANSPOSE · definition for cdp-lib
// CDP: repitch transpose 1-3 infile outfile transpos [-lminfrq] [-hmaxfrq] [-x]
//      repitch transpose 4   infile transpos outfile [-lminfrq] [-hmaxfrq] [-x]
// Modes (get_maxmode TRNSP = 4): ratio, octaves, semitones, binary transposition file. The transposition may vary over
// time, within 8 octaves down and up (MIN_TRANSPOS 0.00383, MAX_TRANSPOS 256, include/speccon.h). -l and -h: 5 Hz
// (PITCHZERO) to nyquist, time-varying (tklib1.c TRNSP, parstruct.c "lhx", "DD0"). Same page as TRANSPOSEF without the
// formant flags: here the spectral envelope moves with the pitch.
(() => {
  const S = SPECTRAL;
  const oct = Math.log2(256);
  const curve = (id, desc, range, init, unit, mode, extra) => S.curve(id, desc, range, init, unit, {native: 'transpos', modes: [mode], group: 'Transposition', ...extra});
  const bound = (id, desc, flag, init, on) => S.curve(id, desc, [5, S.nyq], init, 'Hz', {flag, rangeText: '5 Hz to nyquist', view: [5, 8000], activeWhen: s => s[on], group: 'Frequency limits'});
  S.process('REPITCH', 'repitchtranspose', 'repitch', 'transpose', {
    ...S.result('Transposed analysis'),
    modes: S.modes('Transposition as a frequency ratio', 'Transposition in octaves', 'Transposition in semitones', 'Transposition from a binary file'), firstMode: 3,
    intro: 'Transpose the spectrum. The spectral envelope (formants) moves with the pitch; REPITCH TRANSPOSEF keeps it in place. Modes 1–3 take a value or a curve; mode 4 takes a transposition file written by another REPITCH process (mode 2 of SMOOTH, QUANTISE and others, or COMBINE). Load a pitch file of the same sound to see the transposition on its pitch trace.',
    params: [
      curve('ratio', 'Transposition ratio', [.00383, 256], 1, '×', 1, {pitch: 'ratio', view: [.25, 4]}),
      curve('octaves', 'Transposition', [-oct, oct], 0, 'octaves', 2, {view: [-2, 2]}),
      curve('semitones', 'Transposition', [-12 * oct, 12 * oct], 0, 'semitones', 3, {pitch: 'st', glissando: true, rollTransitions: true, view: [-12, 12]}),
      {id: 'uselo', native: '-l', type: 'switch', desc: 'Filter out data below a frequency'},
      bound('lo', 'Lowest frequency kept', '-l', 50, 'uselo'),
      {id: 'usehi', native: '-h', type: 'switch', desc: 'Filter out data above a frequency'},
      bound('hi', 'Highest frequency kept', '-h', S.nyq, 'usehi'),
      S.toggle('x', '-x', 'Fuller spectrum')
    ],
    argv: ['ratio', 'octaves', 'semitones', 'lo', 'hi', 'x'],
    check: s => s.uselo && s.usehi && s.hi <= s.lo ? 'The highest frequency must be above the lowest.' : '',
    modules: [{use: 'transposfInputs'}, ...S.result('Transposed analysis').modules,
      {use: 'pitchView', input: c => c.module('transposfInputs').reference, title: 'Pitch trace of the source (optional)',
        shift: {curve: {ratio: 'ratio', oct: 'octaves', st: 'semitones'}, mode: m => ['ratio', 'oct', 'st'][m - 1]},
        help: 'Load a pitch file of the same sound (REPITCH GETPITCH) to see its trace in grey and the transposition applied to it in colour. Display only: the render uses the analysis file.'}]
  });
})();
