// Render scenarios for DISTORT INTERACT (tests/render.js).
module.exports = {
  program: 'distort', wavs: ['mono-a.wav', 'mono-b.wav'],
  list: [
    {name: 'mode 1 interleave', mode: 1},
    {name: 'mode 2 impose lengths', mode: 2},
    {name: 'mode 2 with the files swapped', mode: 2, wavs: ['mono-b.wav', 'mono-a.wav']}
  ]
};
