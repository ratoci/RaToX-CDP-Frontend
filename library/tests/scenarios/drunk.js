const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'mode 1 defaults, seed 3', mode: 1, params: {seed: 3}},
    {name: 'mode 2 defaults, seed 5', mode: 2, params: {seed: 5}},
    {name: 'mode 1 locus curve, ambitus, clokrand, overlap', mode: 1, params: {seed: 7, splice: 10},
      automation: {duration: 4, lanes: {loc: lane(.2, [[0, .2], [2, 1.5], [4, .8]]), ambitus: lane(.3), step: lane(.05), clock: lane(.08, [[0, .08], [4, .2]]), clokrand: lane(.4), overlap: lane(.3)}}},
    {name: 'mode 2 walk and sober curves', mode: 2, params: {seed: 2},
      automation: {duration: 5, lanes: {mindrnk: lane(4), maxdrnk: lane(12, [[0, 12], [5, 20]]), losober: lane(.1), hisober: lane(.4)}}},
    {name: 'stereo mode 1', mode: 1, wavs: ['stereo.wav'], params: {seed: 9}, automation: {duration: 3}},
    {name: 'clock not above two splices (error)', mode: 1, params: {splice: 40}, automation: {lanes: {clock: lane(.06)}}},
    {name: 'splice too large (error)', mode: 1, params: {splice: 6000}},
    {name: 'locus outside source (error)', mode: 1, automation: {lanes: {loc: lane(50)}}}
  ]
};
