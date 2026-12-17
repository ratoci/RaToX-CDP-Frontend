module.exports = {
  program: 'strans', wav: 'mono-a.wav', dataPanel: true,
  async makeSource(cdp, wav) {
    const made = await cdp.run('mton', ['mton', '/mono.wav', '/quad.wav', '4'], {inputs: {'/mono.wav': wav}, outputs: ['/quad.wav']});
    if (!made.outputs['/quad.wav']) throw Error('MTON could not make the four-channel fixture: ' + made.stdout);
    return made.outputs['/quad.wav'];
  },
  list: [
    {name: 'mode 1 speed curve', mode: 1, automation: {speed: {curve: true, points: [[0, 1], [.8, 1.5], [1.6, .75]]}},
      argv: ['multi', '1', '/in.wav', '-f/out.wav', '/speed.txt'], tables: {'/speed.txt': '0 1\n0.8 1.5\n1.6 0.75\n2 0.75\n'}},
    {name: 'mode 2 semitone curve on output clock', mode: 2, parameters: {outtimes: true},
      automation: {semit: {curve: true, points: [[0, 0], [.75, 4], [1.5, 2]]}},
      argv: ['multi', '2', '/in.wav', '-f/out.wav', '/semit.txt', '-o']},
    {name: 'mode 3 accelerate', mode: 3, parameters: {accel: 1.5, goaltime: .7, starttime: .2},
      argv: ['multi', '3', '/in.wav', '-f/out.wav', '1.5', '0.7', '-s0.2']},
    {name: 'mode 4 rate and depth curves', mode: 4,
      automation: {vibfrq: {curve: true, points: [[0, 5], [1, 8]]}, vibdepth: {curve: true, points: [[0, .4], [1.4, 1.2]]}},
      argv: ['multi', '4', '/in.wav', '-f/out.wav', '/vibfrq.txt', '/vibdepth.txt']},
    {name: 'mode 3 acceleration interval too short', mode: 3, parameters: {goaltime: .5, starttime: .495},
      problem: 'CDP: “time for acceleration (0.005000) must be greater than  0.010secs”'},
    {name: 'mode 1 pasted times on the same frame', mode: 1, automation: {speed: {curve: true, points: [[0, 1], [1, 2]]}},
      paste: {path: '/speed.txt', text: '0 1\n0.000001 2\n0.25 1.5\n'}, renderError: 'Inconsistent input times'}
  ],
  async afterRender(page) {
    await page.evaluate(() => {
      const result = CDP.util.parseWave(CDP.page.result.bytes, true, true);
      if (result.channels !== 4 || document.querySelectorAll('.spatial-meters meter').length !== 4) throw Error('Expected four native channels and four meters.');
    });
  }
};
