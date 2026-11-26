const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'defaults'},
    {name: 'count 4, sync', params: {count: 4, sync: true}},
    {name: 'segment curve', params: {count: 3}, automation: {lanes: {segment: lane(.05, [[0, .05], [1, .2], [2, .08]])}}},
    {name: 'source markers', params: {markers: true, count: 2}, extra: {markers: [.3, .7, 1.2, 1.6]}},
    {name: 'source markers, sync', params: {markers: true, count: 3, sync: true}, extra: {markers: [.4, .9, 1.5]}},
    {name: 'stereo', wavs: ['stereo.wav'], params: {count: 3}},
    {name: 'markers too close (error)', params: {markers: true}, extra: {markers: [.3, .305, 1.2]}},
    {name: 'segment too short (error)', automation: {lanes: {segment: lane(.005)}}}
  ]
};
