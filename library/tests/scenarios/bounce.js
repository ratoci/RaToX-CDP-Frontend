module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'defaults', mode: 1},
    {name: 'count 20, ratio 0.8, warp 2, trim', mode: 1, params: {count: 20, ratio: .8, warp: 2, trim: true, gap: .5}},
    {name: 'cut overlaps, min 0', mode: 1, params: {cut: true, minimum: 0, gap: .1, level: .3}},
    {name: 'stereo', mode: 1, wavs: ['stereo.wav'], params: {count: 5}},
    {name: 'gap below range (error)', mode: 1, params: {gap: .01}}
  ]
};
