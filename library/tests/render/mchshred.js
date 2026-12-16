module.exports = {
  program: 'mchshred', wav: 'mono-a.wav',
  async makeSource(cdp, wav, scenario) {
    if (!scenario.quad) return wav;
    const made = await cdp.run('mton', ['mton', '/mono.wav', '/quad.wav', '4'], {inputs: {'/mono.wav': wav}, outputs: ['/quad.wav']});
    if (!made.outputs['/quad.wav']) throw Error('MTON could not make the four-channel fixture: ' + made.stdout);
    return made.outputs['/quad.wav'];
  },
  list: [
    {name: 'mode 1 mono to five channels', mode: 1, channels: 5, random: true, parameters: {repeats: 2, chunklen: .4, scatter: 1.5, outchans: 5},
      argv: ['shred', '1', '/in.wav', '/out.wav', '2', '0.4', '1.5', '5']},
    {name: 'mode 2 preserves four input channels', mode: 2, channels: 4, quad: true, random: true,
      parameters: {repeats: 1, chunklen: .4, scatter: 0},
      argv: ['shred', '2', '/in.wav', '/out.wav', '1', '0.4', '0']},
    {name: 'scatter exceeds rounded chunk count', mode: 1, parameters: {chunklen: .8, scatter: 4},
      problem: 'CDP: “Scatter value cannot be greater than infileduration/chunklength.”'},
    {name: 'mode 1 rejects stereo', mode: 1, wav: 'stereo.wav', problem: 'CDP: “File /in.wav does not have correct number of channels for this mode”'},
    {name: 'mode 2 rejects mono', mode: 2, problem: 'CDP: “File /in.wav does not have correct number of channels for this mode”'}
  ],
  async afterRender(page, scenario) {
    await page.evaluate(channels => {
      if (CDP.page.result.channels !== channels || document.querySelectorAll('.spatial-meters meter').length !== channels) throw Error('Wrong native channel or meter count.');
    }, scenario.channels);
  }
};
