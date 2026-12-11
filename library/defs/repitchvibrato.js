(() => {
  const R = REPITCH;
  R.contour('vibrato', {
    intro: 'Add vibrato to a pitch trace. The frequency sets the rate and the range sets the largest deviation from the input pitch. Render to see and hear the result.',
    params: [
      {id: 'vibfreq', native: 'vibfreq', type: 'curve', desc: 'Vibrato frequency', unit: 'Hz',
        range: [0, (...args) => 1000 / R.frameMs(...args)], rangeText: '0 Hz to the number of analysis windows per second',
        init: 8, view: [0, 20]},
      {id: 'vibrange', native: 'vibrange', type: 'curve', desc: 'Vibrato depth', unit: 'semitones',
        range: [0, 96], init: 0.333333, view: [0, 4]}
    ],
    groups: {musical: {'Vibrato rate and depth': ['vibfreq', 'vibrange']}},
    argv: ['vibfreq', 'vibrange']
  });
})();
