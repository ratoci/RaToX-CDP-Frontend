const {out, mix, config, sc, original, a, b, stereoName: st} = require('./submix-extra-helpers');
const cmd = (...names) => ['model', mix, ...names, out];
module.exports = config({list: [
  sc('replace active lines, retain timing, levels and pan words', original, {queue: [a,b,st], moveUp: 1, extraOrder: [b,a,st],
    assignments: [b+' (1 ch)',a+' (1 ch)',st+' (2 ch)'], argv: cmd(b,a,st), expectedNames: [b,a,st], times: [0,.3,.5],
    expectText: 'mono-b.wav 0 1 1 L\nmono-a.wav 0.3 1 -3dB R\nstereo.wav 0.5 2 0.8 L 0.6 R\n', dropped: ['; comment', ';mono-b.wav 0.1 1 1 C']}),
  sc('repeated replacement names', original, {queue: [b,b,st], extraOrder: [b,b,st], argv: cmd(b,b,st), expectedNames: [b,b,st], times: [0,.3,.5]}),
  sc('load replacements independently, including collision-safe names', original, {extraFiles: [{file: b, name: a},{file: a, name: b},{file: st, name: st}],
    extraOrder: ['mono-a-2.wav','mono-b-2.wav','stereo-2.wav'], argv: cmd('mono-a-2.wav','mono-b-2.wav','stereo-2.wav'),
    expectedNames: ['mono-a-2.wav','mono-b-2.wav','stereo-2.wav'], times: [0,.3,.5]}),
  sc('native accepts a replacement at another sample rate', original, {queue: [a], extraFiles: [{file: b, name: 'other-rate.wav', rate: 22050}],
    savedExtras: [a,'other-rate.wav',st], argv: cmd(a,'other-rate.wav',st), expectedNames: [a,'other-rate.wav',st], times: [0,.3,.5], warning: 'different sample rates'}),
  sc('too few replacement sounds', original, {queue: [b], problem: 'MODEL needs exactly 3 replacement sound(s), one per active sound line; 1 queued.'}),
  sc('too many replacement sounds', original, {queue: [b,a,st,b], problem: 'MODEL needs exactly 3 replacement sound(s), one per active sound line; 4 queued.'}),
  sc('SUBMIX-012: mismatch identifies actual third active line', original, {queue: [b,a,a], assignments: [b+' (1 ch)',a+' (1 ch)',a+' (1 ch)'],
    problem: 'MODEL sound line 3: mono-a.wav has 1 channel(s); the line requires 2 (SUBMIX-012).'}),
  sc('missing queued replacement', original, {savedExtras: [b,'missing.wav',st], problem: 'Load the queued sound missing.wav.'}),
  sc('reserved replacement name', original, {extraFiles: [{file: b, name: 'out.wav'}], savedExtras: [b,'out.wav',st], problem: 'Rename out.wav (reserved output name).'})
]});
