(() => {
  const R = REPITCH;
  const {el, $} = CDP.util;
  const changes = ['Range', 'Contour', 'Both'];
  const outputs = R.outputModes.map(m => m.label);
  // Keep the shared mode field and preset numbering. Group its six options by what changes.
  CDP.modules.exagModes = () => ({
    update() {
      const mode = $('mode');
      if (mode.options.length !== 6 || mode.querySelector('optgroup')) return;
      const options = [...mode.options], value = mode.value;
      changes.forEach((change, i) => {
        const group = el('optgroup', {label: change});
        for (const [j, output] of outputs.entries()) {
          const option = options[i * 2 + j];
          option.textContent = output;
          group.append(option);
        }
        mode.append(group);
      });
      mode.value = value;
    }
  });
  R.contour('exag', {
    modes: changes.flatMap(change => outputs.map(output => ({label: change + ' · ' + output}))),
    modeLabel: 'Change and output',
    isTransposition: mode => mode % 2 === 0,
    intro: 'Stretch or compress intervals around a mean pitch, reshape the contour, or do both.',
    params: [
      {id: 'meanpch', native: 'meanpch', type: 'curve', desc: 'Mean pitch', unit: 'MIDI', range: R.midiRange,
        init: 60, view: [36, 84], pitch: 'midi', glissando: true, rollTransitions: true},
      {id: 'range', native: 'range', type: 'curve', desc: 'Interval multiplier', unit: '×', range: [0, 128], init: 1,
        view: [0, 4], modes: [1, 2, 5, 6]},
      {id: 'contour', native: 'contour', type: 'curve', desc: 'Contour exponent', range: [0, 1], init: 0.5,
        modes: [3, 4, 5, 6]}
    ],
    groups: {musical: {'Pitch and interval range': ['meanpch', 'range'], Contour: ['contour']}},
    argv: ['meanpch', 'range', 'contour'],
    modules: [{use: 'exagModes'}],
    notes: [{id: 'REPITCH-006', text: 'Engine. EXAG reads breakpoints on a clock that advances only on pitched windows. Silence and unpitched windows remain in the file but pause the automation. On a continuous pitched source this is the source clock.'}]
  }, {mean: 'meanpch', help: 'Grey: input pitch trace. Blue: mean pitch. Gold: rendered result.'});
})();
