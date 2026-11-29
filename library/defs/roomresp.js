// ROOMRESP · rmresp [-aMAXAMP] [-rRES] out.txt liveness nrefs roomL roomW roomH sourceL sourceW sourceH listenerL listenerW listenerH
(() => {
  const dimensions = [['L', 'length'], ['W', 'width'], ['H', 'height']];
  const groups = [['room', 'Room', [8, 6, 3]], ['source', 'Source', [2, 2, 1]], ['listener', 'Listener', [5, 4, 1.5]]];
  const coords = groups.flatMap(([id, label, values]) => dimensions.map(([axis, length], i) => ({
    id: id + axis, native: id + axis, desc: label + ' ' + length, type: 'number', unit: 'm', range: [0, Infinity], init: values[i],
    rangeText: id === 'room' ? 'above 0 m' : (id === 'source' && axis === 'L' ? 'above 0' : '0') + ' to room ' + length + ' in m'
  })));
  CDP.process({
    key: 'roomresp', program: 'rmresp', argv0: null, title: 'ROOMRESP', processId: 'cdp.reverb.roomresp',
    paths: {cdp: 'Time domain › REVERB › ROOMRESP', soundshaper: 'not yet verified', command: 'rmresp'}, manual: 'roomresp',
    engine: ['rmresp'], standaloneEngine: 'rmresp', input: 'none', dataPanel: true,
    intro: 'Calculate early reflections from the room dimensions, source position and listening position. Download the time and amplitude pairs for REVERB, ROOMVERB or TAPDELAY.',
    outputPath: () => '/out.txt', outPattern: '^out\\.txt$', textResult: true,
    params: [
      {id: 'liveness', native: 'liveness', type: 'number', desc: 'Surface reflectivity', range: [0, 1], rangeText: 'above 0 to 1', init: .95},
      {id: 'nrefs', native: 'nrefs', type: 'integer', desc: 'Reflections per surface', range: [1, Infinity], rangeText: '1 or more', init: 2},
      ...coords,
      {id: 'peak', native: 'maxamp', flag: '-a', type: 'number', desc: 'Normalisation peak', range: [0, 1], rangeText: 'above 0 to 1', init: 1, common: 'gain'},
      {id: 'resolution', native: 'res', flag: '-r', type: 'number', desc: 'Requested tap resolution', unit: 'ms', range: [.1, 2], init: .1}
    ],
    modules: [{use: 'textResult', name: 'roomresp.txt', label: 'Early reflections written by CDP'}],
    argv: ['liveness', 'nrefs', ...coords.map(c => c.id), 'peak', 'resolution'],
    transformCommand(cmd) {
      cmd.argv.unshift(...cmd.argv.splice(-2));
      return cmd;
    },
    check(s) {
      if (s.liveness <= 0) return 'Surface reflectivity (liveness) must be above 0.';
      if (s.peak <= 0) return 'Normalisation peak (-a) must be above 0.';
      if (s.sourceL <= 0) return 'Source length coordinate (sourceL) must be above 0 m.';
      for (const [axis, label] of dimensions) {
        const extent = s['room' + axis];
        if (extent <= 0) return 'Room ' + label + ' must be above 0 m.';
        if (s['source' + axis] > extent || s['listener' + axis] > extent) return 'Place the source and listener inside the room along its ' + label + '.';
      }
      return ROOMRESP_FAULTS.check(s);
    },
    readout(s) {
      const positions = ((2 * s.nrefs + 1) ** 3).toLocaleString() + ' image positions before filtering and combining reflections';
      const warning = s.nrefs > 50 ? ' Warning: Large nrefs values can use gigabytes of browser memory.' : '';
      return positions + '.' + warning;
    },
    notes: ROOMRESP_FAULTS.notes
  });
})();
