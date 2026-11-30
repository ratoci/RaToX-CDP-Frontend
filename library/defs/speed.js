// MODIFY SPEED · definition for cdp-lib
// CDP: modify speed 1 infile outfile     speed             [-o]
//      modify speed 2 infile outfile     semitone-transpos [-o]
//      modify speed 3 infile outtextfile speed             [-o]
//      modify speed 4 infile outtextfile semitone-transpos [-o]
//      modify speed 5 infile outfile     accel goaltime [-sstarttime]
//      modify speed 6 infile outfile     vibrate vibdepth
// Argument types: cdp2k/parstruct.c (modes 1–4 "D" with -o; 5 "dd" with -s "d"; 6 "DD"). Ranges: cdp2k/tklib1.c
// (speed 0.00383–256, semitones −96 to 96, accel 0.0001–1000, goaltime 0.01–duration (default min(1, duration)),
// starttime 0 to duration − 0.01, vibrato 0–120 Hz (default 12), depth 0–96 semitones (default 0.667)).
// Modes 3 and 4 write no file (SPEED-001): CDP prints a table of input and output times, kept as the result.
(function () {
  const D = window.MODIFY_COMMON;
  CDP.process({
    key: 'speed', ...MODIFY_CMD('modify', 'speed'), title: 'SPEED', processId: 'cdp.modify.speed',
    paths: D.paths('SPEED', 'modify speed'), manual: 'speed', dataPanel: true, timeline: D.timeline,
    intro: 'Changes speed and pitch together, as a tape played faster or slower: by a speed ratio or in semitones, either of which may vary in time. Modes 3 and 4 only report where the input times fall in the output. Mode 5 accelerates or decelerates; mode 6 adds vibrato.',
    modes: [{label: 'Speed ratio'}, {label: 'Transposition in semitones'}, {label: 'Times in the output, from a speed ratio (information)'},
      {label: 'Times in the output, from semitones (information)'}, {label: 'Accelerate or decelerate'}, {label: 'Vibrato'}],
    params: [
      {id: 'speed', native: 'speed', type: 'curve', desc: 'Speed ratio', range: [.00383, 256], rangeText: '0.00383–256 (eight octaves down to eight up), 1 = unchanged', init: 1, view: [.25, 4], pitch: 'ratio', snapInit: 0, glissando: true, rollTransitions: true, modes: [1, 3]},
      {id: 'semit', native: 'semitone-transpos', type: 'curve', desc: 'Transposition', unit: 'semitones', range: [-96, 96], rangeText: '−96 to 96 semitones', init: 0, view: [-24, 24], pitch: 'st', glissando: true, rollTransitions: true, modes: [2, 4]},
      {id: 'outtimes', flag: '-o', type: 'switch', desc: 'Read the breakpoint times as output times (-o; default: input times)', modes: [1, 2, 3, 4]},
      {id: 'accel', native: 'accel', type: 'number', desc: 'Speed reached at goaltime', range: [.0001, 1000], rangeText: '0.0001–1000, above 1 = faster', init: 1, modes: [5]},
      {id: 'goaltime', native: 'goaltime', type: 'number', desc: 'Time in the output at which accel is reached', unit: 's', range: [.01, d => d], rangeText: '0.01 s–source duration', init: d => Math.min(1, d), modes: [5]},
      {id: 'starttime', native: 'starttime', flag: '-s', type: 'number', desc: 'Time at which the change begins', unit: 's', range: [0, d => d - .01], rangeText: '0 to source duration − 0.01 s', init: 0, modes: [5]},
      {id: 'vibrate', native: 'vibrate', type: 'curve', desc: 'Vibrato rate', unit: 'Hz', range: [0, 120], rangeText: '0–120 Hz', init: 12, view: [0, 24], modes: [6]},
      {id: 'vibdepth', native: 'vibdepth', type: 'curve', desc: 'Vibrato depth', unit: 'semitones', range: [0, 96], rangeText: '0–96 semitones', init: .667, view: [0, 2], modes: [6]}
    ],
    modules: [{use: 'transposeCurve', ratio: 'speed', semitones: 'semit', pairs: [[1, 2], [3, 4]]},
      {use: 'printedResult', modes: [3, 4], name: 'speed-times.txt'},
      {use: 'textResult', modes: [3, 4], label: 'Times printed by CDP (input time, output time)', name: 'speed-times.txt',
        summary: text => { const r = text.split('\n').filter(l => /^\d/.test(l)); return 'Rendered · ' + Math.max(0, r.length - 1) + ' timepoints · output ends at ' + (r.at(-1)?.split(/\s+/)[1] ?? '?') + ' s'; }}],
    textResult: m => m === 3 || m === 4,
    // SPEED-001: modes 3–4 need an output name, though CDP writes nothing there.
    outputPath: m => m === 3 || m === 4 ? '/out.txt' : '-f/out.wav',
    argv: ['speed', 'semit', 'outtimes', 'accel', 'goaltime', 'starttime', 'vibrate', 'vibdepth'],
    check(s, c) {
      if (c.mode === 5 && s.starttime >= s.goaltime) return 'The change must begin (-s starttime) before goaltime.';
      return '';
    },
    notes: [
      D.note('SPEED-001', 'Modes 3 and 4 need an output file name on the command line, but CDP writes nothing there: it prints the table of times. The page shows the printed text and offers it as a text file.'),
      D.note('SPEED-002', 'CDP rounds breakpoint times to sample frames and stops with “Inconsistent input times” when two timepoints fall on the same frame (timevents() in modify/strans.c). The Monophonic roll therefore writes each note as a held start and end and keeps all timepoints at least two frames apart.')
    ]
  });
})();
