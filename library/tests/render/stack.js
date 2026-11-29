// Render scenarios for MODIFY STACK (tests/render.js). With -s, the levels CDP prints are compared with the page's
// layer model (STACK_MODEL, a port of stack_preprocess()).
module.exports = {
  program: 'modify', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'interval 12, three layers', argv: ['stack', '/in.wav', '-f/out.wav', '12', '3', '1', '0', '1', '1']},
    {name: 'interval −7, lean 3, levels printed', parameters: {interval: -7, count: 4, lean: 3, see: true, offset: .1}, checkLevels: true},
    {name: 'list in CDP order (STACK-001)', parameters: {tsrc: 1, lean: .2, see: true, normalise: true}, preset: {stackList: '12 -5 0 7'}, tables: {'/transpos.txt': '12\n-5\n0\n7\n'},
      checkLevels: true, checkOrder: [-5, 12, 0, 7]},
    {name: 'half the output', parameters: {dur: .5, gain: 2}},
    {name: 'dur rounds to 0', parameters: {dur: .04}, problem: 'dur rounds to 0 (CDP rounds it to steps of 0.1): “You have asked to make NONE of the output!!”'},
    {name: 'list value out of range', parameters: {tsrc: 1}, preset: {stackList: '0 70'}, problem: 'Transposition 70 is outside −60 to 60 semitones.'}
  ],
  async afterRender(pg, sc) {
    if (!sc.checkLevels) return;
    const {printed, model} = await pg.evaluate(() => ({printed: [...document.getElementById('stdout').textContent.matchAll(/stackitem\[\d+\] level ([\d.]+)/g)].map(m => Number(m[1])),
      model: STACK_MODEL(CDP.page.state, CDP.page.module('stackLayers') && document.getElementById('stackList').value.trim().split(/\s+/).map(Number))}));
    if (printed.length !== model.amps.length || printed.some((v, i) => Math.abs(v - model.amps[i]) > 1e-6)) throw Error('levels ' + JSON.stringify(printed) + ' vs model ' + JSON.stringify(model.amps));
    if (sc.checkOrder && JSON.stringify(model.semis) !== JSON.stringify(sc.checkOrder)) throw Error('order ' + JSON.stringify(model.semis));
  }
};
