module.exports = {
  program: 'mchanrev', wav: 'mono-a.wav',
  list: [
    {name: 'default echo parameters and native argument order', channels: 2,
      argv: ['mchanrev', '/in.wav', '/out.wav', '0.645654', '1', '1', '23', '2', '1', '2']},
    {name: 'four channels with fractional centre and spread', channels: 4,
      parameters: {gain: .6, roll_off: .9, size: .5, count: 4, outchans: 4, centre: .5, spread: 2.5},
      argv: ['mchanrev', '/in.wav', '/out.wav', '0.6', '0.9', '0.5', '4', '4', '0.5', '2.5']},
    {name: 'stereo source rejected', wav: 'stereo.wav', problem: 'CDP: “File /in.wav is not of correct type (must be mono)”'},
    {name: 'centre above output count rejected', parameters: {centre: 3}, problem: 'CDP: “Reverberation Centre is not amongst output channels.”'},
    {name: 'spread above output count rejected', parameters: {spread: 3}, problem: 'CDP: “Reverberation Spread is greater than number of output channels.”'}
  ],
  async afterRender(page, scenario) {
    await page.evaluate(channels => {
      const result = CDP.util.parseWave(CDP.page.result.bytes, true, true);
      if (result.channels !== channels || document.querySelectorAll('.spatial-meters meter').length !== channels) throw Error('Wrong output or meter channel count.');
    }, scenario.channels);
  }
};
