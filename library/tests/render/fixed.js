// Render scenarios for FILTER FIXED (tests/render.js).
const f = [50, 100, 200, 400, 700, 1000, 1500, 2000, 3000, 5000, 8000, 12000, 16000];
module.exports = {
  program: 'filter', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 defaults', mode: 1, argv: ['fixed', '1', '/in.wav', '-f/out.wav', '6', '1000', '-t1']},
    {name: 'mode 3 band cut, prescale, stereo', wav: 'stereo.wav', mode: 3, parameters: {bw: 400, boost: -18, frq: 800, prescale: .5},
      argv: ['fixed', '3', '/in.wav', '-f/out.wav', '400', '-18', '800', '-t1', '-s0.5']},
    {name: 'boost above 36 dB rejected', mode: 1, parameters: {boost: 40}, problem: 'Boost or cut (boost/cut, −96 to 36 dB, negative = cut) requires a value between -96 and 36.'},
    {name: 'response mode 1 low shelf +12 dB at 500 Hz', noise: 8, mode: 1, parameters: {boost: 12, frq: 500, tail: 0}, response: f},
    {name: 'response mode 2 high shelf −12 dB at 2000 Hz', noise: 8, mode: 2, parameters: {boost: -12, frq: 2000, tail: 0}, response: f},
    {name: 'response mode 3 band +10 dB at 1000 Hz, bw 300', noise: 8, mode: 3, parameters: {boost: 10, frq: 1000, bw: 300, tail: 0}, response: f},
    {name: 'response mode 3 band −20 dB at 3000 Hz, bw 1000, prescale 0.5', noise: 8, mode: 3, parameters: {boost: -20, frq: 3000, bw: 1000, prescale: .5, tail: 0}, response: f},
    {name: 'response mode 1 +3 dB at 300 Hz (half-boost edge)', noise: 8, mode: 1, parameters: {boost: 3, frq: 300, tail: 0}, response: f}
  ]
};
