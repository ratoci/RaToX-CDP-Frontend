module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'mode 1 defaults', mode: 1},
    {name: 'mode 2 defaults', mode: 2},
    {name: 'mode 3 defaults', mode: 3},
    {name: 'mode 1 scatter, prefix, start 0.4', mode: 1, params: {start: .4, span: 120, step: 35, scatter: 12, prefix: true, splice: 10}},
    {name: 'mode 2 dur 5.5, step 0', mode: 2, params: {length: 5.5, step: 0, span: 300}},
    {name: 'mode 3 count 9, -l 20', mode: 3, params: {count: 9, step: 20, span: 90}},
    {name: 'mode 1 step below one frame (error)', mode: 1, params: {step: .01}},
    {name: 'mode 2 span too short for splice (error)', mode: 2, params: {span: 20, splice: 15}},
    {name: 'stereo mode 2', mode: 2, wavs: ['stereo.wav'], params: {length: 4, start: 1.1}}
  ]
};
