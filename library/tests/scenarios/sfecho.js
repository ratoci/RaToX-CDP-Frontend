const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'defaults', mode: 1},
    {name: 'curves and rand', mode: 1, params: {cutoff: -60},
      automation: {duration: 12, lanes: {spacing: lane(3, [[0, 3], [6, 5]]), atten: lane(.7, [[0, .7], [12, .3]]), rand: lane(.4)}}},
    {name: 'stereo', mode: 1, wavs: ['stereo.wav']},
    {name: 'ceiling below twice the source (error)', mode: 1, automation: {duration: 1}}
  ]
};
