// MODIFY SHUDDER · definition for cdp-lib
// CDP: modify shudder infile outfile starttime frq scatter stereo_spread mindepth maxdepth minwidth maxwidth [-b]
// "dDDDDDDD" (cdp2k/parstruct.c); ranges and defaults (cdp2k/tklib1.c): starttime 0–duration (0), frq 0.1–100 Hz (6),
// scatter 0–1 (1), stereo_spread 0–1 (1), depths 0–1 (0, 1), widths 0.02 s–duration (0.02, 0.2).
// Each shudder event takes a random depth and width between the min and max values (grainRanges module).
(function () {
  const D = window.MODIFY_COMMON;
  const c = (id, native, desc, range, init, extra = {}) => ({id, native, type: 'curve', desc, range, init, ...extra});
  CDP.process({
    key: 'shudder', ...MODIFY_CMD('modify', 'shudder'), title: 'SHUDDER', processId: 'cdp.modify.shudder',
    paths: D.paths('SHUDDER', 'modify shudder'), manual: 'shudder', output: '-f', dataPanel: true, timeline: D.timeline,
    intro: 'Imposes a series of short amplitude bursts (shudders) on the sound, at a given average rate, each placed somewhere in the stereo field. Depth and width of each event are chosen at random between the min and max curves. Mono sounds become stereo.',
    params: [
      {id: 'starttime', native: 'starttime', type: 'number', desc: 'Time when the shuddering begins', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: 0},
      c('frq', 'frq', 'Average shudder frequency', [.1, 100], 6, {unit: 'Hz', rangeText: '0.1–100 Hz', view: [0, 20]}),
      c('scatter', 'scatter', 'Random scatter of the event times', [0, 1], 1),
      c('spread', 'stereo_spread', 'Spread of the events across the stereo field', [0, 1], 1),
      c('mindepth', 'mindepth', 'Event depth, low limit', [0, 1], 0),
      c('maxdepth', 'maxdepth', 'Event depth, high limit', [0, 1], 1),
      c('minwidth', 'minwidth', 'Event duration, low limit', [.02, d => d], .02, {unit: 's', rangeText: '0.02 s–source duration', view: [0, .5]}),
      c('maxwidth', 'maxwidth', 'Event duration, high limit', [.02, d => d], .2, {unit: 's', rangeText: '0.02 s–source duration', view: [0, .5]}),
      {id: 'balance', flag: '-b', type: 'switch', desc: 'Balance the average level of the two channels (-b)'}
    ],
    markers: [{id: 'starttime', label: 'Start', get: s => s.starttime, set: (s, t, cx) => { s.starttime = Math.max(0, Math.min(t, cx.source.d)); }, scale: (s, k) => { s.starttime *= k; }}],
    modules: [{use: 'grainRanges', pairs: [['mindepth', 'maxdepth', 'Event depth'], ['minwidth', 'maxwidth', 'Event duration']],
      help: 'Each shudder event takes a random value between the low and the high limit. Either limit may be a curve; the band between them is shaded on both lanes.'}],
    argv: ['starttime', 'frq', 'scatter', 'spread', 'mindepth', 'maxdepth', 'minwidth', 'maxwidth', 'balance'],
    fitDesc: s => 'The start time was set for a ' + s.toFixed(3) + ' s source.',
    notes: [
      D.note('SHUDDER-001', 'Documentation. The usage text says “Shudder a stereo file”; CDP8 also accepts mono files and writes stereo.')
    ]
  });
})();
