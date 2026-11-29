// ROOMVERB · rmverb [flags] infile outfile rmsize rgain mix fback absorb lpfreq trtime
(() => {
  const {number, switchField, early, fields, mix, lpfreq, command, check, sourceCheck} = REVERB_FIELDS;
  CDP.process({
    key: 'roomverb', program: 'rmverb', argv0: null, title: 'ROOMVERB', processId: 'cdp.reverb.roomverb',
    paths: {cdp: 'Time domain › REVERB › ROOMVERB', soundshaper: 'not yet verified', command: 'rmverb'},
    manual: 'roomverb', engine: ['rmverb'], standaloneEngine: 'rmverb', dataPanel: true,
    intro: 'Build a room tail through nested all-pass filters. Choose a room size and set the loop feedback and air-absorption cutoff independently.',
    plotsBesideTimeline: true,
    params: [
      {id: 'room', type: 'choice', label: 'Room size (rmsize, 1–3)', options: ['1 · Small', '2 · Medium', '3 · Large'], args: ['1', '2', '3'], init: 1},
      number('rgain', 'Dense reverb level', [0, 1], .5, {rangeText: 'above 0 to 1', common: 'gain'}), {...mix, rangeText: '0 to 1'},
      number('fback', 'Feedback', [0, 1], .3),
      number('absorb', 'Air absorption cutoff', [0, (_d, rate) => rate * .35], 0, {unit: 'Hz', rangeText: '0 = off, up to 70% of Nyquist'}),
      lpfreq(.35, '70%'),
      switchField('predelayOn', '-p', 'Override early reflection predelay'),
      number('predelay', 'Early reflection predelay', [0, Infinity], 0, {flag: '-p', unit: 'ms', rangeText: '0 ms or more', activeWhen: s => s.predelayOn}),
      switchField('double', '-d', 'Double internal low-pass damping'), ...fields
    ],
    modules: [early],
    argv: ['room', 'rgain', 'mix', 'fback', 'absorb', 'lpfreq', 'trtime', 'channels', 'double', '@module:early', 'float', 'lowcut', 'highcut', 'predelay'],
    transformCommand: command,
    sourceCheck,
    check: (s, c) => s.rgain <= 0 ? 'Dense reverb level (rgain) must be above 0.' : check(s, c),
    notes: [{id: 'ROOMVERB-001', text: 'The executable is rmverb. The CDP manual describes absorb as a 0–1 degree of damping. The engine uses a cutoff in Hz, requires rgain above 0 and accepts the full dry-mix range including 1. The page uses the executable’s ranges and offers its -d switch.'}]
  });
})();
