module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryResult: true,
  list: [
    {name: 'Transpose down a fifth', parameters: {transposition: -7},
      argv: ['pchshift', '/in.frq', '/out.frq', '-7']},
    {name: 'Transpose up a fractional interval', parameters: {transposition: 5.25},
      argv: ['pchshift', '/in.frq', '/out.frq', '5.25']}
  ],
  async afterRender(page, scenario) {
    if (scenario.parameters.transposition > 0) return;
    const plot = page.locator('#sourceModules canvas');
    await plot.scrollIntoViewIfNeeded();
    const box = await plot.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 30);
    await page.mouse.up();
    const value = Number(await page.locator('#f-transposition').inputValue());
    const arg = await page.evaluate(() => CDP.page.command().argv.at(-1));
    if (!(value > -7) || value !== Number(arg)) throw Error('drag did not update the transposition command');
    await page.locator('#f-transposition').fill('1e12');
    if (!(await page.locator('#render').isDisabled())) throw Error('an out-of-range shift still renders');
    await page.locator('#f-transposition').fill('12');
    if (await page.locator('#render').isDisabled()) throw Error('a valid shift did not restore Render');
  }
};
