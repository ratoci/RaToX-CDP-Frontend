// SYNTH NOISE · CDP8 dev/synth/wave.c and dev/cdp2k/tklib1.c.
(function () {
  const settings = window.SYNTH_SETTINGS, limits = [.04, 7200];
  CDP.process({
    key: 'noise', program: 'synth', argv0: 'noise', title: 'NOISE', processId: 'cdp.synth.noise',
    paths: {cdp: 'Time domain › SYNTH › NOISE', soundshaper: 'not yet verified', command: 'synth noise'},
    manual: 'noise', engine: ['synth'], input: 'none',
    intro: 'Generate white noise with a fixed amplitude or an amplitude curve.',
    params: [settings.rateField('sr'), settings.channels,
      {id: 'amp', native: 'amp', flag: '-a', type: 'curve', desc: 'Output amplitude', range: [0, 1], unit: 'linear', init: 1},
      settings.format],
    timeline: {native: 'dur', desc: 'Output duration', unit: 's', range: limits, init: 1, commonDuration: true, oneLane: true},
    argv: ['sr', 'chans', '@duration', 'amp'], outputPath: settings.outputPath,
    check(state, {duration}) {
      if (!settings.rates.includes(state.sr)) return 'Choose a listed CDP sample rate.';
      if (duration < limits[0] || duration > limits[1]) return 'Output duration must be 0.04 to 7200 seconds.';
      return window.SYNTH_FAULTS?.check(state, duration) || '';
    },
    importPreset: settings.legacy('Noise', (p, old) => {
      const fields = old.fields, amp = fields['-a'];
      p.parameters = {sr: fields.sr.value, chans: fields.chans.value, float: fields['-f'].value};
      const beat = old.unit === 'beats', bpm = old.bpm ?? 60;
      const grid = beat ? [.125, 1 / 6, .25, 1 / 3, .5, 1, 4] : [.01, .05, .1, .25, .5, 1, 5];
      const step = old.grid * (beat ? bpm / 60 : 1);
      Object.assign(p.automation, {duration: fields.dur.value, bpm, unit: beat ? 'b' : 's',
        snap: !!old.timeSnap, sampling: old.sampling ?? 'adaptive',
        grid: Number.isFinite(step) ? grid.reduce((a, b) => Math.abs(a - step) <= Math.abs(b - step) ? a : b) : p.automation.grid});
      p.automation.parameters.amp = {value: amp.value, curve: amp.kind !== 'Fixed', points: amp.points,
        axis: amp.axis ?? null, distribution: amp.distribution ?? null};
      return p;
    }),
    notes: [
      {id: 'WAVE-001', text: 'NOISE shares the native sample-count overflow with WAVE. The synth fault layer checks the duration, sample rate and channel count before rendering.'},
      {id: 'NOISE-001', text: 'The engine copies one noise stream to every output channel. It applies a 256-frame fade at each end and checks the amplitude table about every 10 ms.'}
    ]
  });
})();
