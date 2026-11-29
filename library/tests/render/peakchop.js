const assert = require('node:assert/strict');
module.exports = {
  program: 'envnu', wav: 'gaps.wav', textModes: [2], dataPanel: true,
  list: [
    {name: 'mode 1 repeats and skips peaks with the native -n option', mode: 1, parameters: {gate: .05},
      automation: {width: {value: 20}, norm: {value: .3}, repeat: {value: 1}, miss: {value: 1}},
      argv: ['peakchop', '1', '/in.wav', '-f/out.wav', '50', '20', '10', '120', '1', '-g0.05', '-q0.25', '-s0', '-n0.3', '-r1', '-m1']},
    {name: 'mode 1 breakpoint tempo, gain and integer repeat', mode: 1, duration: 3,
      automation: {tempo: {curve: true, points: [[0, 240], [3, 180]]}, gain: {curve: true, points: [[0, 1], [3, .6]]},
        repeat: {curve: true, points: [[0, 0], [3, 1]]}},
      tables: {'/tempo.txt': '0 240\n3 180\n', '/gain.txt': '0 1\n3 0.6\n', '/repeat.txt': '0 0\n3 1\n'}},
    {name: 'mode 2 writes source-clock breakpoint text', mode: 2, parameters: {gate: .05},
      automation: {width: {curve: true, points: [[0, 20], [2, 60]]}},
      argv: ['peakchop', '2', '/in.wav', '/out.txt', '50', '/width.txt', '10', '-g0.05', '-q0.25'], end: 1.9},
    {name: 'PEAKCHOP-002 preserves the extra silent tail of the stereo envelope', mode: 2, wav: 'stereo.wav',
      parameters: {gate: .05}, end: 5},
    {name: 'zero-width peaks have a single apex row each', mode: 2, parameters: {gate: .05},
      automation: {width: {value: 0}}, end: 1.9, zeroWidth: true}
  ],
  async afterRender(page, sc) {
    if (sc.mode !== 2) return;
    const text = await page.evaluate(() => CDP.page.module('textResult').text);
    const rows = text.trim().split('\n').map(row => row.trim().split(/\s+/).map(Number));
    assert.ok(rows.length > 10);
    assert.ok(rows.every(([time, level], i) => time >= (rows[i - 1]?.[0] || 0) && (level === 0 || level === 1)));
    assert.deepEqual(rows.at(-1), [sc.end, 0]);
    if (sc.zeroWidth) assert.ok(rows.every(([, level], i) => level !== 1 || rows[i + 1][1] === 0));
  }
};
