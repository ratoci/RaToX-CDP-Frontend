// Render scenarios for PSOW SUSTAIN2 (tests/render.js). No pitch trace.
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'grain 0.6–0.61 s, 3 s', parameters: {start: .6, end: .61, nudge: 0}, duration: 3, argv: ['sustain2', '/in.wav', '/out.wav', '0.6', '0.61', '3', '6.5', '0', '0']},
    {name: 'nudge 2 with vibrato', parameters: {start: .6, end: .61, nudge: 2}, duration: 3, automation: {vibfrq: {value: 5}, vibdepth: {value: 1}}},
    {name: 'end before start', parameters: {start: .6, end: .5}, duration: 3, problem: /end must be after start/}
  ]
};
