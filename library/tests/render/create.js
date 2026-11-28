const file = '0 0\n0.1 e0.8\n0.5 -12dB\n1 0\n';
module.exports = {
  program: 'envel', generator: true, binaryModes: [1], textModes: [2], dataPanel: true,
  list: [
    {name: 'binary level file with exponential and dB syntax', mode: 1,
      argv: ['create', '1', '/out.evl', '/create.txt', '20'], tables: {'/create.txt': file}},
    {name: 'text level file with exponential and dB syntax', mode: 2,
      argv: ['create', '2', '/out.txt', '/create.txt'], tables: {'/create.txt': file}}
  ]
};
