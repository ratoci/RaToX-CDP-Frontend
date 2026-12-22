const assert = require('node:assert/strict');
let fine;
module.exports = {
  program: 'rmresp', generator: true, dataPanel: true,
  list: [
    {name: 'room reflections at 0.1 ms requested resolution', parameters: {peak: .8, liveness: .9}, resolution: .1,
      argv: ['-a0.8', '-r0.1', '/out.txt', '0.9', '2', '8', '6', '3', '2', '2', '1', '5', '4', '1.5']},
    {name: 'ROOMRESP-001 produces the same reflections at 2 ms', parameters: {peak: .8, liveness: .9, resolution: 2}, resolution: 2},
    {name: 'room position outside its dimensions', parameters: {listenerL: 9}, problem: /inside the room/},
    {name: 'ROOMRESP-003 blocks integer overflow', parameters: {nrefs: 645}, problem: /This reflection count/}
  ],
  async afterRender(page, sc) {
    const text = await page.evaluate(() => CDP.page.module('textResult').text);
    const pairs = text.trim().split('\n').map(row => row.trim().split(/\s+/).map(Number));
    assert.ok(pairs.length > 10);
    assert.equal(pairs[0][1], .8);
    assert.ok(pairs.every(([time, gain], i) => time > (pairs[i - 1]?.[0] || 0) && gain > 0 && gain <= 1));
    if (sc.resolution === .1) {
      fine = text;
      const reflections = page.locator('#f-nrefs');
      const readout = page.locator('#readout');
      const memoryWarning = /gigabytes of browser memory/;
      await reflections.fill('50');
      assert.doesNotMatch(await readout.textContent(), memoryWarning);
      await reflections.fill('51');
      assert.match(await readout.textContent(), memoryWarning);
      assert.ok(await page.locator('#render').isEnabled());
      await reflections.fill('50');
      assert.doesNotMatch(await readout.textContent(), memoryWarning);
    } else if (fine !== undefined) {
      // When both scenarios are run, the endpoints of the -r range give the same file.
      assert.equal(text, fine);
    }
  }
};
