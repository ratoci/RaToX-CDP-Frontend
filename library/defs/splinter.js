// SPLINTER · definition for cdp-lib
// CDP: splinter splinter 1-4 infile outfile target wcnt shrcnt ocnt p1 p2
//        [-eecnt] [-sscv] [-ppcv] [-ffrq | -ddur] [-rrand] [-vshrand] [-i] [-I]
// Ranges from the CDP8 source (dev/science/splinter.c: "diiidd"; options modes 1–2 "espfrv", modes 3–4 "espdrv", "idddDD";
// flags "iI") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'splinter', ...DISTORT_CMD('splinter', 'splinter'), title: 'SPLINTER', processId: 'cdp.splinter.splinter',
    paths: D.paths('SPLINTER', 'splinter splinter'), manual: 'splinter', dataPanel: true, timeline: {sourceClock: true},
    intro: 'A group of wavesets just after the target time is repeated as a train of pulses that shrink (get shorter and higher) and change speed. In modes 1 and 3 the splinters lead into the source at the target; in modes 2 and 4 they emerge from it. Modes 1 and 2 shrink towards a frequency, modes 3 and 4 towards a duration.',
    modes: [{label: 'Splinters lead into the source, shrink to a frequency'}, {label: 'Splinters emerge from the source, shrink to a frequency'},
      {label: 'Splinters lead into the source, shrink to a duration'}, {label: 'Splinters emerge from the source, shrink to a duration'}],
    params: [
      {id: 'target', native: 'target', type: 'number', desc: 'Time just before the waveset group', unit: 's', range: [0, d => d], rangeText: '0 to the source duration', init: 1},
      {id: 'wcnt', native: 'wcnt', type: 'integer', desc: 'Wavesets in the splinter group', range: [0, 256], note: 'engine accepts 0 (DISTORT-019)', init: 4},
      {id: 'shrcnt', native: 'shrcnt', type: 'integer', desc: 'Repetitions over which the splinters shrink', range: [2, 256], note: 'CDP default 8', init: 8},
      {id: 'ocnt', native: 'ocnt', type: 'integer', desc: 'Fully shrunk splinters after the shrinking', range: [0, 256], note: 'CDP default 8', init: 8},
      {id: 'p1', native: 'p1', type: 'number', desc: 'Pulse speed at the source waveset', unit: 'Hz', range: [0, 50], rangeText: '0–50 Hz, 0 = from the group length', init: 10},
      {id: 'p2', native: 'p2', type: 'number', desc: 'Pulse speed of the shrunk splinters', unit: 'Hz', range: [0, 50], rangeText: '0–50 Hz, 0 = same as p1', init: 10},
      {id: 'ecnt', native: 'ecnt', flag: '-e', type: 'integer', desc: 'Further regular pulses', range: [0, 10000], init: 0, omitWhen: s => s.ecnt === 0},
      {id: 'scv', native: 'scv', flag: '-s', type: 'number', desc: 'Shrinkage curve', range: [.1, 10], rangeText: '0.1–10, 1 = linear', init: 1, omitWhen: s => s.scv === 1},
      {id: 'pcv', native: 'pcv', flag: '-p', type: 'number', desc: 'Pulse-speed curve', range: [.1, 10], rangeText: '0.1–10, 1 = linear', init: 1, omitWhen: s => s.pcv === 1},
      {id: 'frq', native: 'frq', flag: '-f', type: 'number', desc: 'Frequency of the fully shrunk splinters', unit: 'Hz', range: [1000, (_d, r) => r / 4], rangeText: '1000 Hz to nyquist ÷ 2', note: 'CDP default 6000', init: 6000, modes: [1, 2], omitWhen: s => s.frq === 6000},
      {id: 'dur', native: 'dur', flag: '-d', type: 'number', desc: 'Duration of the fully shrunk splinters', unit: 'ms', range: [5, 50], note: 'CDP default 5', init: 5, modes: [3, 4], omitWhen: s => s.dur === 5},
      {id: 'rand', native: 'rand', flag: '-r', type: 'curve', desc: 'Randomise the pulse timing', range: [0, 1], rangeText: '0–1', init: 0},
      {id: 'shrand', native: 'shrand', flag: '-v', type: 'curve', desc: 'Randomise the pulse shrinkage', range: [0, 1], rangeText: '0–1', init: 0},
      {id: 'mix', type: 'choice', label: 'Source in the output (default / -i / -I)', options: ['Only where there are no splinters', 'All of the source (-i)', 'None of the source (-I)'], args: ['', '-i', '-I'], init: 0}
    ],
    argv: ['target', 'wcnt', 'shrcnt', 'ocnt', 'p1', 'p2', 'ecnt', 'scv', 'pcv', 'frq', 'dur', 'rand', 'shrand', 'mix'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-019', text: 'Documentation. The engine accepts wcnt 0 although the usage asks for a number of wavesets. -f (modes 1–2) and -d (modes 3–4) are the same option slot; each mode accepts only its own. The time-varying rand and shrand are read at source time.'}
    ]
  });
})();
