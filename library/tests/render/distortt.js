// Render scenarios for DISTORTT REPEAT (tests/render.js).
module.exports = {
  program: 'distortt', wav: 'mono-a.wav',
  list: [
    {name: 'defaults', mode: 1},
    {name: 'groups of 8, 5 repeats, offset 200 ms, telescope', mode: 1, parameters: {gpcnt: 8, rpt: 5, offset: 200, tele: true}},
    {name: 'duration shorter than the source refused', mode: 1, parameters: {dur: 1}, problem: /duration/i}
  ]
};
