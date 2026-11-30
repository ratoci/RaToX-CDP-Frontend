// GRAIN pages · which engine runs each program of the GRAIN chapter, and the settings the GRAIN pages share.
// Every GRAIN page takes its program, argv0 and engine from GRAIN_CMD, so a corrected kernel can replace CDP's in this one
// place (as defs/modify-common.js does for MODIFY). A replacement must accept the same command lines.
window.GRAIN_KERNEL = {
  name: 'CDP8 GRAIN chapter programs (cdp-wasm 0.7.0)',
  // program → engine side modules (all in npm cdp-wasm 0.7.0).
  engines: {grain: ['grain'], grainex: ['grainex'], newtex: ['newtex'], wrappage: ['wrappage']}
};
window.GRAIN_CMD = (program, argv0) => ({program, argv0, engine: window.GRAIN_KERNEL.engines[program] || [program]});

window.GRAIN_COMMON = (() => {
  const note = (id, text) => ({id, text});
  const paths = (name, command) => ({cdp: 'Time domain › GRAIN › ' + name, soundshaper: 'not yet verified', command});
  // The grain-finding options of the gate-based GRAIN processes (COUNT, OMIT, DUPLICATE, REORDER, REPITCH, RERHYTHM, REMOTIF,
  // TIMEWARP, REPOSITION, ALIGN, FIND, REVERSE). cdp2k/parstruct.c: -b "d", -l "D", -h "d", variant flags -t "d" and -x.
  // Ranges and defaults: cdp2k/tklib1.c (GR_BLEN, GR_GATE, GR_MINTIME, GR_WINSIZE). The gate breakpoint file is read at
  // source times (grain.c reads the tables at each grain's start time).
  function flags(o = {}) {
    const gateDesc = o.gateDesc || 'Gate: level a signal must pass for a grain to be seen';
    return [
      {id: 'blen', native: 'len', flag: '-b', type: 'number', desc: 'Longest time between grains', unit: 's', range: [d => Math.min(.1, d), d => d],
        rangeText: '0.1 s (or the source duration, if shorter) to source duration', init: null, blank: .1, note: 'empty = flag left out (CDP default 0.1 s, or the source duration if shorter)'},
      {id: 'gate', native: 'gate', flag: '-l', type: 'curve', desc: gateDesc, range: [0, 1], rangeText: '0–1 of full scale; CDP default 0.3', init: .3},
      {id: 'minhole', native: 'minhole', flag: '-h', type: 'number', desc: 'Shortest gap between grains', unit: 's', range: [.032, d => d],
        rangeText: '0.032 s to source duration', init: null, blank: .032, note: 'empty = flag left out (CDP default 0.032 s)'},
      {id: 'winsize', native: 'winsize', flag: '-t', type: 'number', desc: 'Gate tracks the signal level over this window (GRAIN-001)', range: [0, d => d * 1000],
        rangeText: '0 to source duration × 1000; CDP reads the value as seconds, 0 = no tracking (flag left out)', init: 0, omitWhen: s => !s.winsize},
      {id: 'nolast', flag: '-x', type: 'switch', desc: 'Ignore the last grain in the source'}
    ];
  }
  const FLAG_ORDER = ['blen', 'gate', 'minhole', 'winsize', 'nolast'];
  const timeline = {sourceClock: true};
  // The Grain map with the gate of the flags above. extra: further grainMap options (edit, fields, mark …).
  const map = (extra = {}) => ({use: 'grainMap', gate: 'gate', help: 'Grains are found by CDP itself (grain find) with the settings below; the dashed lines are the gate. Drag a fixed gate on the waveform.', ...extra});
  // Notes every gate-based page carries.
  const NOTES = [
    note('GRAIN-001', 'Engine. The -t window size is named in milliseconds, and its range is 0 to the source duration × 1000, but CDP multiplies it by the sample rate as if it were seconds (ap_grain.c, establish_grain_envelope_windowsize_in_samps). -t0.05 tracks over 50 ms; -t50 tracks over 50 s and has no effect on short sounds.'),
    note('GRAIN-002', 'Documentation. The usage text gives the gate default as 1; CDP uses 0.3 (GR_GATE_DEFAULT). The page always sends the gate.')
  ];
  // Semitone transposition and time-multiplier fields for the grain lane (REPITCH, RERHYTHM, REMOTIF).
  // GR_MAX_TRANSPOS: 4 octaves; GR_MIN_TSTRETCH 0.001, GR_MAX_TSTRETCH 1000.
  const SEMITONES = {name: 'Transposition', short: ' st', unit: 'semitones', range: [-48, 48], view: [-12, 12], init: 0,
    snaps: [['Semitone', 1], ['Quarter-tone', .5], ['Off', 0]]};
  const MULTIPLIER = {name: 'Time multiplier', short: '×', range: [.001, 1000], view: [.25, 4], log: true, init: 1, snaps: [['Off', 0], ['0.05', .05], ['0.25', .25]]};
  return {note, paths, flags, FLAG_ORDER, timeline, map, NOTES, SEMITONES, MULTIPLIER};
})();
