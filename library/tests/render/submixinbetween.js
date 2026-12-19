const second = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'submix', wav: 'mono-a.wav', numberedWavs: true, collectPrefix: '/out', dataPanel: true,
  list: [
    {name: 'Two evenly spaced mixes', mode: 1, auxWav: second, parameters: {count: 2},
      argv: ['inbetween', '1', '/in.wav', '/in2.wav', '/out.wav', '2']},
    {name: 'Three ratios in custom order', mode: 2, auxWav: second, paste: {path: '/ratios.txt', text: '.8\n.25\n.55\n'}},
    {name: 'Reject an empty ratio file', mode: 2, auxWav: second, paste: {path: '/ratios.txt', text: '; empty\n'}, problem: /between 1 and 999/},
    {name: 'Reject a ratio outside range', mode: 2, auxWav: second, paste: {path: '/ratios.txt', text: '1.2\n'}, problem: /out of range/}
  ]
};
