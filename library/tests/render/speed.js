// Render scenarios for MODIFY SPEED (tests/render.js).
module.exports = {
  program: 'modify', wav: 'mono-a.wav', dataPanel: true, textModes: [3, 4],
  list: [
    {name: 'mode 1 speed curve', mode: 1, checkConvert: true, automation: {speed: {curve: true, points: [[0, 1], [1, 2], [2, .5]]}}, tables: {'/speed.txt': '0 1\n1 2\n2 0.5\n'}},
    {name: 'mode 2 semitones, output times', mode: 2, parameters: {outtimes: true}, automation: {semit: {curve: true, points: [[0, 0], [2, -12]]}}},
    {name: 'mode 2 fixed', mode: 2, automation: {semit: {value: 7}}, argv: ['speed', '2', '/in.wav', '-f/out.wav', '7']},
    {name: 'mode 3 times from a speed curve', mode: 3, textStdout: true, automation: {speed: {curve: true, points: [[0, 1], [1, 2], [2, .5]]}}, argv: ['speed', '3', '/in.wav', '/out.txt', '/speed.txt']},
    {name: 'mode 4 times from semitones', mode: 4, textStdout: true, automation: {semit: {curve: true, points: [[0, 0], [2, 12]]}}},
    {name: 'mode 5 accelerate', mode: 5, parameters: {accel: 3, goaltime: 1, starttime: .2}},
    {name: 'mode 5 start after goal', mode: 5, parameters: {goaltime: .5, starttime: 1}, problem: 'The change must begin (-s starttime) before goaltime.'},
    {name: 'mode 6 vibrato', mode: 6, automation: {vibdepth: {curve: true, points: [[0, 0], [2, 1]]}}}
  ],
  // Switching from mode 1 to mode 2 converts the speed curve into semitones (transposeCurve module).
  async afterRender(pg, sc) {
    if (!sc.checkConvert) return;
    await pg.selectOption('#mode', '2');
    const pts = await pg.evaluate(() => CDP.page.preset().automation.parameters.semit.points);
    const want = [[0, 0], [1, 12], [2, -12]];
    if (JSON.stringify(pts) !== JSON.stringify(want)) throw Error('converted curve ' + JSON.stringify(pts));
  }
};
