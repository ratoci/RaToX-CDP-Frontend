// Render scenarios for FOFEX CONSTRUCT (tests/render.js). The source is the fofbank FOFEX EXTRACT mode 1 writes for vox01.wav
// (minlevel 0, fofcnt 1; tests/wav/vox01-fofbank.wav, 194 FOFs of 1026 samples) and fofinf its fofinfo file.
const fofinf = require('fs').readFileSync(require('path').join(__dirname, 'vox01-fofinfo.txt'), 'utf8');
const glide = {curve: true, points: [[0, 110], [1, 330], [2, 220]]};
module.exports = {
  program: 'fofex', wav: 'vox01-fofbank.wav', dataPanel: true,
  list: [
    {name: 'mode 1, FOF 20', mode: 1, preset: {fofinf}, duration: 2, parameters: {gain: 1, fof1: 20}, automation: {pbrk: glide, env: {value: 1}},
      tables: {'/fofinf.txt': fofinf}},
    {name: 'mode 2, all FOFs, -n', mode: 2, preset: {fofinf}, duration: 2, parameters: {gain: .5, norm: true}, automation: {pbrk: glide, env: {curve: true, points: [[0, 0], [.2, 1], [2, 0]]}}},
    {name: 'mode 4, midrange FOFs', mode: 4, preset: {fofinf}, duration: 1.5, parameters: {gain: 1}, automation: {pbrk: {value: 200}, env: {value: .8}}},
    {name: 'mode 6, two FOFs by pitch', mode: 6, preset: {fofinf}, duration: 2, parameters: {gain: 1, fofa: 5, fofb: 150, minf: 100, maxf: 400}, automation: {pbrk: glide, env: {value: 1}}},
    {name: 'mode 7, three FOFs', mode: 7, preset: {fofinf}, duration: 2, parameters: {gain: 1, fofa: 1, fofb: 60, fofc: 180, minf: 100, maxf: 400, minl: .2, maxl: .9}, automation: {pbrk: glide, env: {curve: true, points: [[0, .1], [2, 1]]}}},
    {name: 'mode 7, minl above maxl (PSOW-026)', mode: 7, preset: {fofinf}, parameters: {fofa: 1, fofb: 2, fofc: 3, minl: .8, maxl: .2}, problem: /Give minl ≤ maxl/},
    {name: 'mode 6, FOF beyond the bank', mode: 6, preset: {fofinf}, parameters: {fofa: 1, fofb: 300}, problem: /holds 194 FOFs/},
    {name: 'fofinf missing', mode: 2, preset: {fofinf: ''}, problem: /fofinfo/},
    {name: 'not a fofbank', mode: 2, wav: 'vox01.wav', preset: {fofinf}, problem: /not a fofbank/}
  ]
};
