// Input 2 for the file scenarios: input 1 shifted by `shift` semitones (REPITCH PCHSHIFT), or, as a transposition file,
// REPITCH SMOOTH mode 2 of input 1.
const assert = require('node:assert/strict');
async function prepareInputs({page, scenario, cdp, inputPath, inputBytes}) {
  if (!scenario.input2) return {};
  const argv = scenario.input2 === 'pitch' ? ['pchshift', inputPath, '/in2.frq', '3'] : ['smooth', '2', inputPath, '/in2.frq', '200'];
  const made = await cdp.run('repitch', argv, {inputs: {[inputPath]: inputBytes}, outputs: ['/in2.frq']});
  const bytes = made.outputs['/in2.frq'];
  assert.ok(bytes?.length, 'REPITCH did not write input 2: ' + made.stdout);
  await page.locator('#combineInput2').setInputFiles({name: 'in2.frq', mimeType: 'application/octet-stream', buffer: Buffer.from(bytes)});
  await page.getByText('in2.frq', {exact: true}).waitFor();
  return {'/in2.frq': bytes};
}
module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryModes: [1, 2, 3], prepareInputs,
  list: [
    {name: 'Pitch + pitch file → transposition', mode: 1, input2: 'pitch', argv: ['combine', '1', '/in.frq', '/in2.frq', '/out.trn']},
    {name: 'Pitch + transposition file → pitch', mode: 2, input2: 'transpos', argv: ['combine', '2', '/in.frq', '/in2.frq', '/out.frq']},
    {name: 'Pitch + drawn pitch line → transposition', mode: 1, parameters: {draw2: true}, automation: {pitch2: {curve: true, points: [[0, 57], [1, 64]]}},
      argv: ['combine', '1', '/in.frq', '/in2.brk', '/out.trn']},
    {name: 'Pitch + drawn fixed transposition → pitch', mode: 2, parameters: {draw2: true}, automation: {trans2: {value: 12}}},
    {name: 'Transposition mode needs a transposition file as input 1', mode: 3, parameters: {draw2: true}, problem: 'Mode 3 needs a transposition file as input 1.'},
    {name: 'Input 2 missing', mode: 1, problem: 'Load input 2, or switch on “Draw input 2”.'}
  ]
};
module.exports.prepareInputs = prepareInputs;
