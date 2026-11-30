// Render scenarios for PTOBRK (tests/render.js). The page runs pvoc anal 1 → repitch getpitch 1 → ptobrk withzeros; the
// reference makes the same chain directly in cdp-wasm. With min-pitch-dur 20 it gives psow-trace.js.
async function chain(cdp, inputs, argv, flags = []) {
  const a = await cdp.run('pvoc', ['anal', '1', '/in.wav', '/a.ana'], {inputs: {'/in.wav': inputs['/in.wav']}, outputs: ['/a.ana']});
  const f = await cdp.run('repitch', ['getpitch', '1', '/a.ana', '/o.ana', '/p.frq', ...flags], {inputs: {'/a.ana': a.outputs['/a.ana']}, outputs: ['/p.frq']});
  const t = await cdp.run('ptobrk', ['withzeros', '/p.frq', '/p.txt', argv[argv.length - 1]], {inputs: {'/p.frq': f.outputs['/p.frq']}, outputs: ['/p.txt']});
  return t.outputs['/p.txt'] ? new TextDecoder().decode(t.outputs['/p.txt']) : null;
}
module.exports = {
  program: 'ptobrk', wav: 'vox01.wav',
  directText: (cdp, inputs, argv, sc) => chain(cdp, inputs, argv, sc.flags),
  list: [
    {name: 'min-pitch-dur 20 (manual)', parameters: {mindur: 20}, argv: ['withzeros', '/in.wav', '/out.txt', '20']},
    {name: 'min-pitch-dur 100', parameters: {mindur: 100}},
    {name: 'min-pitch-dur out of range', parameters: {mindur: 0}, problem: /min-pitch-dur/}
  ]
};
