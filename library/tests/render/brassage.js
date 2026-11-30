// Render scenarios for MODIFY BRASSAGE (tests/render.js).
module.exports = {
  // BRASSAGE seeds its random numbers from the clock: renders are compared by format only (random, randomLength): the grain timing and so the length change from run to run.
  program: 'modify', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'mode 1 pitch shift +5', mode: 1, random: true, randomLength: true, automation: {pitch: {value: 5}}},
    {name: 'mode 1 Curved pitch shift, quarter-tone snap', mode: 1, random: true, randomLength: true,
      automation: {pitch: {curve: true, glissando: true, pitchStep: .5, points: [[0, 0], [1, 7.5], [2, -2]], handles: [[[.3, 4], [.7, -2]], null, null]}}},
    {name: 'mode 1 pitch shift on the roll, curved transition', mode: 1, random: true, randomLength: true, timeline: {pitchRoll: true},
      automation: {pitch: {curve: true, points: [[0, 0], [.7, 5], [1.4, -7]], slides: [['curved', .2], null, null]}}},
    {name: 'mode 2 time stretch curve', mode: 2, random: true, randomLength: true, automation: {velocity: {curve: true, points: [[0, 1], [2, .25]]}}},
    {name: 'mode 3 reverb', mode: 3, random: true, randomLength: true, automation: {density3: {value: 12}, pitch3: {value: .2}, amp: {value: .8}, range3: {value: 20}}},
    {name: 'mode 4 scramble', mode: 4, random: true, randomLength: true, automation: {grainsize: {value: 80}, range: {value: 300}}},
    {name: 'mode 5 granulate', mode: 5, random: true, randomLength: true, automation: {density5: {value: .5}}},
    {name: 'mode 6 brassage, stereo source', mode: 6, random: true, randomLength: true, wav: 'stereo.wav', parameters: {channel: 1, expsplice: true}, automation: {velocity: {value: .5}, pitch: {value: -3}, space: {value: .2}}},
    {name: 'mode 7 full monty with ranges', mode: 7, random: true, randomLength: true, automation: {hpitch: {value: 7}, hspace: {value: 1}, space: {value: 0}, hgrainsize: {value: 120}}},
    {name: 'mode 7 velocity 0 without outlength', mode: 7, random: true, randomLength: true, automation: {velocity: {value: 0}}, problem: 'Velocity reaches 0: give a maximum output length (-l outlength).'},
    {name: 'mode 6 velocity 0 with outlength', mode: 6, random: true, randomLength: true, parameters: {outlen: 1.5}, automation: {velocity: {value: 0}}},
    {name: 'mode 6 grain shorter than splices', mode: 6, random: true, randomLength: true, automation: {grainsize: {value: 8}}, problem: 'Grain size (grainsize) must be longer than its two splices together (bsplice + esplice).'}
  ]
};
