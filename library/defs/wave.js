// SYNTH WAVE · CDP8 dev/synth/wave.c and dev/cdp2k/{parstruct,tklib1}.c
(function () {
  const rates = [16000, 22050, 24000, 32000, 44100, 48000, 88200, 96000];
  const durationRange = [.04, 7200];
  const layouts = {Overlay: 'all', Stacked: 'separate', Groups: 'musical'};

  function importPreset(p, _ctx, current) {
    if (p?.process !== 'Wave' || p.version !== 1) return p;
    const old = Number.isInteger(p.mode) && p.states?.length === 4 && p.states[p.mode];
    if (!old?.fields) throw Error('Choose a Wave preset with four waveform states.');
    const {fields} = old, q = current(), beats = old.unit === 'beats';
    const bpm = old.bpm ?? 60, unit = beats ? 'b' : 's';
    const steps = beats ? [.125, 1 / 6, .25, 1 / 3, .5, 1, 4] : [.01, .05, .1, .25, .5, 1, 5];
    const oldGrid = old.grid * (beats ? bpm / 60 : 1);
    const grid = Number.isFinite(oldGrid) ? steps.reduce((a, b) => Math.abs(a - oldGrid) <= Math.abs(b - oldGrid) ? a : b) : q.automation.grid;
    function lane(field) {
      return {value: field.value, curve: field.kind !== 'Fixed', points: field.points,
        axis: field.axis ?? null, distribution: field.distribution ?? null};
    }
    return {...q, name: p.name, mode: p.mode + 1,
      parameters: {sr: fields.sr.value, chans: fields.chans.value, tabsize: fields['-t'].value, float: fields['-f'].value},
      automation: {...q.automation, duration: fields.dur.value, pitchRoll: fields.freq.kind === 'Monophonic roll',
        bpm, unit, grid, snap: !!old.timeSnap, pitchSnap: !!old.pitchSnap, sampling: old.sampling ?? 'adaptive',
        layout: layouts[old.layout] ?? 'musical', parameters: {freq: lane(fields.freq), amp: lane(fields['-a'])}}};
  }

  CDP.process({
    key: 'wave', program: 'synth', argv0: 'wave', title: 'WAVE', manual: 'wave',
    processId: 'cdp.synth.wave', input: 'none', engine: ['synth'],
    paths: {cdp: 'Time domain › SYNTH › WAVE', soundshaper: 'not yet verified', command: 'synth wave'},
    intro: 'Generate an oscillator tone with fixed values or draw frequency and amplitude over its duration.',
    modes: [{label: 'Sine'}, {label: 'Square'}, {label: 'Triangle'}, {label: 'Ramp (sawtooth)'}],
    modeLabel: 'Waveform (mode, 1–4)',
    params: [
      {id: 'sr', native: 'sr', type: 'choice', desc: 'Sample rate', optionValues: rates,
        options: rates.map(rate => rate.toLocaleString('en') + ' Hz'), rangeText: rates.join(', ') + ' Hz', init: 44100},
      {id: 'chans', native: 'chans', type: 'integer', desc: 'Output channels', range: [1, 16], init: 1, common: 'channels'},
      {id: 'freq', native: 'freq', type: 'curve', desc: 'Oscillator frequency', unit: 'Hz',
        range: [.1, 22000], init: 440, view: [110, 880], pitch: 'hz', glissando: true},
      {id: 'amp', native: 'amp', flag: '-a', type: 'curve', desc: 'Output amplitude', unit: 'linear',
        range: [0, 1], init: 1},
      {id: 'tabsize', native: 'tabsize', flag: '-t', type: 'integer', desc: 'Wavetable size', unit: 'samples',
        range: [256, 4096], init: 256, note: 'rounded down to a multiple of 4'},
      {id: 'float', flag: '-f', type: 'switch', desc: 'Output format', states: ['16-bit PCM', '32-bit float']}
    ],
    timeline: {native: 'dur', desc: 'Output duration', unit: 's', range: durationRange, init: 1, commonDuration: true},
    groups: {musical: {Pitch: ['freq'], Dynamics: ['amp']}},
    groupLabels: {musical: 'By musical role'},
    argv: ['sr', 'chans', '@duration', 'freq', 'amp', 'tabsize'],
    outputPath: (_mode, state) => state.float ? '-f/out.wav' : '/out.wav',
    rollLookupRate: ({state}) => state.sr / Math.round(.01 * state.sr),
    check: (state, {duration}) => {
      if (!rates.includes(state.sr)) return 'Choose a listed CDP sample rate.';
      if (duration < durationRange[0] || duration > durationRange[1]) return 'Output duration must be 0.04 to 7200 seconds.';
      return window.WAVE_FAULTS?.check(state, duration) || '';
    },
    importPreset,
    notes: [
      {id: 'WAVE-001', text: 'Sample count overflow. CDP stores the interleaved sample count in a signed 32-bit integer. Valid individual duration, rate and channel settings can exceed that count. The separate fault layer blocks those combinations.'},
      {id: 'WAVE-002', text: 'Help discrepancy. The bundled engine accepts the eight sample rates listed above. Mode 3 is triangle and mode 4 is a descending ramp. For float output, the engine reads -f as a prefix attached to the output filename.'},
      {id: 'WAVE-003', text: 'CDP reads both breakpoint tables at intervals of about 10 ms. Between lookups, it interpolates amplitude linearly and frequency geometrically. Monophonic roll changes take effect at the first lookup on or after the displayed boundary. The engine applies a 256-frame fade at each end and copies the signal to every output channel.'}
    ]
  });
})();
