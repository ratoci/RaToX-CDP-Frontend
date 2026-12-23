// EXTEND ITERATE (and MCHITER) · definition for cdp-lib
// CDP: extend iterate 1 infile outfile outduration [-ddelay] [-rrand] [-ppshift] [-aampcut] [-ffade] [-ggain] [-sseed]
//      extend iterate 2 infile outfile count      [same options]
//      mchiter iter 1|2 infile outfile outchans outduration|count [same options]   (mono source scattered over outchans)
const ITERATE_FADE_NOTE = 'CDP 8 can reject a varying fade table with “No significant signal level found”. Fixed fade renders, and your fade curve can be saved.';
// True when the fade lane changes within the output. CDP treats a changing fade differently (see the fault notes).
function iterateFadeVaries(ctx) {
  const p = ctx.curves?.snapshot().parameters.fade; if (!p?.curve || !p.points.length) return false;
  const rows = p.points.filter(([t]) => t <= ctx.duration); return rows.some(([, v]) => v !== rows[0][1]);
}
CDP.process({
  key: 'iterate', program: (s) => s.multi ? 'mchiter' : 'extend', argv0: (s) => s.multi ? 'iter' : 'iterate', title: 'ITERATE', processId: 'cdp.extend.iterate',
  paths: {cdp: 'Time domain › EXTEND › ITERATE', soundshaper: 'Soundfile › REVERB/DELAY › ITERATE', command: 'extend iterate · mchiter iter'},
  manual: 'iterate', engine: (s) => [s.multi ? 'mchiter' : 'extend'], output: '-f',
  intro: 'Layer copies of the source. Set their spacing, random pitch and level variations, and fade. Use a fixed value or automate changes between attacks, for example shorten Delay to accelerate. MCHITER scatters a mono source across 2–16 channels.',
  modes: [{label: 'Target duration'}, {label: 'Repetition count'}],
  timeline: {native: 'outduration', desc: 'Target output', unit: 's', range: [0, 32767], init: d => Math.min(32767, 2 * d), label: m => m === 2 ? 'Automation span' : 'Target output (outduration, at least the source duration)'},
  params: [
    {id: 'multi', type: 'switch', desc: 'Scatter repeats across output channels (MCHITER)', regroup: true},
    {id: 'channels', native: 'outchans', type: 'integer', desc: 'MCHITER output channels', range: [2, 16], init: 8, activeWhen: s => s.multi},
    {id: 'count', native: 'count', type: 'integer', desc: 'Repetitions', range: [1, 32767], init: 4, modes: [2]},
    {id: 'gain', native: 'gain', flag: '-g', type: 'number', desc: 'Gain', range: [0, 1], note: '0 = automatic', init: 0, common: 'gain'},
    {id: 'seed', native: 'seed', flag: '-s', type: 'integer', desc: 'Random seed', range: [0, 32767], note: '0 = fresh draw', init: 0, common: 'seed'},
    {id: 'spacing', native: 'delay', flag: '-d', type: 'curve', desc: 'Delay', unit: 's', range: [.000002, 100], init: d => Math.min(100, d / 2), view: d => [.000002, Math.min(100, Math.max(1, 2 * d))],
      laneCheck: (v, c) => v.some(x => Math.round(x * c.rate) < 1) ? 'Delay must advance by at least one sample frame.' : ''},
    {id: 'scatter', native: 'rand', flag: '-r', type: 'curve', desc: 'Timing scatter', range: [0, 1], init: 0},
    {id: 'pitchScatter', native: 'pshift', flag: '-p', type: 'curve', desc: 'Pitch scatter', unit: 'st', range: [0, 12], init: 0},
    {id: 'ampCut', native: 'ampcut', flag: '-a', type: 'curve', desc: 'Amplitude cut', range: [0, 1], init: 0},
    {id: 'fade', native: 'fade', flag: '-f', type: 'curve', desc: 'Fade between iterations', range: [0, 1], init: 0, flatAsValue: true}
  ],
  argv: m => ['channels', m === 1 ? '@duration' : 'count', 'spacing', 'scatter', 'pitchScatter', 'ampCut', 'fade', 'gain', 'seed'],
  // MCHITER needs a mono source; this is checked before anything else.
  sourceCheck: (s, c) => s.multi && c.source.channels !== 1 ? 'MCHITER requires a mono source.' : '',
  check: (s, c) => c.mode === 1 && c.duration < c.source.d ? 'Target duration must be at least the source duration.' : '',
  readout: (s, c) => [c.mode === 2 ? 'Repetitions determine the stop. The automation span sets the curve ruler.' : '', iterateFadeVaries(c) ? ITERATE_FADE_NOTE : ''].filter(Boolean).join(' '),
  errorHint: (s, c) => iterateFadeVaries(c) ? ' · Try Fixed for Fade between iterations.' : '',
  // Older ITERATE presets have no multi or channels.
  importPreset: p => p?.parameters && p.process === 'cdp.extend.iterate' ? {...p, parameters: {multi: false, channels: 8, ...p.parameters}} : p
});
