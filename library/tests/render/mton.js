module.exports = {
  program: 'mton', wav: 'mono-a.wav',
  list: [
    {name: 'copy mono to eight channels', channels: 8, argv: ['mton', '/in.wav', '/out.wav', '8']},
    {name: 'copy mono to sixteen channels', parameters: {outchans: 16}, channels: 16},
    {name: 'stereo source rejected', wav: 'stereo.wav', problem: 'CDP: “File /in.wav is not of correct type (must be mono)”'}
  ],
  async afterRender(page, scenario) {
    await page.evaluate(channels => {
      const result = CDP.util.parseWave(CDP.page.result.bytes, true, true);
      if (result.channels !== channels || document.querySelectorAll('.spatial-meters meter').length !== channels) throw Error('Wrong output or meter channel count.');
      const first = result.pcm[0];
      if (!first.some(Boolean) || result.pcm.some(pcm => pcm.some((value, frame) => value !== first[frame]))) {
        throw Error('All output channels must carry the same audible signal.');
      }
    }, scenario.channels);
  }
};
