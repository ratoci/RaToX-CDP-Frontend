// Render scenarios for PHASOR (tests/render.js).
module.exports = {
  program: 'phasor', wav: 'mono-a.wav',
  list: [
    {name: 'CDP defaults: 2 streams, 1 channel', argv: ['phasor', '/in.wav', '-f/out.wav', '2', '1', '0.5', '1']},
    {name: '4 streams on 2 channels, offset 40 ms', parameters: {streams: 4, ochans: 2, offset: 40},
      automation: {phasfrq: {curve: false, value: .5}, shift: {curve: false, value: 2}},
      argv: ['phasor', '/in.wav', '-f/out.wav', '4', '0.5', '2', '2', '-o40']},
    {name: '5 streams surround on 4 channels, -e', parameters: {streams: 5, ochans: 4, surround: true, warn: true}},
    {name: 'phasfrq and shift curves', parameters: {streams: 3, ochans: 3},
      automation: {phasfrq: {curve: true, points: [[0, 2], [2, 4]]}, shift: {curve: true, points: [[0, 0], [2, 3]]}}},
    {name: 'PHASOR-006: phasfrq 2 to 8 Hz rejected (packets without input refill)', parameters: {streams: 3, ochans: 3},
      automation: {phasfrq: {curve: true, points: [[0, 2], [2, 8]]}}, problem: /^CDP fault: with this phasfrq/},
    {name: 'PHASOR-001: phasfrq 0.3 pads the output to the end of the packet', automation: {phasfrq: {curve: false, value: .3}}},
    {name: 'more channels than streams rejected', parameters: {streams: 2, ochans: 3}, problem: /must not exceed the number of streams/},
    {name: 'surround with 2 channels rejected', parameters: {streams: 4, ochans: 2, surround: true}, problem: /needs more than 2 output channels/},
  ]
};
