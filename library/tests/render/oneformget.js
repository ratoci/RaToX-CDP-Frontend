const {sourceFormants} = require('./formants-fixtures');
module.exports = {
  program: 'oneform', generator: true, binaryResult: true, outputFile: '/out.for', prepareInputs: sourceFormants,
  list: [
    {name: 'Extract a single frame', parameters: {time: 0.1}, argv: ['get','/in.for','/out.for','0.1']},
    {name: 'Read an envelope derived from PVOC-EX', pvx: true, parameters: {time: 0.02}}
  ],
  async afterRender(page) {
    const n = await page.evaluate(() => FORMANTS.source.parse(CDP.page.module('textResult').bytes).frames);
    if (n !== 1) throw Error('ONEFORM GET did not write exactly one frame');
  }
};
