const assert = require('node:assert/strict'), pageFiles = require('../page-files');

function normalise(bytes) {
  // CDP stamps each analysis file with the time when it was written.
  const buffer = Buffer.from(bytes);
  const marker = buffer.indexOf('DATE\n');
  if (marker >= 0) buffer.fill(0, marker + 5, marker + 13);
  return buffer;
}

module.exports = function analysisSet(program, list) {
  let engine, source, sourcePath;
  return {
    program, wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true, list,
    async prepareInputs({cdp, inputBytes, inputPath}) {
      engine = cdp;
      source = inputBytes;
      sourcePath = inputPath;
      return {};
    },
    async afterRender(page, scenario) {
      const job = await page.evaluate(() => {
        const {argv, tables} = CDP.page.command();
        return {argv, tables};
      });
      job.files = await pageFiles(page, 'textResult');
      const inputs = {[sourcePath]: source, ...Object.fromEntries(Object.entries(job.tables)
        .map(([name, text]) => [name, new TextEncoder().encode(text)]))};
      const {outputs} = await engine.run(program, job.argv, {inputs, outputs: ['/out.ana'], collect: ['/out', '/ou'].map(prefix => ({prefix, ext: 'ana'}))});
      assert.equal(job.files.length, scenario.count, job.files.map(([name]) => name).join(', '));
      assert.equal(Object.keys(outputs).length, scenario.count, Object.keys(outputs).join(', '));
      for (const [name, bytes] of job.files) assert.ok(normalise(bytes).equals(normalise(outputs['/' + name])), name);
      if (scenario.count > 1) assert.equal(await page.getByRole('button', {name: 'Download all as ZIP'}).isVisible(), true);
    }
  };
};
