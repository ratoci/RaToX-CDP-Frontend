// Render scenarios for RETIME (tests/render.js). gaps.wav has five events separated by silence.
module.exports = {
  program: 'retime', wav: 'gaps.wav', dataPanel: true, textModes: [11, 12],
  list: [
    {name: 'mode 1 peaks on the beat', argv: ['retime', '1', '/in.wav', '/out.wav', '/refpoints.txt', '120'], tables: {'/refpoints.txt': '0.1\n0.6\n1.2\n'}},
    {name: 'mode 1 beat duration 0.4 s', parameters: {tempo: .4}},
    {name: 'mode 1 tempo 10 refused', parameters: {tempo: 10}, problem: /^Tempo/},
    {name: 'mode 2 resync', mode: 2, automation: {peakwidth: {value: 30}}},
    {name: 'mode 3 shorten events', mode: 3},
    {name: 'mode 4 pulsed', mode: 4, parameters: {tempo4: 90, pregain: .8}},
    {name: 'mode 5 slower, from 0.4 s', mode: 5, automation: {factor: {value: .5}}, parameters: {start: .4}},
    {name: 'mode 5 speed curve', mode: 5, automation: {factor: {curve: true, points: [[0, 1], [1.9, 3]]}}},
    {name: 'mode 6 at beats', mode: 6, parameters: {offset: .2}},
    {name: 'mode 7 at times', mode: 7},
    {name: 'mode 8 repeat', mode: 8, parameters: {repeats: 3, count: 2}},
    {name: 'mode 9 mask', mode: 9},
    {name: 'mode 9 bad mask', mode: 9, preset: {mask: '1 2'}, problem: 'The mask may hold only 0 and 1.'},
    {name: 'mode 10 accents', mode: 10, parameters: {meter: 3, pregainP: .9}},
    {name: 'mode 11 printed', mode: 11, textStdout: true, argv: ['retime', '11', '/in.wav', '50']},
    {name: 'mode 12 start time', mode: 12, argv: ['retime', '12', '/in.wav', '/out.txt']},
    {name: 'mode 13 move found peak', mode: 13},
    {name: 'mode 14 move given peak', mode: 14, parameters: {goal: 1.2, peaktime: .7}}
  ]
};
