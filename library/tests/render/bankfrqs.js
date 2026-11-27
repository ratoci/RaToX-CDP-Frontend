// Render scenarios for FILTER BANKFRQS (tests/render.js). The page's text file must equal the direct cdp-wasm run
// and the page's own preview (defs/bank-frqs.js) printed as CDP prints it.
module.exports = {
  program: 'filter', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 harmonic series', mode: 1, parameters: {lof: 100, hif: 1000}, argv: ['bankfrqs', '1', '/in.wav', '/out.txt', '100', '1000'],
      expectText: '100.000000\n200.000000\n300.000000\n400.000000\n500.000000\n600.000000\n700.000000\n800.000000\n900.000000\n'},
    {name: 'mode 2 odd harmonics', mode: 2, parameters: {lof: 55, hif: 3000}, expectFrom: 'bankPreview'},
    {name: 'mode 3 subharmonics', mode: 3, parameters: {lof: 100, hif: 1000}, expectFrom: 'bankPreview'},
    {name: 'mode 4 offset (first band without offset, BANK-002)', mode: 4, parameters: {lof: 100, hif: 1000, offset: 40}, expectFrom: 'bankPreview'},
    {name: 'mode 4 negative offset writes a negative frequency', mode: 4, parameters: {lof: 100, hif: 1000, offset: -250}, expectFrom: 'bankPreview'},
    {name: 'mode 5 2000 filters', mode: 5, parameters: {lof: 100, hif: 1000, count: 2000}, expectFrom: 'bankPreview'},
    {name: 'mode 5 seven filters, inverted range', mode: 5, parameters: {lof: 4000, hif: 60, count: 7}, expectFrom: 'bankPreview'},
    {name: 'mode 6 quarter tones', mode: 6, parameters: {lof: 440, hif: 880, interval: .25}, expectFrom: 'bankPreview'},
    {name: 'mode 6 fifths, nyquist', mode: 6, parameters: {lof: 30, hif: 22050, interval: 7}, expectFrom: 'bankPreview'},
    {name: 'too many filters', mode: 1, parameters: {lof: .1, hif: 22050}, problem: 'CDP would stop: “Too many filters [220499]: max 2000”. Narrow the frequency range.'},
    {name: 'hifrq above nyquist rejected', mode: 1, parameters: {hif: 30000}, problem: 'High frequency (hifrq, 0.1 Hz to nyquist, not reached) requires a value between 0.1 and 22050.'}
  ]
};
