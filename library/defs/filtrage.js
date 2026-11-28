// FILTRAGE FILTRAGE · definition for cdp-lib
// CDP: filtrage filtrage 1 outfiltdata dur cnt min max distrib rand ampmin amprand ampdistrib [-sseed]
//      filtrage filtrage 2 outfiltdata dur cnt min max distrib rand ampmin amprand ampdistrib timestep timerand [-sseed]
// Writes a VARIBANK datafile (pitches as MIDI values, so for VARIBANK mode 2). No input sound.
// Ranges from the CDP8 source (dev/new/filtrage.c: setup_filtrage_param_ranges_and_defaults) and checked with cdp-wasm 0.7.0.
CDP.process({
  key: 'filtrage', program: 'filtrage', argv0: 'filtrage', title: 'FILTRAGE', processId: 'cdp.filtrage.filtrage',
  plotsBesideTimeline: true, input: 'none',
  paths: {cdp: 'Time domain › FILTER › FILTRAGE', soundshaper: 'not yet verified', command: 'filtrage filtrage'},
  manual: 'filtrage', engine: ['filtrage'], outputPath: () => '/out.txt', outPattern: '^out\\.txt$', textResult: true,
  intro: 'Writes a datafile for FILTER VARIBANK with a set of filters spread over a MIDI pitch range, with randomised pitches and levels. Mode 2 writes a new set at regular, optionally randomised, time steps. The file holds MIDI values: use it with VARIBANK mode 2.',
  modes: [{label: 'One fixed filter set'}, {label: 'Filter sets at time steps'}],
  params: [
    {id: 'dur', native: 'dur', type: 'number', desc: 'Duration spanned by the file', unit: 's', range: [0, 32767], init: 10},
    {id: 'cnt', native: 'cnt', type: 'integer', desc: 'Number of filters', range: [2, 400], init: 16},
    {id: 'min', native: 'min', type: 'number', desc: 'Lowest pitch', unit: 'MIDI', range: [0, 127], init: 36},
    {id: 'max', native: 'max', type: 'number', desc: 'Highest pitch', unit: 'MIDI', range: [0, 127], note: 'not reached (FILTRAGE-001)', init: 96},
    {id: 'distrib', native: 'distrib', type: 'number', desc: 'Pitch distribution', range: [.01, 100], rangeText: '0.01–100', note: '1 = even in pitch, above 1 closer at the bottom, below 1 closer at the top', init: 1},
    {id: 'rand', native: 'rand', type: 'number', desc: 'Pitch randomisation', range: [0, 1], note: 'moves filters up only, except the last (FILTRAGE-001)', init: 0},
    {id: 'ampmin', native: 'ampmin', type: 'number', desc: 'Lowest amplitude', range: [0, 1], note: 'highest = 1', init: .1},
    {id: 'amprand', native: 'amprand', type: 'number', desc: 'Amplitude randomisation', range: [0, 1], init: 0},
    {id: 'ampdistrib', native: 'ampdistrib', type: 'number', desc: 'Amplitude order', range: [-1, 1], rangeText: '−1 to 1', note: '1 rising with pitch, −1 falling, 0 random', init: 0},
    {id: 'timestep', native: 'timestep', type: 'number', desc: 'Time between filter sets', unit: 's', range: [.01, 3600], init: 1, modes: [2]},
    {id: 'timerand', native: 'timerand', type: 'number', desc: 'Time step randomisation', range: [0, 1], init: 0, modes: [2]},
    {id: 'seed', native: 'seed', flag: '-s', type: 'integer', desc: 'Random seed', range: [0, 512], note: '0 = not set', init: 0, omitWhen: s => s.seed === 0, common: 'seed'}
  ],
  modules: [{use: 'textResult', label: 'VARIBANK datafile written by CDP (MIDI pitches)', name: 'filtrage.txt', from: 'FILTRAGE',
    openIn: [{label: 'Open in VARIBANK (MIDI, mode 2)', page: 'Varibank.html', key: 'varibank', file: '/bank.txt', mode: 2}],
    summary: text => { const lines = text.split(/\r?\n/).filter(l => l.trim()); return 'Rendered · ' + lines.length + ' line' + (lines.length === 1 ? '' : 's') + ' × ' + ((lines[0]?.trim().split(/\s+/).length || 1) - 1) / 2 + ' filters'; }}],
  argv: ['dur', 'cnt', 'min', 'max', 'distrib', 'rand', 'ampmin', 'amprand', 'ampdistrib', 'timestep', 'timerand', 'seed'],
  check: s => {
    if (s.min >= s.max) return 'Lowest pitch must be below the highest pitch (CDP: “INCOMPATIBLE MAXIMUM AND MINIMUM MIDI VALUES”).';
    const d = Math.abs(s.ampdistrib); if (d < 1 && s.cnt * (1 - d) < 2) return 'Amplitude order too close to ' + (s.ampdistrib < 0 ? '−1' : '1') + ' for ' + s.cnt + ' filters: CDP needs number of filters × (1 − |ampdistrib|) of at least 2 (“FILTER DISTRIBUTION TOO CLOSE TO 1”). Use ' + (s.ampdistrib < 0 ? '−1' : '1') + ' exactly or move it towards 0.';
    return '';
  },
  notes: [
    {id: 'FILTRAGE-001', text: 'Pitch range. Filter n of cnt is placed at min + (max − min) × (n ÷ cnt)^distrib, n = 0 … cnt − 1, so the highest filter lies one step below max (with 4 filters from 40 to 80: 40, 50, 60, 70). Randomisation (rand) then moves the filters, but never down except the last: CDP draws a value from −½ to ½ for each inner filter and, when it is negative, subtracts it times the gap below, which moves the filter up as well. So inner filters rise by up to rand × half the gap above or below, the first filter rises by up to rand × half the gap above, and only the last filter falls (by up to rand × half the gap below). In 60 seeded runs no inner filter lay below its unrandomised place.'},
    {id: 'FILTRAGE-002', text: 'Amplitudes. Before randomisation they rise evenly from ampmin to 1 with the filter number (ampdistrib 1) or fall (−1). With |ampdistrib| below 1 the amplitudes are shuffled within groups of cnt × (1 − |ampdistrib|) filters; at 0 all are shuffled. CDP stops when a group would hold fewer than 2 filters.'},
    {id: 'FILTRAGE-003', text: 'Times. Mode 1 writes two identical lines, at 0 and at dur; with dur 0 both lines are at 0 and VARIBANK rejects the file (“Time is out of sequence”). Mode 2 writes a line every timestep, each moved by up to ± timestep × timerand ÷ 2, until the step passes dur, and always at least 2 lines; the last time can lie beyond dur.'},
    {id: 'FILTRAGE-004', text: 'Random seed. With -s the same values are written on every run. Without -s, cdp-wasm 0.7.0 also writes the same values every run (the random generator starts from a fixed state); a different seed gives different values.'},
    {id: 'FILTRAGE-005', text: 'Use. The file holds MIDI values, six decimals, and amplitudes 0–1: load it in VARIBANK with mode 2 (Load datafile). Parameters are fixed values; the manual allows no breakpoint files.'}
  ]
});
