// TEXTURE TGROUPED render scenarios. Seeded renders: byte-identical with a direct cdp-wasm run.
const N = '/notedata.txt', F = '#4\n0 1 60 0 0\n0 1 63 0 0\n0 1 67 0 0\n0 1 70 0 0\n';
const R = '#4\n0 1 60 0 0\n0.5 1 60 0 0\n0.75 1 60 0 0\n1.5 1 60 0 0\n';
const IO = ['/in0.wav', '/in1.wav', '/out.wav', N];
module.exports = {
  program: 'texture', wavs: ['mono-a.wav', 'mono-b.wav'], dataPanel: true,
  list: [
    {name: 'mode 1: groups on a rhythm and a field, defaults', mode: 1,
      argv: ['tgrouped', '1', ...IO, '10', '2', '1', '1', '64', '64', '0.2', '0.5', '48', '72', '0', '1', '1', '0', '0', '2', '5', '50', '100', '2', '7', '-a1', '-p0.5', '-s1', '-r1'], tables: {[N]: '60 60\n' + R + F}},
    {name: 'mode 5: fixed steps, sounds vary', mode: 5, duration: 6, parameters: {fixedStep: true, vary: true},
      automation: {sndlast: {curve: false, value: 2}, gpranghi: {curve: false, value: 12}},
      tables: {[N]: '60 60\n' + R}}
  ]
};
