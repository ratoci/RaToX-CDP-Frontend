// Render scenarios for DISTMARK (tests/render.js).
module.exports = {
  program: 'distmark', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 unitlen 5', mode: 1, preset: {list: '0.1 0.4 0.7 1.0 1.3 1.6'}},
    {name: 'mode 1 stretch 2, tail, flip', mode: 1, preset: {list: '0.1 0.4 0.7 1.0 1.3 1.6'}, parameters: {flip: true, tail: true}, automation: {tstretch: {value: 2}}},
    {name: 'mode 2 gain .5, odd blocks', mode: 2, preset: {list: '0.1 0.4 0.7 1.0 1.3 1.6'}, parameters: {alt: true}, automation: {gain: {value: .5}, unitlen: {value: 10}}},
    {name: 'mode 1 rand', mode: 1, preset: {list: '0.1 0.4 0.7 1.0 1.3 1.6'}, automation: {rand: {value: .5}}}
  ]
};
