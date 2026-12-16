module.exports = {
  program: 'mchiter', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'mode 1 with a varying delay and a fixed seed', mode: 1, duration: 3, channels: 4,
      parameters: {outchans: 4, gain: .5, seed: 99},
      automation: {delay: {curve: true, points: [[0, .6], [1, .4], [3, .7]]}, rand: {value: .2}, fade: {value: .2}},
      argv: ['iter', '1', '/in.wav', '-f/out.wav', '4', '3', '-d/delay.txt', '-r0.2', '-p0', '-a0', '-f0.2', '-g0.5', '-s99'],
      tables: {'/delay.txt': '0 0.6\n1 0.4\n3 0.7\n'}},
    {name: 'mode 2 repetitions with a fixed seed', mode: 2, channels: 5,
      parameters: {outchans: 5, repetitions: 3, gain: 0, seed: 99}, automation: {delay: {value: .7}},
      argv: ['iter', '2', '/in.wav', '-f/out.wav', '5', '3', '-d0.7', '-r0', '-p0', '-a0', '-f0', '-g0', '-s99']},
    {name: 'mode 1 reports the varying fade fault', mode: 1, duration: 3,
      parameters: {outchans: 4, gain: .5, seed: 99},
      automation: {delay: {value: .6}, rand: {value: .2}, fade: {curve: true, points: [[0, .2], [1, .8]]}},
      renderError: 'No significant signal level found'},
    {name: 'target is shorter than source', mode: 1, duration: 1, problem: 'Target duration must be at least the source duration.'},
    {name: 'delay rounds to zero sample frames', mode: 2, automation: {delay: {value: .000002}}, problem: 'Delay must advance by at least one sample frame.'},
    {name: 'stereo source rejected', wav: 'stereo.wav', problem: 'CDP: “File /in.wav is not of correct type (must be mono)”'}
  ],
  async afterRender(page, scenario) {
    await page.evaluate(channels => {
      if (CDP.page.result.channels !== channels || document.querySelectorAll('.spatial-meters meter').length !== channels) throw Error('Wrong native channel or meter count.');
    }, scenario.channels);
  }
};
