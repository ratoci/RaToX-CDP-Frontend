(() => {
  const reorient = '/reorient.txt', chaninfo = '/chaninfo.txt';
  const channel = text => /^\s*\d+\s*$/.test(text) ? text.trim() : null;
  const words = text => text.split(/\r?\n/).map(row => row.trim()).filter(row => row && !row.startsWith(';')).flatMap(row => row.split(/\s+/));
  const readChannel = token => {
    const value = Number(token);
    return Number.isFinite(value) ? (value < 0 ? -Math.round(-value) : Math.round(value)) : NaN;
  };
  function checkChannels(text, file, count, permutation) {
    const tokens = words(text);
    if (!tokens.length) return 'CDP: “No data in file ' + file + '”';
    if (permutation && tokens.length !== count) return 'CDP: “Reorient data in file ' + file + ' is in incorrect format.”';
    const values = tokens.map(readChannel);
    if (values.some(Number.isNaN)) return 'CDP: “Problem reading Value: file ' + file + '”';
    const invalid = values.find(v => v < 1 || v > count);
    if (invalid !== undefined) return 'CDP: “Invalid channel number (' + invalid + ') in file ' + file + '”';
    const duplicate = values.find((v, i) => values.indexOf(v) !== i);
    if (duplicate !== undefined) return permutation ? 'CDP: “Duplicated Channel (' + duplicate + ') in reorientation data”' :
      'CDP: “repeated channel (' + duplicate + ') in channel edit data”';
    return '';
  }

  CDP.process({
    key: 'frameshift', program: 'frame', argv0: 'shift', engine: ['frame'], title: 'FRAME SHIFT',
    paths: {cdp: 'Time domain › MULTICHANNEL › FRAME SHIFT', soundshaper: 'not yet verified', command: 'frame shift'},
    manual: 'frameshift', dataPanel: true, firstMode: 3, onlyModes: [3, 4, 5, 6, 7, 8], showUnavailableModes: true,
    intro: 'Reassign or mirror channels, convert between numbering conventions, swap a pair or change the gain of selected channels. The output keeps the source channel count.',
    modes: [
      {label: 'Rotate the frame (later)'}, {label: 'Rotate odd and even channels independently (later)'},
      {label: 'Reassign channels'}, {label: 'Mirror the frame'}, {label: 'Convert ring and bilateral numbering'},
      {label: 'Swap two channels'}, {label: 'Apply gain to selected channels'}, {label: 'Convert ring and BEAST numbering'}
    ],
    timeline: {sourceClock: true},
    params: [
      {id: 'mirrorplane', native: 'mirrorplane', type: 'number', desc: 'Mirror position', range: [0, 16.5], init: 1,
        rangeText: 'integers or half-integers, 0 to input channel count + 0.5, maximum 16.5', modes: [4]},
      {id: 'reverse', flag: '-b', type: 'switch', desc: 'Numbering conversion', states: ['ring to bilateral', 'bilateral to ring'], modes: [5]},
      {id: 'swapA', native: 'swapA', type: 'integer', desc: 'First channel to swap', range: [1, 16], rangeText: '1–16 within the input channels', init: 1, modes: [6]},
      {id: 'swapB', native: 'swapB', type: 'integer', desc: 'Second channel to swap', range: [1, 16], rangeText: '1–16 within the input channels', init: 2, modes: [6]},
      {id: 'gain', native: 'gain', type: 'curve', desc: 'Gain on selected channels', range: [0, 1], init: 0, modes: [7]},
      {id: 'reverseBeast', flag: '-b', type: 'switch', desc: 'BEAST numbering conversion', states: ['ring to BEAST', 'BEAST to ring'], modes: [8]}
    ],
    argv: ['@module:reorient', 'mirrorplane', 'reverse', 'swapA', 'swapB', '@module:chaninfo', 'gain', 'reverseBeast'],
    modules: [
      {use: 'textFile', key: 'reorient', file: reorient, modes: [3], loadFromPanel: true,
        label: 'New position for each input channel (reorient, 1 to input channel count, each once)', init: ''},
      {use: 'textFile', key: 'chaninfo', file: chaninfo, modes: [7], loadFromPanel: true, inline: channel,
        label: 'Channels to change (chaninfo, 1 to input channel count, one channel or a list of distinct channels)', init: '1'},
      {use: 'multichannelMonitor'}
    ],
    sourceCheck: (_state, ctx) => ctx.source.channels < 2 ? 'CDP: “File /in.wav is not of correct type (must be multichannel)”' : '',
    check(state, ctx) {
      const count = ctx.source.channels;
      if (ctx.mode === 3) return checkChannels(ctx.command().tables[reorient], reorient, count, true);
      if (ctx.mode === 4) {
        const whole = Math.floor(state.mirrorplane), fraction = state.mirrorplane - whole;
        if (whole > count) return 'CDP: “Mirrorplane (' + state.mirrorplane.toFixed(1) + ') not compatible with channel count (' + count + ')”';
        if (fraction !== 0 && Math.abs(fraction - .5) > .000002) return 'CDP: “Mirrorplane value must an be integers or a half-integer (e.g. 1.5, 3.5)”';
      }
      if (ctx.mode === 6) {
        const invalid = [state.swapA, state.swapB].find(ch => ch > count);
        if (invalid !== undefined) return 'CDP: “Channel ' + invalid + ' does not exist in input file.”';
        if (state.swapA === state.swapB) return 'CDP: “Can\'t swap channel ' + state.swapA + ' with itself”';
      }
      if (ctx.mode === 7) {
        const cmd = ctx.command();
        if (chaninfo in cmd.tables) return checkChannels(cmd.tables[chaninfo], chaninfo, count, false);
        const position = Number(cmd.argv[4]);
        if (position < 1 || position > count) return 'CDP: “No such channel (' + position + ') in the input file.”';
      }
      return '';
    },
    notes: [
      {id: 'FRAME-001', text: 'Mode 3 reads reorient from a file and rejects an inline list. The page stages the permutation in reorient.txt (read_the_special_data() in standalone/frame.c).'},
      {id: 'FRAME-002', text: 'The usage describes mirror planes at a numbered speaker or between speakers. The parser also accepts 0. The calculation in standalone/frame.c treats 0 and 0.5 as the boundary between the last channel and channel 1, like N.5.'}
    ]
  });
})();
