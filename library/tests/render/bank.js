// Render scenarios for FILTER BANK (tests/render.js). BANK normalises its output (BANK-001), so the response is
// compared as a shape (relative). Scatter draws new random values each run (BANK-004): format and length only.
module.exports = {
  program: 'filter', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 harmonic series, defaults', mode: 1, argv: ['bank', '1', '/in.wav', '-f/out.wav', '20', '1', '100', '4000', '-t1']},
    {name: 'mode 2 odd harmonics, Q breakpoints, double filtering', mode: 2, parameters: {lof: 150, hif: 3000, double: true},
      automation: {q: {curve: true, points: [[0, 5], [1.5, 200]]}}},
    {name: 'mode 3 subharmonics, stereo', wav: 'stereo.wav', mode: 3, parameters: {lof: 80, hif: 2000},
      argv: ['bank', '3', '/in.wav', '-f/out.wav', '20', '1', '80', '2000', '-t1']},
    {name: 'mode 4 offset 40, tail 0', mode: 4, parameters: {offset: 40, tail: 0},
      argv: ['bank', '4', '/in.wav', '-f/out.wav', '20', '1', '100', '4000', '40', '-t0']},
    {name: 'mode 5 four filters, gain 2 (no effect, BANK-001)', mode: 5, parameters: {count: 4, gain: 2, tail: .5}},
    {name: 'mode 6 octaves, inverted range', mode: 6, parameters: {interval: 12, lof: 3000, hif: 110},
      argv: ['bank', '6', '/in.wav', '-f/out.wav', '20', '1', '3000', '110', '12', '-t1']},
    {name: 'scatter 0.5 (random each run)', mode: 1, parameters: {scat: .5}, random: true,
      argv: ['bank', '1', '/in.wav', '-f/out.wav', '20', '1', '100', '4000', '-t1', '-s0.5']},
    {name: 'BANK-003 negative band blocked', mode: 4, parameters: {offset: -250},
      problem: 'CDP fault BANK-003: band 2 would lie at -50 Hz (lofrq × 2 + offset). CDP filters a negative frequency with an unstable resonator and writes clipped noise. Use an offset of at least -200 Hz (−2 × lofrq).'},
    {name: 'offset −200 (band at 0 Hz) allowed', mode: 4, parameters: {offset: -200}},
    {name: 'too many filters', mode: 1, parameters: {lof: .1, hif: 22050}, problem: 'CDP would stop: “Too many filters [220499]: max 2000”. Narrow the frequency range.'},
    {name: 'too few filters, mode 4', mode: 4, parameters: {lof: 100, hif: 150, offset: 60}, problem: 'CDP would stop: “Too few filters in range specified.” lofrq + offset must lie below hifrq.'},
    {name: 'response shape, mode 1', noise: 12, mode: 1, relative: true, parameters: {lof: 300, hif: 2000, tail: 0},
      response: [150, 300, 450, 600, 750, 900, 1200, 1500, 1800, 3000, 6000]},
    {name: 'response shape, mode 5, Q 8, double filtering', noise: 12, mode: 5, relative: true, parameters: {lof: 200, hif: 5000, count: 3, double: true, tail: 0},
      automation: {q: {curve: false, value: 8}}, response: [100, 200, 400, 585, 1000, 1710, 3000, 6000, 12000]},
    {name: 'BANK-007 Q curve 200 → 5: output and plot use Q 5', noise: 12, mode: 1, relative: true, parameters: {lof: 300, hif: 2000, tail: 0},
      automation: {q: {curve: true, points: [[0, 200], [.5, 5]]}}, response: [150, 300, 450, 600, 750, 900, 1200, 1500, 1800, 3000, 6000]},
    {name: 'BANK-007 Q curve 200 → 5 with tail 1: the page writes one copy per pass', mode: 1, parameters: {lof: 300, hif: 2000, tail: 1},
      automation: {q: {curve: true, points: [[0, 200], [2, 5]]}}},
    {name: 'BANK-008 Q curve with a 9 s tail renders (the plain table runs out)', mode: 1, parameters: {tail: 9},
      automation: {q: {curve: true, points: [[0, 200], [.5, 5]]}}}
  ]
};
