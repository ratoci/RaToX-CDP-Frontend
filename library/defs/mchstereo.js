(() => {
  const file = '/ochandata.txt';

  // Routing stays with the sound when the Labelled sources module changes its order.
  CDP.modules.mchstereoRouting = ctx => {
    const {el} = CDP.util;
    const sources = () => ctx.module('labelledSources').list();
    const maximum = () => ctx.state.ochans;
    let routing = new WeakMap(), pending = [], rows = [], panel;

    // Output position of each loaded sound. The position stays with its sound when the order changes.
    function positions() {
      return sources().map((source, i) => {
        const initial = i in pending ? pending[i] : 1;
        if (!source) return initial;
        if (!routing.has(source.bytes)) {
          routing.set(source.bytes, initial);
          delete pending[i];
        }
        return routing.get(source.bytes);
      });
    }

    function update() {
      const current = sources();
      const values = positions();
      if (rows.length !== current.length || rows.some((row, i) => row.bytes !== current[i]?.bytes)) {
        rows = current.map((source, i) => {
          const caption = el('span');
          const input = el('input', {id: 'ochandata-' + (i + 1), type: 'number', min: 1, step: 1});
          // Stores the typed position for this sound.
          input.oninput = () => {
            const value = input.value === '' ? null : input.valueAsNumber;
            if (source) routing.set(source.bytes, value);
            else pending[i] = value;
            ctx.markChanged();
            ctx.update();
          };
          return {bytes: source?.bytes, caption, input, label: el('label', {}, caption, input), source};
        });
        panel.replaceChildren(...rows.map(row => row.label));
      }
      rows.forEach(({caption, input, source}, i) => {
        caption.textContent = 'Sound ' + (i + 1) + (source ? ' · ' + source.name : '') + ' (ochandata, 1–' + maximum() + ') ';
        input.max = maximum();
        if (document.activeElement !== input) input.value = values[i] ?? '';
      });
    }

    // Checks that every sound has an existing output channel.
    function assignmentProblem(values) {
      if (values.some(value => !Number.isInteger(value))) return 'Enter a whole output channel for each sound (ochandata).';
      const bad = values.find(value => value < 1 || value > maximum());
      return bad === undefined ? '' : 'Output channel ' + bad + ' is outside 1–' + maximum() + ' (ochandata).';
    }

    return {
      mount(holder) {
        panel = el('div', {class: 'controls'});
        holder.append(el('div', {}, el('h3', {text: 'Output channel for each sound'}), panel));
      },
      update,
      problem: () => assignmentProblem(positions()),
      argument(tables) {
        tables[file] = positions().join('\n') + '\n';
        return file;
      },
      loadText(name, text) {
        if (name !== file) return;
        const tokens = text.split(/\r?\n/).map(row => row.trim()).filter(row => row && !row.startsWith(';')).flatMap(row => row.split(/\s+/));
        if (!tokens.length) throw Error('CDP: “No data in file ' + file + '”');
        if (tokens.length !== sources().length) throw Error('CDP: “' + sources().length + ' infiles, but ' + tokens.length + ' output assignments in file ' + file + '.”');
        const values = tokens.map(token => {
          const number = Number(token);
          if (!Number.isFinite(number)) throw Error('CDP: “Problem reading Value: file ' + file + '”');
          return Math.round(number);
        });
        const issue = assignmentProblem(values);
        if (issue) throw Error(issue);
        routing = new WeakMap();
        pending = values;
        return values.length + ' output assignments';
      },
      save: () => ({ochandata: positions()}),
      restore(preset) {
        if (!Array.isArray(preset.ochandata) || preset.ochandata.some(value => value !== null && !Number.isInteger(value))) throw Error('Invalid ochandata preset.');
        routing = new WeakMap();
        pending = [...preset.ochandata];
      }
    };
  };

  CDP.process({
    key: 'mchstereo', program: 'mchstereo', argv0: 'mchstereo', engine: ['mchstereo'], title: 'MCHSTEREO',
    paths: {cdp: 'Time domain › MULTICHANNEL › MCHSTEREO', command: 'mchstereo mchstereo'},
    manual: 'mchstereo',
    intro: 'Places each stereo sound around an output channel. With the half-channel shift on, the left signal goes to the chosen channel and the right goes to the next channel, wrapping to channel 1.',
    dataPanel: 'editor',
    params: [
      {id: 'ochans', native: 'ochans', common: 'channels', type: 'integer', desc: 'Output channels', range: [2, 16], rangeText: '2–16', init: 8},
      {id: 'pregain', native: 'pregain', common: 'gain', type: 'number', desc: 'Input gain', range: [0, 1], rangeText: 'above 0 to 1', init: .5},
      {id: 'shift', flag: '-s', type: 'switch', desc: 'Shift each stereo image half a channel to the right (-s, on or off)'}
    ],
    argv: ['@module:mchstereoRouting', 'ochans', 'pregain', 'shift'],
    modules: [
      {use: 'labelledSources', roles: ['First stereo sound (infil1)'], more: n => 'Stereo sound (infil' + n + ')',
        min: 1, check(list) {
          const bad = list.findIndex(source => source.channels !== 2);
          const path = bad === 0 ? '/in.wav' : '/in' + (bad + 1) + '.wav';
          return bad < 0 ? '' : 'Sound ' + (bad + 1) + ' (' + path + ') must be stereo.';
        }},
      {use: 'mchstereoRouting'},
      {use: 'multichannelMonitor'}
    ],
    check: state => state.pregain === 0 ? 'CDP: “Pregain value of zero will produce a silent output file.”' : '',
    notes: [
      {id: 'MCHSTEREO-001', text: 'For one input, an inline channel number takes a different path in standalone/mchstereo.c and is shifted one channel compared with the same number in a file. This page writes ochandata as a file for every input count.'},
      {id: 'MCHSTEREO-002', text: 'The native check can admit an assignment one above ochans because it compares a zero-based index with the channel count. The routing rows use the documented range 1 to ochans (standalone/mchstereo.c).'}
    ]
  });
})();
