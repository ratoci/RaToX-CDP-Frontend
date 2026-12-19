const assert = require('node:assert/strict');

module.exports = {
  program: 'matrix', wav: 'mono-b.wav', dataPanel: true,
  async prepareInputs({cdp, scenario, page, wavBytes}) {
    if (scenario.mode !== 2 || scenario.problem) return {};
    const generated = await cdp.run('matrix', ['matrix', '1', '/in.wav', '/out.wav', '8', '3'],
      {inputs: {'/in.wav': wavBytes}, outputs: ['/out.txt']});
    const text = new TextDecoder().decode(generated.outputs['/out.txt']);
    await page.locator('#dataText-matrix').fill(text);
    return {};
  },
  list: [
    {name: 'Generate and apply a native matrix', mode: 1, parameters: {analchans: 8}, random: true},
    {name: 'Apply the generated matrix cyclically', mode: 2, parameters: {cyclic: true}},
    {name: 'Exchange the real and imaginary parts', mode: 3, parameters: {analchans: 128}},
    {name: 'Invert the phase', mode: 4, parameters: {analchans: 128}},
    {name: 'Reject an FFT size that is not a power of two', mode: 3, parameters: {analchans: 100}, problem: /power of 2/},
    {name: 'Require matrix text', mode: 2, problem: /No data in matrix file/},
    {name: 'Reject overlap outside 1–4', mode: 2, paste: {path: '/matrix.txt', text: '5\n0\n0\n'}, problem: /overlap must be in the range/},
    {name: 'Reject a matrix element outside range', mode: 2, paste: {path: '/matrix.txt', text: '3\n2\n0\n'}, problem: /Matrix value out of range/},
    {name: 'Reject invalid matrix dimensions', mode: 2, paste: {path: '/matrix.txt', text: '3\n0\n0\n0\n'}, problem: /invalid number of values/}
  ],
  async afterRender(page, scenario) {
    if (scenario.mode === 1) assert.match(await page.locator('#textOut').innerText(), /^3\n/);
  }
};
