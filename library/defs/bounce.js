// BOUNCE · definition for cdp-lib
// CDP: bounce bounce inf outf count startgap shorten endlevel ewarp [-smin] [-c | -e]
CDP.process({
  key: 'bounce', program: 'bounce', argv0: 'bounce', title: 'BOUNCE', processId: 'cdp.bounce.bounce',
  paths: {cdp: 'Time domain › EXTEND › BOUNCE', soundshaper: 'Soundfile › REVERB/DELAY › BOUNCE', command: 'bounce bounce'},
  manual: 'bounce', engine: ['bounce'], output: '-f',
  intro: 'Repeat the source at successively shorter intervals. The initial gap is measured from one onset to the next.',
  params: [
    {id: 'count', native: 'count', type: 'integer', desc: 'Bounces', range: [1, 100], init: 8},
    {id: 'gap', native: 'startgap', type: 'number', desc: 'Initial gap', unit: 's', range: [.04, 10], init: 1},
    {id: 'ratio', native: 'shorten', type: 'number', desc: 'Gap multiplier', range: [.1, 1], init: .92},
    {id: 'level', native: 'endlevel', type: 'number', desc: 'Final relative level', range: [0, 1], init: .05},
    {id: 'warp', native: 'ewarp', type: 'number', desc: 'Decay exponent', range: [.01, 100], init: 1},
    {id: 'minimum', native: 'min', flag: '-s', type: 'number', desc: 'Minimum sound length', unit: 's', range: [0, 1], note: '0 = no shortening', init: .02},
    {id: 'trim', flag: '-e', type: 'switch', desc: 'Trim from the start'},
    {id: 'cut', flag: '-c', type: 'switch', desc: 'Cut overlapping copies'}
  ],
  argv: ['count', 'gap', 'ratio', 'level', 'warp', 'minimum', 'trim', 'cut'],
  readout: s => { const onsets = [0]; let gap = s.gap; for (let i = 0; i < Math.min(8, s.count); i++) { onsets.push(onsets.at(-1) + gap); gap *= s.ratio; } return 'Nominal onsets (s) · ' + onsets.map(t => CDP.util.fmt(t, 3)).join('  ·  ') + (s.count > 8 ? '  …' : ''); }
});
