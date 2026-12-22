const mirror = '-96 96\n0 0\n96 -96\n';
module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryModes: [1, 2],
  list: [
    {name: 'Plain mirror around the source mean', mode: 1, argv: ['invert', '1', '/in.frq', '/out.frq', '0']},
    {name: 'Use an interval map, fixed mean and pitch limits', mode: 2, preset: {map: mirror},
      parameters: {use_mean: true, bot: 40, top: 90}, automation: {meanpch: {value: 56}},
      argv: ['invert', '2', '/in.frq', '/out.trn', '/map.txt', '-m56', '-b40', '-t90'], tables: {'/map.txt': mirror}},
    {name: 'Mean-pitch curve without an interval map', mode: 1,
      parameters: {use_mean: true}, automation: {meanpch: {curve: true, points: [[0, 56], [0.5, 57]]}},
      argv: ['invert', '1', '/in.frq', '/out.frq', '0', '-m/meanpch.txt']},
    {name: 'Engine checks the wrong column when both map and mean curve are given', mode: 1, preset: {map: mirror},
      parameters: {use_mean: true, bot: 40, top: 90}, automation: {meanpch: {curve: true, points: [[0, 56], [0.5, 57]]}},
      renderError: 'try a fixed mean pitch'},
    {name: 'Reject an out-of-range map value', mode: 1, preset: {map: '-10 100\n'}, problem: /Enter input and output intervals/}
  ],
  async afterRender(page, scenario) {
    if (scenario.name === 'Mean-pitch curve without an interval map') {
      const probe = await page.evaluate(() => {
        const output = REPITCH.parsePitchData(CDP.page.module('textResult').bytes);
        return {low: output.values.some(v => v > 0) && output.values.every(v => v <= 0 || Math.abs(v - 10) < 0.001),
          warning: document.getElementById('readout').textContent};
      });
      if (!probe.low || !probe.warning.includes('CDP does not follow')) throw Error('mean-pitch curve fault or warning did not reproduce');
      return;
    }
    if (scenario.name !== 'Plain mirror around the source mean') return;
    await page.getByRole('button', {name: 'Mirror', exact: true}).click();
    const mirrorText = await page.locator('#dataText-map').inputValue();
    if (mirrorText !== mirror) throw Error('Mirror did not write the native interval pairs');
    const plot = page.locator('#invertMapPlot');
    const box = await plot.boundingBox();
    await plot.click({position: {x: box.width / 2 + 20, y: box.height / 2 + 20}});
    const map = await page.evaluate(() => CDP.page.command().tables['/map.txt']);
    if (map.trim().split('\n').length !== 4) throw Error('click did not add a native interval pair');
    await page.getByRole('button', {name: 'No map', exact: true}).click();
    if (await page.evaluate(() => CDP.page.command().argv.at(-1)) !== '0') throw Error('No map did not restore the literal argument');
    const trace = page.locator('#sourceModules canvas');
    await trace.scrollIntoViewIfNeeded();
    const plotBox = await trace.boundingBox(), x = plotBox.x + plotBox.width * 0.7;
    await page.mouse.move(x, plotBox.y + 8);
    await page.mouse.down();
    await page.mouse.move(x, plotBox.y + 45);
    await page.mouse.up();
    const top = Number(await page.locator('#f-top').inputValue());
    const cmd = await page.evaluate(() => CDP.page.command().argv);
    if (!(top < 127) || !cmd.includes('-t' + top)) throw Error('pitch bound did not write the native flag');
  }
};
