// TEXTURE TMOTIFS | TMOTIFSIN render scenarios. Seeded renders: byte-identical with a direct cdp-wasm run.
const N = '/notedata.txt', F = '#4\n0 1 60 0 0\n0 1 63 0 0\n0 1 67 0 0\n0 1 70 0 0\n';
const R = '#4\n0 1 60 0 0\n0.5 1 60 0 0\n0.75 1 60 0 0\n1.5 1 60 0 0\n';
const M = '#5\n0 1 60 70 0.3\n0.1 1 61 50 0.3\n0.2 1 66 50 0.3\n0.3 1 67 60 0.3\n0.4 1 72 80 0.3\n';
const IO = ['/in0.wav', '/in1.wav', '/out.wav', N];
module.exports = {
  program: 'texture', wavs: ['mono-a.wav', 'mono-b.wav'], dataPanel: true,
  list: [
    {name: 'tmotifs, mode 1: rhythm, field, motif, defaults', mode: 1,
      argv: ['tmotifs', '1', ...IO, '10', '2', '1', '1', '64', '64', '48', '72', '0', '1', '1', '0', '0', '1', '1', '-a1', '-p0.5', '-s1', '-r1'], tables: {[N]: '60 60\n' + R + F + M}},
    {name: 'tmotifs, mode 5: rhythm and motif, -d', mode: 5, duration: 6, parameters: {fixedStep: true},
      automation: {sndlast: {curve: false, value: 2}}, tables: {[N]: '60 60\n' + R + M}},
    {name: 'tmotifsin, mode 2: changing fields', mode: 2, duration: 6, parameters: {variant: 1, vary: true},
      preset: {texture: {harmony: [{t: 0, notes: [60, 63, 67]}, {t: 3, notes: [62, 65, 69]}]}},
      argv: ['tmotifsin', '2', ...IO, '6', '2', '1', '1', '64', '64', '48', '72', '0', '1', '1', '0', '0', '1', '1', '-a1', '-p0.5', '-s1', '-r1', '-i']},
    {name: 'tmotifsin has no mode 5', mode: 5, parameters: {variant: 1}, problem: /TMOTIFSIN has no mode 5/}
  ]
};
