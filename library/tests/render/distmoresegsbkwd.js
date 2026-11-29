// Render scenarios for DISTMORE SEGSBKWD (tests/render.js).
module.exports = {
  program: 'distmore', wav: 'mono-a.wav',
  list: [1, 3, 5, 9].map(mode => ({name: 'mode ' + mode, mode, preset: {list: '0.1 0.4 0.7 1.0 1.3 1.6'}}))
};
