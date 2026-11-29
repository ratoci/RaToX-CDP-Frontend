// Render scenarios for SFEDIT NOISECUT (tests/render.js). noisy.wav: 300 Hz tone with white noise at 0.5–0.8 s and 1.3–1.6 s.
module.exports = {
  program: 'sfedit', wav: 'noisy.wav',
  list: [
    {name: 'remove the noise', argv: ['noisecut', '/in.wav', '/out.wav', '2', '6000', '0', '15']},
    {name: 'keep the noise', parameters: {noise: true, splice: 5}},
    {name: 'nothing left (NOISECUT-002)', parameters: {splice: 10, noisfrq: 3000, maxnoise: 40, mintone: 100}, renderError: 'CANNOT ACHIEVE TASK'},
    {name: 'stereo refused', wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
