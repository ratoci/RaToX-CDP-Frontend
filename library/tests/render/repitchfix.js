module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryResult: true,
  list: [
    {name: 'Interpolate and smooth two-window glitches', parameters: {use_N: true, N: 2, wide: true}, argv: ['fix', '/in.frq', '/out.frq', '-s2', '-w', '-i']},
    {name: 'CDP rejects its two-window flag with one pass', parameters: {use_N: true, wide: true}, renderError: '-w flag cannot be used without -s flag.'},
    {name: 'Remove a range and force endpoint frequencies', parameters: {use_t1: true, t1: .1, use_t2: true, t2: .4, use_f1: true, use_f2: true, interp: false}},
    {name: 'Reject the two-window flag without smoothing', parameters: {wide: true}, problem: /-w flag cannot be used without -s flag/},
    {name: 'Reject reversed removal boundaries', parameters: {use_t1: true, t1: .6, use_t2: true, t2: .2}, problem: /Remove-pitch times incompatible/}
  ]
};
