module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryModes: [1, 2], random: true,
  list: [
    {name: 'Use native defaults', mode: 1, argv: ['approx', '1', '/in.frq', '/out.frq']},
    {name: 'Transposition with fixed time settings and a pitch curve', mode: 2,
      parameters: {use_prange: true, use_trange: true, use_srange: true},
      automation: {prange: {curve: true, points: [[0, 0.2], [1, 2]]}, trange: {value: 45}, srange: {value: 90}},
      argv: ['approx', '2', '/in.frq', '/out.trn', '-p/prange.txt', '-t45', '-s90']},
    {name: 'Contour scan interval curve reports the engine fault', mode: 1,
      parameters: {use_srange: true}, automation: {srange: {curve: true, points: [[0, 100], [0.5, 120]]}},
      argv: ['approx', '1', '/in.frq', '/out.frq', '-s/srange.txt'], renderError: 'REPITCH-004'}
  ],
  async afterRender(page, scenario) {
    if (scenario.mode !== 1) return;
    if (await page.locator('#render').textContent() !== 'Render again') throw Error('missing repeat render action');
    await page.click('#render');
    await page.waitForFunction(() => document.getElementById('status').textContent.startsWith('Rendered') &&
      CDP.page.module('pitchView').previous?.kind === 'pitch');
    const warning = await page.evaluate(() => {
      const preset = CDP.page.preset();
      preset.parameters.use_trange = true;
      Object.assign(preset.automation.parameters.trange, {curve: true, points: [[0, 100], [0.5, 120]]});
      CDP.page.restore(preset);
      return CDP.page.command().argv.includes('-t/trange.txt') && document.getElementById('readout').textContent;
    });
    if (!warning || !warning.includes('REPITCH-004')) throw Error('missing warning for the timing curve');
  }
};
