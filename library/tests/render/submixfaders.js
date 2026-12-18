const fs = require('node:fs');
const path = require('node:path');
const second = {selector: '#lsAdd', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'submix', wav: 'mono-a.wav', dataPanel: true,
  async prepareInputs({page, scenario}) {
    if (!scenario.third) return {};
    const bytes = fs.readFileSync(path.join(__dirname, '../wav/mono-a.wav'));
    await page.setInputFiles('#lsAdd', {name: 'mono-a.wav', mimeType: 'audio/wav', buffer: bytes});
    await page.waitForFunction(() => CDP.page.module('labelledSources').list().length === 3);
    return {'/in3.wav': bytes};
  },
  list: [
    {name: 'Two-source mix with a gain curve', auxWav: second,
      automation: {envelope: {curve: true, points: [[0, 1], [1, .5]]}}},
    {name: 'Three-source balance file', auxWav: second, third: true,
      paste: {path: '/balance.txt', text: '0 1 0 1\n1 0 1 1\n'}},
    {name: 'Reject an empty balance', auxWav: second, paste: {path: '/balance.txt', text: '; empty\n'}, problem: /No data/},
    {name: 'Reject missing levels', auxWav: second, paste: {path: '/balance.txt', text: '0 1\n'}, problem: /one level per loaded sound/},
    {name: 'Reject missing time zero', auxWav: second, paste: {path: '/balance.txt', text: '1 1 1\n'}, problem: /begin at time zero/},
    {name: 'Reject decreasing times', auxWav: second, paste: {path: '/balance.txt', text: '0 1 1\n1 1 0\n.5 0 1\n'}, problem: /increase by at least/},
    {name: 'Reject a negative level', auxWav: second, paste: {path: '/balance.txt', text: '0 -1 1\n'}, problem: /Negative gain values/},
    {name: 'Reject all-zero levels', auxWav: second, paste: {path: '/balance.txt', text: '0 0 0\n'}, problem: /All levels are zero/}
  ]
};
