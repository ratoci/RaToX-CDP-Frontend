// Render scenarios for DISTORT PULSED (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 impose, 1 s', mode: 1, duration: 1},
    {name: 'mode 1 frq curve, keep start and end, contour', mode: 1, duration: 1, parameters: {stime: .3, keepStart: true, keepEnd: true, transpForm: 1}, automation: {frq: {curve: true, points: [[0, 4], [1, 20]]}}},
    {name: 'mode 2 looped wavecycles', mode: 2, duration: 2, parameters: {stime: .5, cyctime: .03, transp: 3}},
    {name: 'mode 3 count, no envelope', mode: 3, duration: 2, parameters: {ssamp: 20000, cyccnt: 4, noEnv: 1}},
    {name: 'mode 1 too long', mode: 1, duration: 5, problem: 'In mode 1 the impulses cannot last longer than the source.'}
  ]
};
