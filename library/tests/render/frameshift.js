const reorient = '/reorient.txt', chaninfo = '/chaninfo.txt';
const sameSource = ['shift', '3', '/in.wav', '/out.wav'];
module.exports = {
  program: 'frame', wav: 'stereo.wav', dataPanel: true,
  async makeSource(cdp, wav, scenario) {
    if (scenario.mono) return wav;
    if (scenario.odd) {
      const made = await cdp.run('mton', ['mton', '/mono.wav', '/three.wav', '3'], {inputs: {'/mono.wav': wav}, outputs: ['/three.wav']});
      return made.outputs['/three.wav'];
    }
    const made = await cdp.run('mchstereo', ['mchstereo', '/stereo.wav', '/quad.wav', '/routes.txt', '4', '1', '-s'], {
      inputs: {'/stereo.wav': wav, '/routes.txt': new TextEncoder().encode('1\n')}, outputs: ['/quad.wav']
    });
    if (!made.outputs['/quad.wav']) throw Error('MCHSTEREO could not make the four-channel fixture: ' + made.stdout);
    return made.outputs['/quad.wav'];
  },
  list: [
    {name: 'mode 1 rotates with a breakpoint speed', mode: 1, automation: {rotation: {curve: true, points: [[0, .5], [2, 1]]}}, argv: ['shift','1','/in.wav','/out.wav','0','/rotation.txt','-s0']},
    {name: 'mode 2 independently rotates odd and even channels', mode: 2, parameters: {smear: .1}},
    {name: 'mode 1 snake permutation file', mode: 1, preset: {snake: '0 1 2 3 4\n1 2 1 4 3\n'}},
    {name: 'mode 2 odd channel count', mode: 2, odd: true, wav: 'mono-a.wav', problem: /even number of channels/},
    {name: 'incomplete snake', mode: 1, preset: {snake: '0 1 2 3'}, problem: /Snake data must contain/},
    {name: 'snake starts at zero', mode: 1, preset: {snake: '1 1 2 3 4'}, problem: /start at zero/},
    {name: 'snake duplicate channel', mode: 1, preset: {snake: '0 1 2 3 3'}, problem: /Duplicated Channel/},
    {name: 'snake invalid channel', mode: 1, preset: {snake: '0 1 2 3 5'}, problem: /Invalid channel number/},
    {name: 'snake nonnumeric channel', mode: 1, preset: {snake: '0 1 2 3 x'}, problem: /Problem reading Value/},
    {name: 'mode 3 native permutation file', mode: 3, active: [1, 4], paste: {path: reorient, text: '4 1 2 3\n', edit: true},
      argv: [...sameSource, reorient], tables: {[reorient]: '4 1 2 3\n'}},
    {name: 'mode 4 mirror through the last-first boundary', mode: 4, active: [3, 4], parameters: {mirrorplane: 4.5},
      argv: ['shift', '4', '/in.wav', '/out.wav', '4.5']},
    {name: 'mode 5 bilateral to ring', mode: 5, parameters: {reverse: true}, argv: ['shift', '5', '/in.wav', '/out.wav', '-b']},
    {name: 'mode 6 swap channels 1 and 4', mode: 6, active: [2, 4], parameters: {swapA: 1, swapB: 4},
      argv: ['shift', '6', '/in.wav', '/out.wav', '1', '4']},
    {name: 'mode 7 gain curve on one numeric channel', mode: 7, preset: {chaninfo: '2'},
      automation: {gain: {curve: true, points: [[0, .2], [2, .8]]}},
      argv: ['shift', '7', '/in.wav', '/out.wav', '2', '/gain.txt']},
    {name: 'mode 7 channel list file mutes channels 1 and 2', mode: 7, active: [],
      preset: {chaninfo: '1 2\n'}, argv: ['shift', '7', '/in.wav', '/out.wav', chaninfo, '0']},
    {name: 'mode 8 BEAST to ring', mode: 8, parameters: {reverseBeast: true}, argv: ['shift', '8', '/in.wav', '/out.wav', '-b']},
    {name: 'mono rejected', mode: 3, wav: 'mono-a.wav', mono: true, problem: 'CDP: “File /in.wav is not of correct type (must be multichannel)”'},
    {name: 'mode 3 empty permutation', mode: 3, problem: 'CDP: “No data in file /reorient.txt”'},
    {name: 'mode 3 incomplete permutation', mode: 3, preset: {reorient: '1 2'}, problem: 'CDP: “Reorient data in file /reorient.txt is in incorrect format.”'},
    {name: 'mode 3 nonnumeric channel', mode: 3, preset: {reorient: '1 2 3 a'}, problem: 'CDP: “Problem reading Value: file /reorient.txt”'},
    {name: 'mode 3 channel outside source', mode: 3, preset: {reorient: '1 2 3 5'}, problem: 'CDP: “Invalid channel number (5) in file /reorient.txt”'},
    {name: 'mode 3 duplicate channel', mode: 3, paste: {path: reorient, text: '1 2 3 3\n'}, problem: 'CDP: “Duplicated Channel (3) in reorientation data”'},
    {name: 'mode 4 mirrorplane outside source', mode: 4, parameters: {mirrorplane: 5}, problem: 'CDP: “Mirrorplane (5.0) not compatible with channel count (4)”'},
    {name: 'mode 4 mirrorplane at a quarter channel', mode: 4, parameters: {mirrorplane: 1.25},
      problem: 'CDP: “Mirrorplane value must an be integers or a half-integer (e.g. 1.5, 3.5)”'},
    {name: 'mode 6 same channel twice', mode: 6, parameters: {swapB: 1}, problem: 'CDP: “Can\'t swap channel 1 with itself”'},
    {name: 'mode 6 swap nonexistent channel', mode: 6, parameters: {swapB: 5}, problem: 'CDP: “Channel 5 does not exist in input file.”'},
    {name: 'mode 7 nonexistent scalar channel', mode: 7, preset: {chaninfo: '5'}, problem: 'CDP: “No such channel (5) in the input file.”'},
    {name: 'mode 7 duplicate channel in file', mode: 7, preset: {chaninfo: '2 2\n'}, problem: 'CDP: “repeated channel (2) in channel edit data”'}
  ],
  async afterRender(page, scenario) {
    await page.evaluate(expected => {
      const result = CDP.page.result;
      if (result.channels !== 4 || document.querySelectorAll('.spatial-meters meter').length !== 4) throw Error('Wrong native channel or meter count.');
      if ([1, 2].some(m => document.querySelector('#mode option[value="' + m + '"]').disabled)) throw Error('Modes 1–2 must be available.');
      if (!expected) return;
      const active = result.pcm.flatMap((samples, i) => samples.some(Boolean) ? [i + 1] : []);
      if (String(active) !== String(expected)) throw Error('Active channels ' + active + ' should be ' + expected + '.');
    }, scenario.active);
  }
};
