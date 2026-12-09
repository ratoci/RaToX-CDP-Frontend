const assert = require('node:assert/strict');

module.exports = async function makeSource(cdp, wav, scenario) {
  async function make(program, argv, inputs, path) {
    const run = await cdp.run(program, argv, {inputs, outputs: [path]});
    assert.ok(run.outputs[path]?.length, program + ' ' + argv[0] + ' could not write ' + path + ': ' + run.stdout.slice(-300));
    return run.outputs[path];
  }

  const analysis = await make('pvoc', ['anal', '1', '/fixture.wav', '/track.ana', '-c128'],
    {'/fixture.wav': wav}, '/track.ana');
  const pitch = await make('repitch', ['getpitch', '1', '/track.ana', '/unused.ana', '/pitch', '-z'],
    {'/track.ana': analysis}, '/pitch.wav');
  if (scenario.source === 'unpitched') return pitch;
  if (scenario.source === 'silent') return make('repitch', ['insertzeros', '1', '/pitch.wav', '/silent', '/range.txt'],
    {'/pitch.wav': pitch, '/range.txt': Buffer.from('0 1.503\n')}, '/silent.wav');

  const continuous = await make('repitch', ['interp', '1', '/pitch.wav', '/continuous'],
    {'/pitch.wav': pitch}, '/continuous.wav');
  if (scenario.source === 'transposition') return make('repitch', ['combine', '1', '/pitch.wav', '/reference.txt', '/ratios'],
    {'/pitch.wav': continuous, '/reference.txt': Buffer.from('0 220\n0.5 435\n2 330\n')}, '/ratios.wav');
  if (scenario.source === 'unity') return make('repitch', ['combine', '1', '/pitch.wav', '/reference.wav', '/ratios'],
    {'/pitch.wav': continuous, '/reference.wav': continuous}, '/ratios.wav');
  return continuous;
};
