// Render scenarios for PEAKFIND (tests/render.js). Compares the written peak list.
module.exports = {
  program: 'peakfind', wav: 'gaps.wav',
  list: [
    {name: 'window 50 ms, threshold 0.1', parameters: {window: 50, thresh: .1}, argv: ['peakfind', '/in.wav', '/out.txt', '50', '-t0.1']},
    {name: 'no threshold on a short sound (PEAKFIND-001)', parameters: {window: 300}, renderError: 'File too short'}
  ]
};
