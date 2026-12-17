const file = '/chanseq.txt';
module.exports = {
  program: 'flutter', wav: 'mono-a.wav', dataPanel: true,
  async makeSource(cdp, wav, scenario) {
    if (scenario.mono) return wav;
    const made = await cdp.run('mton', ['mton', '/mono.wav', '/quad.wav', '4'], {inputs: {'/mono.wav': wav}, outputs: ['/quad.wav']});
    if (!made.outputs['/quad.wav']) throw Error('MTON could not make the four-channel fixture: ' + made.stdout);
    return made.outputs['/quad.wav'];
  },
  list: [
    {name: 'channel sets pasted into the editor, with rate and depth curves', parameters: {gain: 2},
      paste: {path: file, text: '1 3\n2 4\n', edit: true},
      automation: {freq: {curve: true, points: [[0, 4], [.5, 12], [1.2, 6]]}, depth: {curve: true, points: [[0, .5], [1.25, 2]]}},
      argv: ['flutter', '/in.wav', '/out.wav', file, '/freq.txt', '/depth.txt', '2'],
      tables: {[file]: '1 3\n2 4\n', '/freq.txt': '0 4\n0.5 12\n1.2 6\n2 6\n', '/depth.txt': '0 0.5\n1.25 2\n2 2\n'}},
    {name: 'random order with three channel sets', parameters: {randomise: true}, preset: {chanseq: '1\n2 3\n4\n'},
      argv: ['flutter', '/in.wav', '/out.wav', file, '12', '1', '1', '-r']},
    {name: 'one channel set with randomisation off', preset: {chanseq: '1 4\n'}},
    {name: 'mono source rejected', mono: true, problem: 'Load a sound with at least two channels for FLUTTER.'},
    {name: 'empty channel file rejected', preset: {chanseq: '; no channel numbers\n'}, problem: 'CDP: “No data in file /chanseq.txt”'},
    {name: 'out-of-range channel in pasted text rejected', paste: {path: file, text: '1 3\n2 5\n'},
      problem: 'CDP: “Invalid channel number (5) (range 1 - 4) in line 2”'},
    {name: 'gain effectively zero rejected', parameters: {gain: .000001}, problem: 'CDP: “Gain is effectively zero: output file would be silent.”'},
    {name: 'one randomised set would hang', parameters: {randomise: true}, preset: {chanseq: '1 4\n'},
      problem: 'FLUTTER-002: Add a second channel set before turning on -r.'}
  ],
  async afterRender(page) {
    await page.evaluate(() => {
      const result = CDP.util.parseWave(CDP.page.result.bytes, true, true);
      if (result.channels !== 4 || document.querySelectorAll('.spatial-meters meter').length !== 4) throw Error('Expected four native channels and four meters.');
    });
  }
};
