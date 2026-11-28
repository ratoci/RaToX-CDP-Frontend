// DISTORT PULSED · definition for cdp-lib
// CDP: distort pulsed 1   infile outfile env stime dur frq frand trand arand         transp tranrand [-s] [-e]
//      distort pulsed 2-3 infile outfile env stime dur frq frand trand arand cyctime transp tranrand [-s] [-e]
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: mode 1 "ddDddd0Dd", mode 2 "ddDddddDd", mode 3 "idDdddiDd";
// get_pulsefile_data in distort/ap_distort.c; distort/pulse.c) and checked with cdp-wasm 0.7.0.
// frq is read at the time since the impulses began (insertsmps ÷ srate, pulse.c), so its curve lies on the impulse-stream clock (dur).
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortpulsed', ...DISTORT_CMD('distort', 'pulsed'), title: 'DISTORT PULSED', processId: 'cdp.distort.pulsed',
    paths: D.paths('PULSED', 'distort pulsed'), manual: 'distortpulsed', dataPanel: true,
    intro: 'A train of impulses, each shaped by the envelope, is imposed on the source from stime for dur seconds (mode 1), or built from a few wavecycles of the source, looped inside each impulse (modes 2 and 3). The sound inside each impulse can follow a transposition contour.',
    modes: [{label: 'Impose impulses on the source'}, {label: 'Impulses from looped wavecycles, length in seconds'}, {label: 'Impulses from looped wavecycles, count of wavecycles'}],
    timeline: {native: 'dur', desc: 'Duration of the impulses', unit: 's', range: [.001, 3600], init: 1,
      label: m => m === 1 ? 'Duration of the impulses (dur, 512 samples to the source duration)' : 'Duration of the impulses (dur, 512 samples to 3600 s)'},
    params: [
      {id: 'noEnv', type: 'choice', label: 'Impulse envelope (env: breakpoint file, or 0 for no envelope)', options: ['Envelope file', 'No envelope (0)'], args: ['', '0'], init: 0, modes: [2, 3]},
      {id: 'stime', native: 'stime', type: 'number', desc: 'Start of the impulses in the source', unit: 's', range: [0, d => d], rangeText: '0 to the source duration', init: 0, modes: [1, 2]},
      {id: 'ssamp', native: 'stime', type: 'integer', desc: 'Start of the impulses in the source', unit: 'samples', range: [0, (d, r) => Math.round(d * r)], rangeText: '0 to the source length in samples', init: 0, modes: [3]},
      {id: 'frq', native: 'frq', type: 'curve', desc: 'Impulses per second', unit: 'Hz', range: [.1, 50], rangeText: '0.1–50 Hz', init: 10, view: [0, 50]},
      {id: 'frand', native: 'frand', type: 'number', desc: 'Random variation of the impulse frequency', unit: 'semitones', range: [0, 12], init: 0},
      {id: 'trand', native: 'trand', type: 'number', desc: 'Random shift of the envelope peaks and troughs in time', range: [0, 1], rangeText: '0–1', init: 0},
      {id: 'arand', native: 'arand', type: 'number', desc: 'Random variation of the envelope levels', range: [0, 1], rangeText: '0–1', init: 0},
      {id: 'cyctime', native: 'cyctime', type: 'number', desc: 'Length of the wavecycles looped inside the impulses', unit: 's', range: [.001, 4], rangeText: '0.001–4 s', init: .02, modes: [2]},
      {id: 'cyccnt', native: 'cyctime', type: 'integer', desc: 'Number of wavecycles looped inside the impulses', range: [1, 256], init: 1, modes: [3]},
      {id: 'transpForm', type: 'choice', label: 'Transposition inside each impulse (transp: fixed number or contour file)', options: ['Fixed', 'Contour file'], init: 0},
      {id: 'transp', native: 'transp', type: 'number', desc: 'Transposition inside each impulse', unit: 'semitones', range: [-12, 12], init: 0, activeWhen: s => s.transpForm === 0},
      {id: 'tranrand', native: 'tranrand', type: 'number', desc: 'Random variation of the transposition from impulse to impulse', range: [0, 12], rangeText: '0–12', note: 'usage text: 0–1 (DISTORT-012)', init: 0},
      {id: 'keepStart', flag: '-s', type: 'switch', desc: 'Keep the source before the impulses'},
      {id: 'keepEnd', flag: '-e', type: 'switch', desc: 'Keep the source after the impulses'}
    ],
    modules: [
      {use: 'textFile', key: 'env', file: '/env.txt', label: 'Impulse envelope (env: time and level 0–1 pairs, times rising from 0; scaled to each impulse)', init: '0 0\n0.1 1\n1 0\n',
        activeWhen: (s, c) => c.mode === 1 || s.noEnv === 0},
      {use: 'textFile', key: 'transp', file: '/transp.txt', label: 'Transposition contour (transp: time and semitone pairs, −12 to 12; time scaled to each impulse)', init: '0 0\n1 -2\n',
        activeWhen: s => s.transpForm === 1}
    ],
    argv: m => ['noEnv', '@module:env', m === 3 ? 'ssamp' : 'stime', '@duration', 'frq', 'frand', 'trand', 'arand', ...(m === 1 ? [] : [m === 2 ? 'cyctime' : 'cyccnt']), 'transp', '@module:transp', 'tranrand', 'keepStart', 'keepEnd'],
    check: (s, c) => {
      if (!c.source) return '';
      const d = c.duration;
      if (d < 512 / c.rate) return 'The impulses must last at least 512 samples.';
      if (c.mode === 1 && d > c.source.d) return 'In mode 1 the impulses cannot last longer than the source.';
      return '';
    },
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-011', text: 'Documentation. The manual’s usage lines leave out the first parameter, env (the impulse envelope); the usage text printed by CDP includes it. In modes 2 and 3, env may be 0 for no envelope.'},
      {id: 'DISTORT-012', text: 'Documentation. The usage text gives tranrand as 0–1; the engine range is 0–12. trand is described in the manual as a time in seconds; the engine range is 0–1. tranrand acts only on a transposition contour file; with a fixed transp CDP prints “Randomisation of transposition only applies to a transposition TABLE”.'}
    ]
  });
})();
