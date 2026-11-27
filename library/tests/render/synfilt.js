const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {execFileSync} = require('node:child_process');
module.exports = {
  generator: true, native: true,
  afterRender: async page => {
    const script = await page.evaluate(() => CDP.page.module('textResult').text());
    assert.match(script, /^#!\/bin\/sh\n/);
    fs.mkdirSync('test-results', {recursive: true});
    const dir = fs.mkdtempSync(path.resolve('test-results/synfilt-'));
    try {
      const file = path.join(dir, 'render.sh');
      fs.writeFileSync(file, script);
      execFileSync('sh', ['-n', file]);
      const output = execFileSync('sh', [file], {timeout: 30000, encoding: 'utf8'});
      const wav = fs.readFileSync(output.match(/^WAV: (.+)$/m)[1]);
      assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
      assert(wav.length > 1000 && wav.subarray(200).some(v => v), 'native render contains signal');
    } finally {
      fs.rmSync(dir, {recursive: true});
    }
  },
  list: [
    {name: 'single pitch with native breakpoint table', duration: .3,
      automation: {pitch: {curve: true, points: [[0, 60], [.15, 65]]}},
      argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '15', '1', '-6', '1'],
      tables: {'/pitch.txt': '0 60\n0.15 65\n0.3 65\n'}},
    {name: 'variable filter bank native render', mode: 2, parameters: {chans: 2}, automation: {Q: {curve: true, points: [[0, 12], [.5, 18]]}},
      argv: ['synfilt', '2', '/out.wav', '/bank.txt', '44100', '2', '/Q.txt', '1', '-6', '1']}
  ]
};
