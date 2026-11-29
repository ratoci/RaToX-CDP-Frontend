const assert = require('node:assert/strict');
const file = '0 0\n0.1 e0.8\n0.5 -12dB\n1 0\n';
const pasted = '0 0\n0.4 e0.8\n1 -12dB\n';
const nativeText = page => page.evaluate(() => CDP.page.command().tables['/create.txt']);

module.exports = {
  program: 'envel', generator: true, binaryModes: [1], textModes: [2], dataPanel: true,
  list: [
    {name: 'binary level file with exponential and dB syntax', mode: 1,
      argv: ['create', '1', '/out.evl', '/create.txt', '20'], tables: {'/create.txt': file}},
    {name: 'text level file with exponential and dB syntax', mode: 2,
      argv: ['create', '2', '/out.txt', '/create.txt'], tables: {'/create.txt': file}},
    {name: 'pasted native text is drawn and editable', mode: 2,
      paste: {path: '/create.txt', text: pasted, edit: true}, tables: {'/create.txt': pasted}}
  ],
  async afterRender(page, scenario) {
    if (scenario.mode === 2 && !scenario.paste) return;
    const graph = page.getByLabel('Envelope breakpoints', {exact: true});
    const editor = page.locator('#dataText-createfile');
    await graph.scrollIntoViewIfNeeded();
    const {x, y, width, height} = await graph.boundingBox();
    const point = (time, gain) => ({x: 35 + (width - 47) * time, y: height - 19 - (height - 28) * gain});
    const click = (time, gain) => graph.click({position: point(time, gain)});
    const deletePoint = () => page.getByRole('button', {name: 'Delete point', exact: true}).click();

    if (scenario.paste) {
      assert.equal(await editor.inputValue(), pasted);
      await click(.4, .8);
      await deletePoint();
      assert.equal(await nativeText(page), '0 0\n1 -12dB\n');
      return;
    }

    await click(.75, .55);
    let edited = await editor.inputValue();
    assert.equal(edited, await nativeText(page));
    const points = edited.trim().split('\n');
    assert.equal(points.length, 5);
    const [time, gain] = points[3].split(' ').map(Number);
    assert.ok(Math.abs(time - .75) < .01 && Math.abs(gain - .55) < .01, points[3]);

    const start = point(.1, .8), end = point(.3, .65);
    await page.mouse.move(x + start.x, y + start.y);
    await page.mouse.down();
    await page.mouse.move(x + end.x, y + end.y);
    await page.mouse.up();
    edited = await nativeText(page);
    assert.equal(edited, await editor.inputValue());
    const [newTime, newLevel] = edited.split('\n')[1].split(' ');
    assert.ok(Math.abs(Number(newTime) - .3) < .01 && newLevel.startsWith('e') &&
      Math.abs(Number(newLevel.slice(1)) - .65) < .01, edited);
    assert.ok(edited.includes('0.5 -12dB'));

    await page.getByRole('button', {name: 'Clear envelope', exact: true}).click();
    assert.equal(await editor.inputValue(), '');
    assert.equal(await page.locator('#render').isDisabled(), true);
    await editor.fill(pasted);
    assert.equal(await nativeText(page), pasted);
    await click(.4, .8);
    await graph.press('Delete');
    assert.equal(await editor.inputValue(), '0 0\n1 -12dB\n');
  }
};
