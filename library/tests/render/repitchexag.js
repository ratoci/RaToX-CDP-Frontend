const modes = [
  ['Range to pitch', '/out.frq', '1.2'],
  ['Range to transposition', '/out.trn', '1.2'],
  ['Contour to pitch', '/out.frq', '0.5'],
  ['Contour to transposition', '/out.trn', '0.5'],
  ['Both to pitch', '/out.frq', '1.2', '0.5'],
  ['Both to transposition', '/out.trn', '1.2', '0.5']
];
module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryModes: [1, 2, 3, 4, 5, 6],
  list: modes.map(([name, output, ...args], index) => ({
    name, mode: index + 1, automation: {meanpch: {value: 57}, range: {value: 1.2}},
    argv: ['exag', String(index + 1), '/in.frq', output, '57', ...args]
  })).concat({
    name: 'Moving mean pitch and interval multiplier', mode: 1,
    automation: {meanpch: {curve: true, points: [[0, 54], [1, 57]]}, range: {curve: true, points: [[0, 1], [1, 1.2]]}},
    argv: ['exag', '1', '/in.frq', '/out.frq', '/meanpch.txt', '/range.txt']
  }),
  async afterRender(page) {
    if (await page.locator('#mode optgroup').count() !== 3) throw Error('mode choices are not grouped');
  }
};
