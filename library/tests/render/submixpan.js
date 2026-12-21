const assert = require('node:assert/strict');
const H = require('./submix-rewrite-helpers'), {out, mix, config, sc, stereo} = H;
const cmd = ['pan', mix, out];
module.exports = config({dataPanel: true, list: [
  sc('fixed pan and stereo level averaging', stereo, {automation: {pan: {value: .25}}, argv: [...cmd, '0.25'], panPairs: [[.25], [.25, .25], [.25]]}),
  sc('pan curve is sampled at entry times', stereo, {duration: 1, automation: {pan: {curve: true, points: [[0, -1], [1, 1]]}}, argv: [...cmd, '/pan.txt'],
    tables: {'/pan.txt': '0 -1\n1 1\n'}, panPairs: [[-1], [0, 0], [1]]}),
  sc('native pan beyond speakers', stereo, {automation: {pan: {value: 256}}, argv: [...cmd, '256'], panPairs: [[256], [256, 256], [256]]}),
  sc('negative pan limit', stereo, {automation: {pan: {value: -256}}, argv: [...cmd, '-256'], panPairs: [[-256], [-256, -256], [-256]]}),
  sc('load pan file from Data files panel', stereo, {duration: 1, automation: {pan: {curve: true, points: [[0, 0], [1, 0]]}},
    paste: {path: '/pan.txt', text: '0 -1\n1 1\n', edit: true}, argv: [...cmd, '/pan.txt'],
    tables: {'/pan.txt': '0 -1\n1 1\n'}, panPairs: [[-1], [0, 0], [1]]}),
  sc('SUBMIX-021: native four-word mono becomes invalid seven-word mono', 'mono-a.wav 0 1 1\nstereo.wav 0.3 2 0.5\n',
    {automation: {pan: {value: -1.25}}, argv: [...cmd, '-1.25'], invalid: 'a line with two levels and two pans is for a stereo sound',
      invalidText: 'mono-a.wav 0   1 0.5000 -1.2500 0.5000 -1.2500  \nstereo.wav 0.3 2 0.2500 -1.2500 0.2500 -1.2500  \n'}),
  sc('SUBMIX-022: stereo dB values become negative linear gain', 'stereo.wav 0 2 -6dB L -3dB R\n',
    {automation: {pan: {value: .25}}, argv: [...cmd, '0.25'], invalid: 'SUBMIX refuses a negative level (-2.2500)',
      invalidText: 'stereo.wav 0 2 -2.2500 0.2500 -2.2500 0.2500 \n'})
], async afterRender(page, s) {
  if (!s.invalid) return H.afterRender(page, s);
  // These two cases deliberately assert CDP's malformed native output, not a corrected file.
  const got = await page.evaluate(() => {
    const m = CDP.page.module('maquette'), text = CDP.page.module('textResult').text;
    return {text, outputText: m.outputText, roundTrip: CDP.mixfile.write(CDP.mixfile.parse(text)),
      bad: m.outputDoc.items.filter(i => i.kind === 'bad').map(i => i.error),
      warning: document.querySelector('.mq-output [role=status]').textContent};
  });
  assert.equal(got.text, s.invalidText);
  assert.equal(got.outputText, got.text);
  assert.equal(got.roundTrip, got.text);
  assert.deepEqual(got.bad, [s.invalid]);
  assert.match(got.warning, /CDP wrote 1 line\(s\) the standard mixfile parser cannot read/);
}});
