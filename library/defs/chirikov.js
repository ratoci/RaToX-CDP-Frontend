// GENERATORS CHIRIKOV · CDP8 dev/science/chirikov.c
// CDP: chirikov chirikov 1-2 outfile dur frq damping srate dovesplice
//      chirikov chirikov 3-4 outfile dur frq damping pmin pmax timestep timerand
// Modes 1-2 write a sound, modes 3-4 a time / MIDI-pitch text file. frq, damping (and pmin, pmax, timestep, timerand)
// take breakpoint files. The text output is written without its extension (CHIRIKOV-003).
(function () {
  const {curve, number, duration, pitch} = SYNTH_FIELDS;
  const sound = [1, 2], text = [3, 4];
  const KMAX = 12.56637;   // 2 × TWOPI in chirikov.c, rounded down
  CDP.process({
    key: 'chirikov', program: 'chirikov', argv0: 'chirikov', title: 'CHIRIKOV', processId: 'cdp.chirikov.chirikov',
    manual: 'chirikov', manualLabel: 'CDP usage text', engine: ['chirikov'], input: 'none', dataPanel: true,
    paths: {cdp: 'Outside the CDP manuals › GENERATORS › CHIRIKOV', soundshaper: 'not in Soundshaper', command: 'chirikov chirikov'},
    intro: mode => mode < 3
      ? 'Read a sine table at the driving frequency and add a phase step that depends on the current phase (Chirikov standard map in mode 1, circle map in mode 2). With damping 0 the output is a sine wave; larger damping values give periodic, then chaotic waveforms.'
      : 'Compute the same map as modes 1–2 and write one MIDI pitch per time step instead of a sound. Each value is one table step at 44.1 kHz: the driving frequency sets how far the phase moves between two output values.',
    modes: [{label: 'Chirikov standard map · sound'}, {label: 'Circle map · sound'}, {label: 'Chirikov standard map · MIDI pitch data'}, {label: 'Circle map · MIDI pitch data'}],
    timeline: {...duration([0, 32767], 2), label: mode => mode < 3 ? 'Output duration (dur, s)' : 'Data duration (dur, s)'},
    params: [
      pitch('frq', 'Driving frequency', [.001, 10000], 220, 'Hz', {native: 'frq', group: 'Map'}),
      curve('damping', 'Damping (coupling strength K)', [0, KMAX], 0, '', {native: 'damping', rangeText: '0–4π', group: 'Map', view: [0, KMAX]}),
      {...SYNTH_SETTINGS.rateField('srate'), modes: sound},
      number('splice', 'Start and end splice', [1, 50], 50, 'ms', {native: 'dovesplice', modes: sound, common: 'splice'}),
      curve('pmin', 'Bottom of MIDI pitch range', [24, 96], 48, 'MIDI', {native: 'pmin', modes: text, group: 'Pitch range'}),
      curve('pmax', 'Top of MIDI pitch range', [24, 96], 72, 'MIDI', {native: 'pmax', modes: text, group: 'Pitch range'}),
      curve('timestep', 'Time step between values', [.02, 2], .1, 's', {native: 'timestep', modes: text, group: 'Timing'}),
      curve('timerand', 'Time randomisation', [0, 1], 0, '', {native: 'timerand', modes: text, group: 'Timing', rangeText: '0–1, fraction of the step'}),
      {...SYNTH_SETTINGS.format, modes: sound}
    ],
    modules: [{use: 'textResult', modes: text, label: 'Time and MIDI-pitch breakpoint file written by CDP', name: 'chirikov-pitch.txt',
      summary: t => 'Rendered · ' + t.split(/\r?\n/).filter(l => l.trim()).length + ' time / pitch pairs'}],
    textResult: mode => mode > 2,
    outputPath: (mode, state) => mode > 2 ? '/out.txt' : state.float ? '-f/out.wav' : '/out.wav',
    outPattern: mode => mode > 2 ? '^out$' : undefined,   // CHIRIKOV-003: CDP drops the extension of the text output
    argv: mode => mode < 3 ? ['@duration', 'frq', 'damping', 'sr', 'splice'] : ['@duration', 'frq', 'damping', 'pmin', 'pmax', 'timestep', 'timerand'],
    rollLookupRate: ({state, mode}) => mode < 3 ? state.sr : 44100,
    check(state, {duration, mode}) {
      if (mode < 3) {
        if (Math.round(state.splice * .001 * state.sr) * 2 >= Math.round(duration * state.sr)) return 'The output must be longer than two splices (CDP: “Duration too short for dovetailing splices”).';
      } else if (!(duration > 0)) return 'Enter a positive data duration.';
      return '';
    },
    readout(state, ctx) {
      if (ctx.mode < 3) return '';
      const at = id => ctx.curves.atCursor(id);
      const a = at('pmin'), b = at('pmax'), lowP = Math.min(a, b), highP = Math.max(a, b);
      return 'At the cursor CDP writes pitches from ' + CDP.util.fmt(2 * lowP - highP, 4) + ' to ' + CDP.util.fmt(highP, 4) + ' MIDI (not ' + CDP.util.fmt(lowP, 4) + ' to ' + CDP.util.fmt(highP, 4) + '). For a range a–b, set pmin to (a+b)/2 and pmax to b.';
    },
    notes: [
      {id: 'CHIRIKOV-001', text: 'Pitch modes 3–4: the usage says the output is scaled between pmin and pmax, but chirikov.c multiplies the sine-table value (−1 to 1) by pmax − pmin and adds pmin. The output therefore runs from pmin − (pmax − pmin) to pmax, centred on pmin. Checked with cdp-wasm 0.7.0: pmin 48, pmax 72 gives values down to about 24. The readout shows the range CDP writes at the cursor.'},
      {id: 'CHIRIKOV-002', text: 'Pitch modes 3–4: when pmin is above pmax CDP swaps the two values, but only for fixed values. With breakpoint files the values are used as written.'},
      {id: 'CHIRIKOV-003', text: 'Pitch modes 3–4: CDP removes the extension from the output name and writes the text file without one (out.txt becomes out). The page reads that file; the download is named chirikov-pitch.txt.'},
      {id: 'CHIRIKOV-004', text: 'Time randomisation (timerand) uses drand48 without a seed, so every render with the same settings gives the same times. The range is ±timerand/2 of the step, so times always rise.'},
      {id: 'CHIRIKOV-005', text: 'Damping is the coupling strength K of the map (0 to 4π). CDP divides it by 2π and adds K/2π × sin(phase) × table size to every table step. Sample rate is limited to the standard rates (16 000 to 96 000 Hz). The splice (dovesplice, 1–50 ms) cannot vary over time. The CDP manual has no page for CHIRIKOV; the CDP help shows the program’s usage text.'}
    ]
  });
})();
