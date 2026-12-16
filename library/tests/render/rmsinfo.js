module.exports = {
  program: 'rmsinfo', wav: 'stereo.wav', textStdout: true,
  list: [
    {name: 'scan the whole file', argv: ['/in.wav']},
    {name: 'scan a bounded interval with normalised levels', parameters: {normalised: true, startpos: 0.2, endpos: 0.6}, argv: ['-n', '/in.wav', '0.2', '0.6']},
    {name: 'use zero start with explicit end', parameters: {endpos: 0.1}, argv: ['/in.wav', '0', '0.1']},
    {name: 'scan from a start to the end of source', parameters: {startpos: 0.1}, argv: ['/in.wav', '0.1']},
    {name: 'reject start and end on the same sample frame', parameters: {startpos: 0, endpos: 0.000001}, problem: /endpos must be beyond startpos/},
    {name: 'reject an end outside the source', parameters: {endpos: 3}, problem: /Scan end.*requires/}
  ]
};
