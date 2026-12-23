// One definition for CHORD and RTX CHORD. With rtx, mode 3 is rendered chord by chord and joined by the page
// (defs/rtxchord.js).
window.defineChord = function (rtx = null) {
  const {number, integer, option, text, tableArg, numberData, process} = SYNTH_FIELDS;
  const {channels, format, outputPath} = SYNTH_SETTINGS;
  const minHz = 1 / 7200, minMidi = 69 + 12 * Math.log2(minHz / 440), maxHz = 440 * 2 ** ((127 - 69) / 12);
  const modes = [{label: 'MIDI pitches'}, {label: 'Frequencies'}, {label: 'MIDI chord sequence'}];
  const chordMinimum = Math.max(minMidi, -99);
  process(rtx ? 'RTXChord' : 'Chord', 'synth', 'chord', {
    title: rtx ? 'RTX CHORD' : 'CHORD', manual: 'chord', legacyName: 'Chord',
    ...(rtx ? {
      firstMode: 3, workerCode: rtx.workerCode, downloadSuffix: 'rtx-chord',
      paths: {group: 'RTX Processes', cdp: 'Time domain › SYNTH › CHORD', command: 'synth chord'}
    } : {}),
    modes,
    intro: rtx ? 'In sequence mode, each chord takes an equal share of the output duration. RTX CHORD renders each chord separately and joins the WAVs.' :
      'Generate simultaneous sine tones from a list of pitches. The native sequence mode accepts up to two chords. Use RTX Chord for longer sequences.',
    modules: [
      {use: 'chordInput', files: [
        {key: 'midi', unit: 'midi', range: [minMidi, 127]},
        {key: 'hertz', unit: 'hz', range: [minHz, maxHz]},
        {key: 'chords', unit: 'midi', range: [chordMinimum, 127], separator: -99, maxChords: rtx ? undefined : 2}
      ]},
      text('midi', 'datafile', 'MIDI pitches', 'MIDI equivalent of 1/7200 Hz to 127', '60 64 67\n', {modes: [1]}),
      text('hertz', 'datafile', 'Frequencies', '1/7200 Hz to MIDI 127 in Hz', '220 275 330\n', {modes: [2]}),
      text('chords', 'datafile', 'Chord sequence', 'MIDI −99 to 127, below −99 separates chords',
        rtx ? '60 64 67\n-100\n62 65 69\n-100\n55 59 62\n' : '60 64 67 -100 62 65 69\n', {modes: [3]}),
      ...(rtx ? [{use: 'rtxChord'}] : [])
    ],
    params: [SYNTH_SETTINGS.rateField('sr'), channels, number('dur', 'Output duration', [.04, 7200], 1, 's', {common: 'duration'}),
      number('amp', 'Output amplitude', [0, 1], .65, 'linear', option('-a', {common: 'gain'})),
      integer('tabsize', 'Wavetable size', [256, 4096], 4096, 'samples', option('-t', {note: 'rounded down to a multiple of 4'})), {...format, legacyField: '-f'}],
    argv: ['midi', 'hertz', 'chords'].map(tableArg).concat(['sr', 'chans', 'dur', 'amp', 'tabsize']),
    outputPath,
    check(state, ctx) {
      const values = numberData(ctx, ['midi', 'hertz', 'chords'][ctx.mode - 1]);
      const [lo, hi] = ctx.mode === 2 ? [minHz, maxHz] : [minMidi, 127];
      if (!values.length || values.some(v => !(v >= lo && v <= hi) && !(ctx.mode === 3 && v < -99))) return 'Enter pitches within the chosen datafile range.';
      if (ctx.mode === 3) {
        if (values[0] < -99 || values.at(-1) < -99 || values.some((v, i) => v < -99 && values[i - 1] < -99)) return 'Put at least one pitch in every chord.';
        const fault = rtx ? rtx.check(ctx) : CHORD_FAULTS.checkSequence(values);
        if (fault) return fault;
      }
      return SYNTH_FAULTS.check(state, state.dur);
    },
    notes: [
      {id: 'WAVE-001', text: 'CHORD shares the signed sample-count limit with WAVE.'},
      ...(rtx ? [{id: 'CHORD-002', text: 'Native mode 3 skips intermediate chords. In sequence mode this RTX page runs CDP CHORD mode 1 once per chord, divides the requested output frames between the chords and joins the pieces with their native fades.'}] : [
        {id: 'CHORD-001', text: 'Mode 3 accepts a sequence of up to two MIDI chords with a separator below −99.'},
        {id: 'CHORD-002', text: 'When a mode 3 file contains more than two chords, CDP plays only the first and last. The editor blocks longer sequences before rendering. Open <a href="RTXChord.html">RTX Chord</a> to render a longer sequence.'}
      ])
    ]
  });
};
