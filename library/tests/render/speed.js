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
    {name: 'mode 6 vibrato', mode: 6, automation: {vibdepth: {curve: true, points: [[0, 0], [2, 1]]}}},
    // Monophonic roll with transitions: held notes, then Step / Linear / Curved changes, rows at least two frames apart.
    {name: 'mode 2 roll, step changes (notes next to each other)', mode: 2, timeline: {rolls: {semit: true}}, checkRollConvert: true,
      automation: {semit: {curve: true, points: [[0, 0], [.754583, 5], [1.2, -3], [1.6, -3]]}}},
    {name: 'mode 2 roll, linear and curved transitions', mode: 2, timeline: {rolls: {semit: true}},
      automation: {semit: {curve: true, points: [[0, 0], [.5, 7], [1, 3], [1.5, 3.5]], slides: [['linear', .1], ['curved', .2], ['linear', .05], null]}}},
    {name: 'mode 1 roll on the speed ratio', mode: 1, timeline: {pitchRoll: true},
      automation: {speed: {curve: true, points: [[0, 1], [.6, 1.5], [1.3, .75]], slides: [null, ['curved', .15], null]}}},
    {name: 'mode 2 Curved transposition with handles', mode: 2,
      automation: {semit: {curve: true, glissando: true, points: [[0, 0], [1.5, 12]], handles: [[[.2, 6], [.8, -3]], null]}}},
    {name: 'mode 4 roll, times from semitones', mode: 4, textStdout: true, timeline: {rolls: {semit: true}},
      automation: {semit: {curve: true, points: [[0, 0], [.5, 12], [1, 12.5]]}}}
  ],
  // Switching from mode 1 to mode 2 converts the speed curve into semitones (transposeCurve module).
  async afterRender(pg, sc) {
    if (sc.checkRollConvert) {
      // Roll → Linear: each note becomes a flat hold and its change, so the curve can be bent afterwards.
      await pg.selectOption('#semitmode', 'curve');
      const pts = await pg.evaluate(() => CDP.page.preset().automation.parameters.semit.points);
      const flat = pts.length === 5 && pts[1][1] === 0 && pts[2][1] === 5 && pts[3][1] === 5 && pts[4][1] === -3 && pts[2][0] === .754583 && pts[1][0] < pts[2][0];
      if (!flat) throw Error('roll → Linear gave ' + JSON.stringify(pts));
      await pg.selectOption('#semitmode', 'roll');
      const back = await pg.evaluate(() => CDP.page.preset().automation.parameters.semit.points.map(p => p[1]));
      if (JSON.stringify(back) !== JSON.stringify([0, 5, -3])) throw Error('Linear → roll gave ' + JSON.stringify(back));
      return;
    }
    if (!sc.checkConvert) return;
    await pg.selectOption('#mode', '2');
    const pts = await pg.evaluate(() => CDP.page.preset().automation.parameters.semit.points);
    const want = [[0, 0], [1, 12], [2, -12]];
    if (JSON.stringify(pts) !== JSON.stringify(want)) throw Error('converted curve ' + JSON.stringify(pts));
  }
};
