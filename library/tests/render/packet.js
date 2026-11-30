// Render scenarios for PACKET (tests/render.js). One numbered output per time, from 0.
module.exports = {
  program: 'packet', wav: 'mono-a.wav', dataPanel: true, numberedWavs: true, collectPrefix: '/out',
  list: [
    {name: 'found packet at 0.5 s', argv: ['packet', '1', '/in.wav', '/out.wav', '/times.txt', '50', '1', '0'], tables: {'/times.txt': '0.5\n'}, fileCount: 1},
    {name: 'forced packets, forced to contour, shaved', mode: 2, preset: {list: '0.3 1'}, parameters: {force: true, shave: true, dur: 80}, fileCount: 2},
    {name: 'normalised, peak at start, stereo', wav: 'stereo.wav', parameters: {norm: true, centring: -1, narrowing: 4}},
    {name: '-n and -f together', parameters: {norm: true, force: true}, problem: 'Choose -n or -f, not both.'}
  ]
};
