// Render scenarios for FILTER LOHI (tests/render.js). LOHI-002: the response is one 2nd-order section.
const f = [50, 100, 200, 400, 700, 1000, 1500, 2000, 3000, 5000, 8000, 12000, 16000];
module.exports = {
  program: 'filter', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 defaults (low-pass)', mode: 1, argv: ['lohi', '1', '/in.wav', '-f/out.wav', '-60', '1000', '1500', '-t1']},
    {name: 'mode 2 MIDI notes are sent as Hz in mode 1 (LOHI-001)', mode: 2, parameters: {passMidi: 69, stopMidi: 57},
      argv: ['lohi', '1', '/in.wav', '-f/out.wav', '-60', '440', '220', '-t1']},
    {name: 'high-pass, prescale 1, stereo', wav: 'stereo.wav', mode: 1, parameters: {pass: 2000, stop: 1000, prescale: 1},
      argv: ['lohi', '1', '/in.wav', '-f/out.wav', '-60', '2000', '1000', '-t1', '-s1']},
    {name: 'response low-pass −60 dB 1000/1500 (order 16 reported)', noise: 8, mode: 1, parameters: {tail: 0}, response: f},
    {name: 'response high-pass −60 dB 2000/1000', noise: 8, mode: 1, parameters: {pass: 2000, stop: 1000, tail: 0}, response: f},
    {name: 'response −96 dB 3000/3300 (order 112 reported)', noise: 8, mode: 1, parameters: {atten: -96, pass: 3000, stop: 3300, tail: 0}, response: f},
    {name: 'response mode 2: A5 to C6 low-pass', noise: 8, mode: 2, parameters: {passMidi: 81, stopMidi: 84, tail: 0}, response: f},
    {name: 'response attenuation 0', noise: 8, mode: 1, parameters: {atten: 0, tail: 0}, response: f}
  ]
};
