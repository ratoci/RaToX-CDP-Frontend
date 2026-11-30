// PSOW INTERP · definition for cdp-lib
// CDP: psow interp infile1 infile2 outfile startdur interpdur enddur vibfrq vibdepth tremfrq tremdepth   (no pitch data)
// "dddDDDD". Ranges (setup_psow_param_ranges_and_defaults): startdur, interpdur, enddur 0–32767 s (1); vibfrq 0–20 (6.5);
// vibdepth 0–3 semitones (0); tremfrq 0–30 (8.34712); tremdepth 0–10 (0.2).
// psoa_interp: each input must be one pitch-synchronous grain as PSOW GRAB writes it with dur 0: it starts at or below 0
// and ends at the end of a positive half (is_valid_grain), else “File N is not a valid pitch-sync grain file”.
// vibfrq, vibdepth, tremfrq and tremdepth are read at the output time.
(function () {
  const P = window.PSOW_COMMON;
  // Port of psow.c is_valid_grain.
  function validGrain(b) {
    const N = b.length; if (!N || b[0] > 0) return false;
    let n = 0;
    for (;;) {
      while (n < N && b[n] <= 0) n++; if (n >= N) return false;
      while (n < N && b[n] >= 0) n++; if (n >= N) return true;
    }
  }
  CDP.process({
    key: 'psowinterp', ...PSOW_CMD('psow', 'interp'), title: 'PSOW INTERP', processId: 'cdp.psow.interp',
    paths: P.paths('INTERP', 'psow interp'), manual: 'psowinterp', dataPanel: true, mono: true,
    timeline: {init: 3, range: [.01, 32767], label: () => 'Automation span (s)'},
    intro: 'Builds a sound from two single grains: the first is repeated for startdur, then changes into the second over interpdur, and the second is repeated for enddur. Make each grain with PSOW GRAB and “One chunk only”. Vibrato and tremolo can be added.',
    groups: {musical: {'Vibrato': ['vibfrq', 'vibdepth'], 'Tremolo': ['tremfrq', 'tremdepth']}},
    params: [
      {id: 'startdur', native: 'startdur', type: 'number', desc: 'Time the first grain is held', unit: 's', range: [0, 32767], rangeText: '0–32767 s', init: .25},
      {id: 'interpdur', native: 'interpdur', type: 'number', desc: 'Time of the change from the first grain to the second', unit: 's', range: [0, 32767], rangeText: '0–32767 s', init: 1},
      {id: 'enddur', native: 'enddur', type: 'number', desc: 'Time the second grain is held', unit: 's', range: [0, 32767], rangeText: '0–32767 s', init: .25},
      {id: 'vibfrq', native: 'vibfrq', type: 'curve', desc: 'Vibrato frequency', unit: 'Hz', range: [0, 20], rangeText: '0–20 Hz', init: 6.5, view: [0, 12]},
      {id: 'vibdepth', native: 'vibdepth', type: 'curve', desc: 'Vibrato depth', unit: 'semitones', range: [0, 3], rangeText: '0–3 semitones', init: 0, view: [0, 3]},
      {id: 'tremfrq', native: 'tremfrq', type: 'curve', desc: 'Tremolo frequency', unit: 'Hz', range: [0, 30], rangeText: '0–30 Hz', init: 8.34712, view: [0, 15]},
      {id: 'tremdepth', native: 'tremdepth', type: 'curve', desc: 'Tremolo depth', range: [0, 10], rangeText: '0–10; below 0.01 counts as 0', init: .2, view: [0, 2]}],
    modules: [{use: 'labelledSources', roles: ['First grain (infile1)', 'Second grain (infile2)'], swap: true, title: 'Grains to interpolate',
      check: list => {
        for (let i = 0; i < 2; i++) {
          const w = CDP.util.parseWave(list[i].bytes);
          if (w.channels !== 1) return 'Grain ' + (i + 1) + ' must be mono.';
          if (!validGrain(w.samples)) return 'Grain ' + (i + 1) + ' (' + list[i].name + ') is not one pitch-synchronous grain: it must start at or below zero and end at the end of a positive half wave (CDP: “File ' + (i + 1) + ' is not a valid pitch-sync grain file”). Make it with PSOW GRAB and “One chunk only”.';
        }
        return '';
      }}],
    argv: ['startdur', 'interpdur', 'enddur', 'vibfrq', 'vibdepth', 'tremfrq', 'tremdepth'],
    notes: [P.note('INTERP', 'No pitch data. Each input must be a single grain (or a chunk of grains) written by PSOW GRAB with dur 0. The vibrato and tremolo curves are read at the output time; the timeline span is only the length of the automation view, CDP does not receive it.')]
  });
})();
