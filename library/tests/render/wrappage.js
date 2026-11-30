// Render scenarios for WRAPPAGE (tests/render.js). Random: compared by format only.
module.exports = {
  program: 'wrappage', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'fixed centre', random: true, randomLength: true, argv: ['wrappage', '/in.wav', '/out.wav', '1.5', '2', '2', '1', '1', '1', '2', '2', '50', '50', '0', '0', '1', '1', '5', '5', '5', '5', '0', '0.5', '0']},
    {name: 'centre file, 4 channels, two sources', random: true, randomLength: true, parameters: {centreType: 1, outchans: 4, mult: 2, expsplice: true},
      auxWav: {selector: '#lsAdd', file: 'mono-b.wav', path: '/in2.wav'}, automation: {pitch: {value: -3}, hpitch: {value: 3}}},
    {name: 'centre beyond channels', parameters: {centre: 3}, problem: 'The centre (3) is beyond the output channels (2).'},
    {name: 'stereo refused', wav: 'stereo.wav', problem: 'WRAPPAGE works only on mono files.'}
  ]
};
