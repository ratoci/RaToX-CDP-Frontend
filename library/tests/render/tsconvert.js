module.exports = {
  program: 'tsconvert', generator: true, textResult: true,
  list: [
    {name: 'range conversion to a list', argv: ['/series.txt', '/out.txt', '0', '1']},
    {name: 'breakpoints at supplied sample times', parameters: {duration: 1, useTimes: true},
      argv: ['/series.txt', '/out.txt', '0', '1', '-d1', '-f/times.txt']},
    {name: 'sample times need an output clock', parameters: {useTimes: true}, problem: 'Sample times require a breakpoint duration.'}
  ]
};
