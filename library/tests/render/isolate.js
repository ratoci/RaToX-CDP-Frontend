// Render scenarios for ISOLATE (tests/render.js). Numbered outputs from 0, compared with a direct run (ISOLATE-001).
module.exports = {
  program: 'isolate', wav: 'mono-a.wav', dataPanel: true, numberedWavs: true, collectPrefix: '/out',
  list: [
    {name: 'two segments + remnant', argv: ['isolate', '1', '/in.wav', '-f/out', '/cuts.txt', '-s15'], tables: {'/cuts.txt': '0.1 0.3\n0.5 0.9\n'}, fileCount: 3},
    {name: 'grouped segments, reversed', mode: 2, preset: {regionText: '0.1 0.3 0.5 0.7\n1 1.4'}, parameters: {reverse: true}},
    {name: 'by level', mode: 3, wav: 'gaps.wav', parameters: {dbon: -20, dboff: -40}},
    {name: 'slices, padded', mode: 4, preset: {list: '0.5 1 1.5'}, parameters: {pad: true}},
    {name: 'slices overlapped', mode: 5, preset: {list: '0.5 1 1.5'}, parameters: {dovetail: 10}},
    {name: 'splice too long for min', mode: 3, wav: 'gaps.wav', parameters: {splice: 40, min: 50}, problem: /2 × splice|splice/}
  ]
};
