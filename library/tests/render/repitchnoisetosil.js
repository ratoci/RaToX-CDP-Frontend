module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryResult: true,
  async makeSource(cdp, _wav, scenario) {
    const text = scenario.voiced ? '0 220\n1 330\n' : '0 220\n0.25 -1\n0.5 330\n1 220\n';
    const result = await cdp.run('brktopi', ['brktopi', '/pitch.txt', '/in.frq'], {
      inputs: {'/pitch.txt': new TextEncoder().encode(text)}, outputs: ['/in.frq']
    });
    return result.outputs['/in.frq'];
  },
  list: [
    {name: 'Change an unpitched region to silence', argv: ['noisetosil', '/in.frq', '/out.frq']},
    {name: 'No unpitched windows', voiced: true, renderError: 'No silence inserted.'}
  ]
};
