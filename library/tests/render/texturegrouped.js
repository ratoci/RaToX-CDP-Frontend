// TEXTURE GROUPED render scenarios. Seeded renders: byte-identical with a direct cdp-wasm run.
const N = '/notedata.txt', F = '#4\n0 1 60 0 0\n0 1 63 0 0\n0 1 67 0 0\n0 1 70 0 0\n';
const IO = ['/in0.wav', '/in1.wav', '/out.wav', N];
module.exports = {
  program: 'texture', wavs: ['mono-a.wav', 'mono-b.wav'], dataPanel: true,
  list: [
    {name: 'mode 1: groups on a field, defaults', mode: 1,
      argv: ['grouped', '1', ...IO, '10', '0.5', '0.5', '0', '1', '1', '64', '64', '0.2', '0.5', '48', '72', '0', '1', '1', '0', '0', '2', '5', '50', '100', '2', '7', '-a1', '-p0.5', '-s1', '-r1'], tables: {[N]: '60 60\n' + F}},
    {name: 'mode 5: fixed steps, sounds vary, contour and space', mode: 5, duration: 6, parameters: {fixedStep: true, vary: true, contour: 6, gpspace: 4},
      automation: {sndlast: {curve: false, value: 2}, gpsizehi: {curve: false, value: 8}, packing: {curve: true, points: [[0, .8], [6, .3]]}},
      tables: {[N]: '60 60\n'}},
    {name: 'mode 4: changing sets', mode: 4, duration: 6,
      preset: {texture: {harmony: [{t: 0, notes: [60, 64, 67]}, {t: 3, notes: [62, 65.5, 69]}]}},
      tables: {[N]: '60 60\n#6\n0 1 60 0 0\n0 1 64 0 0\n0 1 67 0 0\n3 1 62 0 0\n3 1 65.5 0 0\n3 1 69 0 0\n'}}
  ]
};
