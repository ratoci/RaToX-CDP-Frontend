// Render scenarios for GENERATORS CHIRIKOV (tests/render.js). Sound modes 1–2 compare the WAV, text modes 3–4 the
// breakpoint file, which CDP writes without its extension (CHIRIKOV-003).
module.exports = {
  program: 'chirikov', generator: true, textModes: [3, 4], textOutput: '/out',
  list: [
    {name: 'mode 1 damping 0 (sine)', mode: 1, duration: 2, automation: {frq: {value: 220}, damping: {value: 0}}},
    {name: 'mode 1 damping 3', mode: 1, duration: 2, automation: {damping: {value: 3}}},
    {name: 'mode 2 circle map, damping 6', mode: 2, duration: 2, automation: {frq: {value: 110}, damping: {value: 6}}},
    {name: 'mode 3 pitch data', mode: 3, duration: 4, automation: {damping: {value: 2}, pmin: {value: 60}, pmax: {value: 72}, timestep: {value: .1}}},
    {name: 'mode 4 pitch data, time randomisation', mode: 4, duration: 4, automation: {damping: {value: 5}, timerand: {value: .5}}},
    {name: 'output shorter than two splices', mode: 1, duration: .05, problem: /longer than two splices/}
  ]
};
