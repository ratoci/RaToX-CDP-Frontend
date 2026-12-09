module.exports = {
  program: 'spec', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Cut a region', parameters: {starttime: .2, endtime: .8}, argv: ['cut', '/in.ana', '/out.ana', '0.2', '0.8']},
    {name: 'Cut PVOC-EX', analysisSource: {format: 'pvx', flags: ['-c128']}, parameters: {starttime: .1, endtime: .4},
      argv: ['cut', '/in.pvx', '/out.pvx', '0.1', '0.4']},
    {name: 'Reject times within one frame', parameters: {starttime: .2, endtime: .20001}, problem: /Incompatible start and end times for cut/}
  ]
};
