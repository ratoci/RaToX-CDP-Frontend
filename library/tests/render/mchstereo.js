const second = {selector: '#lsAdd', file: 'stereo.wav', path: '/in2.wav'};
const file = '/ochandata.txt';
module.exports = {
  program: 'mchstereo', wav: 'stereo.wav', dataPanel: true,
  list: [
    {name: 'one stereo sound, half-channel shift wraps to channel 1', parameters: {ochans: 4, shift: true},
      preset: {ochandata: [4]}, channels: 4, shifted: true,
      argv: ['mchstereo', '/in.wav', '/out.wav', file, '4', '0.5', '-s'], tables: {[file]: '4\n'}},
    {name: 'two stereo sounds with pasted channel assignments', parameters: {ochans: 4}, channels: 4,
      auxWavs: [second], checkSourceOrder: true, paste: {path: file, text: '; First and second sound\n1 3\n', edit: true},
      argv: ['mchstereo', '/in.wav', '/in2.wav', '/out.wav', file, '4', '0.5'], tables: {[file]: '1\n3\n'}},
    {name: 'mono first source rejected', wav: 'mono-a.wav', problem: 'Sound 1 (/in.wav) must be stereo.'},
    {name: 'mono second source rejected', auxWavs: [{...second, file: 'mono-a.wav'}], problem: 'Sound 2 (/in2.wav) must be stereo.'},
    {name: 'zero input gain rejected', parameters: {pregain: 0}, problem: 'CDP: “Pregain value of zero will produce a silent output file.”'},
    {name: 'assignment above output count rejected', parameters: {ochans: 4}, preset: {ochandata: [5]}, problem: 'Output channel 5 is outside 1–4 (ochandata).'},
    {name: 'blank assignment rejected', preset: {ochandata: [null]}, problem: 'Enter a whole output channel for each sound (ochandata).'}
  ],
  async afterRender(page, scenario) {
    await page.evaluate(({channels, shifted}) => {
      const result = CDP.util.parseWave(CDP.page.result.bytes, true, true);
      if (result.channels !== channels || document.querySelectorAll('.spatial-meters meter').length !== channels) throw Error('Wrong output or meter channel count.');
      if (!shifted) return;
      const [left, right] = CDP.util.parseWave(CDP.page.module('labelledSources').list()[0].bytes, false, true).pcm;
      const [first, second, third, fourth] = result.pcm;
      if (second.some(Boolean) || third.some(Boolean) || first.some((value, frame) => Math.abs(value - right[frame] * .5) > 1 / 16384) ||
          fourth.some((value, frame) => Math.abs(value - left[frame] * .5) > 1 / 16384)) throw Error('Stereo signals did not wrap from channel 4 to channel 1.');
    }, scenario);
    if (!scenario.checkSourceOrder) return;
    const assignments = () => page.evaluate(() => CDP.page.command().tables['/ochandata.txt']);
    await page.getByRole('button', {name: 'Make it source 1'}).click();
    if (await assignments() !== '3\n1\n') throw Error('Assignments did not move with their sounds.');
    await page.setInputFiles('#file', require('node:path').join(__dirname, '../wav/stereo.wav'));
    await page.waitForFunction(() => CDP.page.problem() === '' && CDP.page.command().tables['/ochandata.txt'] === '1\n1\n');
  }
};
