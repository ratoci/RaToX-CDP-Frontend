module.exports = {
  program: 'stretcha', generator: true, textStdout: true,
  list: [
    {name: 'Stretch factor between two durations', argv: ['-s', '-d4', '-D6']},
    {name: 'Stretch factor between two tempi', parameters: {inkind: 2, outkind: 2}, argv: ['-s', '-t120', '-T90']},
    {name: 'Stretch beats to beats', parameters: {inkind: 1, outkind: 1}, argv: ['-s', '-b8', '-t120', '-B12', '-T90']},
    {name: 'Crotchet count at a new tempo', parameters: {calc: 1, outkind: 2}, argv: ['-c', '-d4', '-T90']},
    {name: 'Crotchet count needs a tempo only', parameters: {calc: 1}, problem: 'A crotchet count (-c) needs an output tempo (-T) only.'}
  ]
};
