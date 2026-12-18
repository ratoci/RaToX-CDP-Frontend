module.exports = {
  program: 'brktopi', generator: true, binaryResult: true, dataPanel: true,
  list: [
    {name: 'Convert a breakpoint track to binary pitch', argv: ['brktopi', '/pitch.txt', '/out.frq']},
    {name: 'Reject an incomplete track', paste: {edit: true, path: '/pitch.txt', text: '0 220\n'}, problem: /at least two time and pitch pairs/},
    {name: 'Reject missing time zero', paste: {edit: true, path: '/pitch.txt', text: '1 220\n2 330\n'}, problem: /Times must start at zero/},
    {name: 'Reject a non-pitch value', paste: {edit: true, path: '/pitch.txt', text: '0 -9\n1 330\n'}, problem: /positive frequencies/}
  ]
};
