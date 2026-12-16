const assert = require('node:assert/strict');
module.exports = {
  program: 'chxformat', wav: 'stereo.wav', textModes: [1, 2, 4], textStdout: true,
  async makeSource(cdp, wav, scenario) {
    if (scenario.standard) return wav;
    const r = await cdp.run('interlx', ['-t1', '/source.wav', '/stereo.wav', '0'],
      {inputs: {'/stereo.wav': wav}, collect: [{prefix: '/source', ext: 'wav'}]});
    return r.outputs['/source.wav'];
  },
  async prepareInputs({scenario, inputBytes}) { return scenario.mode === 3 ? {'/out.wav': inputBytes} : {}; },
  list: [
    {name: 'inspect WAVE_EX', mode: 1, argv: ['/in.wav']},
    {name: 'preview a hexadecimal speaker mask', mode: 2, preset: {mask: '0x33'}, argv: ['-t', '-s0x33', '/in.wav']},
    {name: 'edit the staged copy of the speaker mask', mode: 3, preset: {mask: '51'}, argv: ['-s51', '/out.wav'], mask: 51},
    {name: 'change GUID to Ambisonic B-format', mode: 3, parameters: {guid: 2}, argv: ['-g2', '/out.wav'], ambisonic: true, mask: 0},
    {name: 'print the valid speaker bits', mode: 4, argv: ['-m']},
    {name: 'require WAVE_EX', mode: 1, standard: true, problem: /not a recognized WAVEX/},
    {name: 'reject malformed speaker masks', mode: 2, preset: {mask: '1.2'}, problem: /Bad format for mask/},
    {name: 'reject unsupported speaker bits', mode: 2, preset: {mask: '0x40000'}, problem: /Mask value out of range/},
    {name: 'reject too many speaker positions', mode: 2, preset: {mask: '31'}, problem: /exceeds the source channel count/},
    {name: 'require a change in modify mode', mode: 3, problem: /Choose a subformat or speaker mask/}
  ],
  async afterRender(page, scenario) {
    if (scenario.mode !== 3) return;
    const result = await page.evaluate(() => {
      const bytes = CDP.page.result.bytes;
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      let mask;
      for (let p = 12; p + 8 <= bytes.length; p += 8 + view.getUint32(p + 4, true) + view.getUint32(p + 4, true) % 2) {
        if (view.getUint32(p) === 0x666d7420) { mask = view.getUint32(p + 28, true); break; }
      }
      return {mask, ambisonic: !!MCToolkitWave.header(bytes).ambisonic, filename: document.getElementById('download').dataset.filename};
    });
    assert.equal(result.mask, scenario.mask);
    assert.equal(result.ambisonic, !!scenario.ambisonic);
    assert.ok(result.filename.endsWith(scenario.ambisonic ? '.amb' : '.wav'));
  }
};
