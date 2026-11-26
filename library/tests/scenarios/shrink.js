module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'mode 1 defaults', mode: 1},
    {name: 'mode 2 shrink and contract', mode: 2, params: {shrink: .7, contract: .85, dur: 6}},
    {name: 'mode 3 rnd, min, small, -n -i', mode: 3, params: {rnd: .3, min: .05, small: .08, norm: true, inverse: true}},
    {name: 'mode 4 shrink centre', mode: 4, params: {point: .6, shrink: .8, contract: .9}},
    {name: 'mode 5 detected peaks', mode: 5, params: {window: 20, gate: .1, skew: .3, shrink: .8, contract: .9}},
    {name: 'mode 5 even squeeze, omit', mode: 5, params: {even: true, omit: true, len: .1, shrink: .8, contract: .9}},
    {name: 'mode 6 specified peaks', mode: 6, params: {shrink: .8, contract: .9}, extra: {list: '0.1 0.5 0.9 1.3 1.7'}},
    {name: 'stereo mode 1', mode: 1, wavs: ['stereo.wav']},
    {name: 'contract below shrink (error)', mode: 1, params: {shrink: .9, contract: .5}},
    {name: 'mode 6 peaks not ascending (error)', mode: 6, extra: {list: '0.5 0.3'}},
    {name: 'small not above two splices (error)', mode: 1, params: {small: .005, splice: 5}}
  ]
};
