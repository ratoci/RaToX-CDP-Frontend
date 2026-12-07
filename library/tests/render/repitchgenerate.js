module.exports = {
  program: 'repitch', binaryResult: true, generator: true,
  list: [
    {name: 'Flat pitch, CDP file unchanged (REPITCH-001)', parameters: {trim: false, srate: 16000}, argv: ['generate', '/out.frq', '/pitch.txt', '16000', '-c1024', '-o3']},
    {name: 'Rising line, cut to the line (fault layer)', parameters: {trim: true}, duration: 2, automation: {pitch: {curve: true, points: [[0, 60], [2, 72]]}}, expectWindows: 689},
    {name: 'Analysis points not a power of 2', parameters: {points: 1000}, problem: 'FFT points must be a power of 2 (CDP usage).'}
  ]
};
