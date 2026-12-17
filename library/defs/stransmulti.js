(() => {
  CDP.process({
    key: 'stransmulti', program: 'strans', argv0: 'multi', engine: ['strans'], title: 'STRANS MULTI',
    paths: {cdp: 'Time domain › MULTICHANNEL › STRANS MULTI', soundshaper: 'not yet verified', command: 'strans multi'},
    manual: 'stransmulti',
    intro: 'Changes speed and pitch together across the input channels. Choose a speed ratio, a semitone shift, an acceleration or vibrato.',
    dataPanel: true, timeline: {sourceClock: true}, refreshInitials: true, output: '-f',
    modes: [{label: 'Speed ratio'}, {label: 'Transposition in semitones'}, {label: 'Accelerate or decelerate'}, {label: 'Vibrato'}],
    params: [
      {id: 'speed', native: 'speed', type: 'curve', desc: 'Speed ratio', range: [.00383, 256], rangeText: '0.00383–256, 1 = unchanged', init: 1, view: [.25, 4], pitch: 'ratio', snapInit: 0, glissando: true, rollTransitions: true, modes: [1]},
      {id: 'semit', native: 'semitone-transpos', type: 'curve', desc: 'Transposition', unit: 'semitones', range: [-96, 96], rangeText: '−96 to 96 semitones', init: 0, view: [-24, 24], pitch: 'st', glissando: true, rollTransitions: true, modes: [2]},
      {id: 'outtimes', flag: '-o', type: 'switch', desc: 'Read the breakpoint times as output times (-o, off = input times)', modes: [1, 2]},
      {id: 'accel', native: 'accel', type: 'number', desc: 'Speed reached at goaltime', range: [.0001, 1000], rangeText: '0.0001–1000', init: 1, modes: [3]},
      {id: 'goaltime', native: 'goaltime', type: 'number', desc: 'Time at which accel is reached', unit: 's', range: [.01, d => d], rangeText: '0.01 s to source duration', init: d => Math.min(1, d), modes: [3]},
      {id: 'starttime', native: 'starttime', flag: '-s', type: 'number', desc: 'Time at which the change begins', unit: 's', range: [0, d => d - .01], rangeText: '0 to source duration − 0.01 s', init: 0, modes: [3]},
      {id: 'vibfrq', native: 'vibfrq', type: 'curve', desc: 'Vibrato rate', unit: 'Hz', range: [0, 120], rangeText: '0–120 Hz', init: 12, view: [0, 24], modes: [4]},
      {id: 'vibdepth', native: 'vibdepth', type: 'curve', desc: 'Vibrato depth', unit: 'semitones', range: [0, 96], rangeText: '0–96 semitones', init: .667, view: [0, 2], modes: [4]}
    ],
    argv: ['speed', 'semit', 'outtimes', 'accel', 'goaltime', 'starttime', 'vibfrq', 'vibdepth'],
    modules: [{use: 'transposeCurve', ratio: 'speed', semitones: 'semit', pairs: [[1, 2]]}, {use: 'multichannelMonitor'}],
    check(state, ctx) {
      if (ctx.mode !== 3) return '';
      const duration = state.goaltime - state.starttime;
      return duration < .01 ? 'CDP: “time for acceleration (' + duration.toFixed(6) + ') must be greater than  0.010secs”' : '';
    },
    errorHint: (_state, _ctx, message) => message.includes('Inconsistent input times') ? ' · STRANSMULTI-001: Space breakpoint timepoints at least one sample frame apart.' : '',
    notes: [
      {id: 'STRANSMULTI-001', text: 'Like SPEED-002, CDP rounds breakpoint timepoints to sample frames and can stop with “Inconsistent input times” when two fall on the same frame (timevents() in standalone/strans_multi.c). The shared Monophonic roll spaces its generated timepoints at least two frames apart.'}
    ]
  });
})();
