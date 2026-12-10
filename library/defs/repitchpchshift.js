(() => {
  REPITCH.contour('pchshift', {
    modes: undefined, timeline: undefined, dataPanel: false,
    intro: 'Transpose every pitched window by a fixed interval. Drag the pitch trace up or down, or enter the interval in semitones.',
    params: [
      {id: 'transposition', native: 'transposition', type: 'number', desc: 'Pitch shift', unit: 'semitones',
        range: REPITCH.shiftRange, init: 0}
    ],
    argv: ['transposition']
  }, {shiftField: 'transposition', help: 'Drag vertically to set the shift. Blue: the selected displacement. Gold: the rendered pitch file.'});
})();
