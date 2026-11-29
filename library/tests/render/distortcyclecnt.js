// Render scenarios for DISTORT CYCLECNT (tests/render.js). CDP prints the count; the page shows it as a text result.
module.exports = {
  program: 'distort', wav: 'mono-a.wav', textStdout: true,
  list: [
    {name: 'count mono-a'},
    {name: 'stereo blocked', wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
