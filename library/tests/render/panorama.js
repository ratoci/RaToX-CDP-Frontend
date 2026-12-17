const source2 = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'};
const source3 = {selector: '#lsAdd', file: 'mono-a.wav', path: '/in3.wav'};
const positions = '/lspk_positions.txt';
const location = '0 90 180 270\n';
module.exports = {
  program: 'panorama', wav: 'mono-a.wav', dataPanel: true,
  textOutput: '/out.mmx',
  list: [
    {name: 'mode 1 equally spaced speakers', mode: 1, auxWavs: [source2], parameters: {lspk_cnt: 4},
      argv: ['panorama', '1', '/in.wav', '/in2.wav', '/out.mmx', '4', '360', '360', '0', '1', '-r0'], count: 4, inputs: 2},
    {name: 'mode 1 supports front pairs and position scatter with three sounds', mode: 1, auxWavs: [source2, source3],
      parameters: {lspk_cnt: 8, rand: .2, speakerPair: true, soundPair: true}, count: 8, inputs: 3},
    {name: 'mode 2 explicit speaker layout from pasted file', mode: 2, auxWavs: [source2], parameters: {sounds_aw: 200, sounds_ao: 15},
      paste: {path: positions, text: location, edit: true}, tables: {[positions]: location},
      argv: ['panorama', '2', '/in.wav', '/in2.wav', '/out.mmx', positions, '200', '15', '1', '-r0'], count: 4, inputs: 2},
    {name: 'requires a second input', mode: 1, problem: 'Load source 2: Second mono sound (infile2).'},
    {name: 'rejects stereo input', mode: 1, auxWavs: [{...source2, file: 'stereo.wav'}], problem: 'Sound 2 must be mono.'},
    {name: 'mode 1 sound spread exceeds speaker width', mode: 1, auxWavs: [source2], parameters: {lspk_aw: 260},
      problem: 'Sound placement width (sounds_aw) must be at most speaker array width (lspk_aw).'},
    {name: 'mode 1 offset of a full-width placement', mode: 1, auxWavs: [source2], parameters: {lspk_aw: 260, sounds_aw: 260, sounds_ao: 5},
      problem: 'Sound placement offset (sounds_ao) must be 0 when sounds_aw equals lspk_aw.'},
    {name: 'group size does not divide the input count', mode: 1, auxWavs: [source2], parameters: {config: 3},
      problem: 'CDP: “Sound configuration value is not a divisor of number of input files.”'},
    {name: 'two inputs reject positioning scatter even at full spread', mode: 1, auxWavs: [source2], parameters: {rand: .2},
      problem: 'CDP: “No position randomisation possible with 2 inputs, and sound-spread < 360.”'},
    {name: 'mode 2 angle outside range', mode: 2, auxWavs: [source2], paste: {path: positions, text: '0 90 180 361\n'},
      problem: 'CDP: “Angular position (361.000000) of loudspeaker 4 out of range (0-360).”'},
    {name: 'mode 2 too few angles', mode: 2, auxWavs: [source2], preset: {speakerPositions: '0 180\n'},
      problem: 'CDP: “Process only works with 3 or more (and no more than 16) loudspeakers. You have entered 2”'},
    {name: 'mode 2 near-duplicate angles', mode: 2, auxWavs: [source2], preset: {speakerPositions: '0 .5 180 270\n'},
      problem: 'CDP: “Loudspeaker positions at 0.000000 and 0.500000 are unrealisatically close”'},
    {name: 'mode 2 speakers do not encircle the listener', mode: 2, auxWavs: [source2], preset: {speakerPositions: '0 30 80 120\n'},
      problem: 'CDP: “Loudspeakers do not encircle the listening area.”'},
    {name: 'mode 2 speakers share the front position', mode: 2, auxWavs: [source2], preset: {speakerPositions: '0 90 180 270 360\n'},
      problem: 'Speaker angles 0° and 360° refer to the same position.'}
  ],
  async afterRender(page, scenario) {
    await page.evaluate(({count, inputs}) => {
      const rows = document.getElementById('textOut').textContent.trim().split('\n');
      if (Number(rows[0]) !== count || rows.length !== inputs + 1) throw Error('Mixfile header or input count differs.');
      if (document.getElementById('textSave').disabled || CDP.page.result) throw Error('The rendered result must be an available text download.');
    }, scenario);
  }
};
