const {out, mix, config, sc, original, a, b, stereoName: st} = require('./submix-extra-helpers');
const cmd = (...names) => ['addtomix', mix, ...names, out];
module.exports = config({list: [
  sc('append mono and stereo at the same original mix end', original, {queue: [b,st], extraOrder: [b,st], argv: cmd(b,st),
    expectedNames: [a,b,st,b,st], times: [0,.3,.5,3,3], panPairs: [[-1],[1],[-1,1],[0],[-1,1]], dropped: ['; comment', ';mono-b.wav 0.1 1 1 C']}),
  sc('queue order, duplicates and removal preserve the input', original, {queue: [st,a,a,b], moveUp: 3, remove: 1, extraOrder: [st,b,a],
    argv: cmd(st,b,a), expectedNames: [a,b,st,st,b,a], times: [0,.3,.5,3,3,3]}),
  sc('append the same sound twice', original, {queue: [a,a], extraOrder: [a,a], argv: cmd(a,a),
    expectedNames: [a,b,st,a,a], times: [0,.3,.5,3,3]}),
  sc('separate sound picker keeps a same-name original intact', original, {extraFiles: [{file: b, name: a}], extraOrder: ['mono-a-2.wav'],
    argv: cmd('mono-a-2.wav'), expectedNames: [a,b,st,'mono-a-2.wav'], times: [0,.3,.5,3]}),
  sc('native accepts an addition at another sample rate', original, {extraFiles: [{file: a, name: 'other-rate.wav', rate: 22050}],
    extraOrder: ['other-rate.wav'], argv: cmd('other-rate.wav'), expectedNames: [a,b,st,'other-rate.wav'], times: [0,.3,.5,3], warning: 'different sample rates'}),
  sc('clear addition list', original, {queue: [b], clear: true, extraOrder: [], problem: 'Queue at least one sound to append (sndfile1).'}),
  sc('missing addition from recalled preset', original, {savedExtras: ['missing.wav'], problem: 'Load the queued sound missing.wav.'}),
  sc('reserved addition name', original, {extraFiles: [{file: b, name: 'out.wav'}], problem: 'Rename out.wav (reserved output name).'}),
  sc('three-channel addition is refused', original, {extraFiles: [{channels: 3, name: 'three.wav'}], problem: 'three.wav has 3 channels: ADDTOMIX accepts mono and stereo sounds only.'})
]});
