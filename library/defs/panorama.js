(() => {
  const file = '/lspk_positions.txt';
  CDP.process({
    key: 'panorama', program: 'panorama', argv0: 'panorama', engine: ['panorama'], title: 'PANORAMA',
    paths: {cdp: 'Time domain › MULTICHANNEL › PANORAMA', soundshaper: 'not yet verified', command: 'panorama panorama'},
    manual: 'panorama', dataPanel: true, textResult: true, resultTitle: 'Mixfile result',
    outputPath: () => '/out.mmx', outPattern: '^out\\.mmx$',
    intro: 'Places two or more mono sounds across a speaker layout and writes a CDP mixfile. This page shows the file and offers it for download. Mixing the sound waits for the mixfile editor.',
    modes: [{label: 'Equally spaced speakers'}, {label: 'Speaker positions from a text file'}],
    params: [
      {id: 'lspk_cnt', native: 'lspk_cnt', type: 'integer', desc: 'Speaker count', range: [3, 16], init: 8, modes: [1]},
      {id: 'lspk_aw', native: 'lspk_aw', type: 'number', desc: 'Speaker array width', unit: '°', range: [190, 360], rangeText: '190–360°', init: 360, modes: [1]},
      {id: 'sounds_aw', native: 'sounds_aw', type: 'number', desc: 'Sound placement width', unit: '°', range: [0, 360],
        rangeText: '0–360°, at most lspk_aw in mode 1', init: 360},
      {id: 'sounds_ao', native: 'sounds_ao', type: 'number', desc: 'Sound placement offset', unit: '°', range: [-180, 180],
        rangeText: '−180 to 180°, 0 at full array width in mode 1', init: 0},
      {id: 'config', native: 'config', type: 'integer', desc: 'Sounds per group', range: [1, 128], rangeText: '1–128, must divide the input count', init: 1},
      {id: 'rand', native: 'rand', flag: '-r', type: 'number', desc: 'Position randomisation', range: [0, 1], rangeText: '0–1, 0 with two inputs', init: 0},
      {id: 'speakerPair', flag: '-p', type: 'switch', desc: 'Place a speaker pair at the front', note: 'lspk_aw = 360°', modes: [1]},
      {id: 'soundPair', flag: '-q', type: 'switch', desc: 'Place a sound pair at the front', note: 'sounds_aw = 360° and config = 1'}
    ],
    argv: ['lspk_cnt', 'lspk_aw', '@module:speakerPositions', 'sounds_aw', 'sounds_ao', 'config', 'rand', 'speakerPair', 'soundPair'],
    modules: [
      {use: 'labelledSources', roles: ['First mono sound (infile)', 'Second mono sound (infile2)'], more: n => 'Mono sound (infile' + n + ')',
        min: 2, title: 'Input sounds (infile to infileN, at least two mono sounds)', check(list) {
          const index = list.findIndex(source => source.channels !== 1);
          return index < 0 ? '' : 'Sound ' + (index + 1) + ' must be mono.';
        }},
      {use: 'textFile', key: 'speakerPositions', file, modes: [2], loadFromPanel: true,
        label: 'Speaker positions (lspk_positions, 3–16 angles, 0–360° clockwise from front)', init: '0 90 180 270\n'},
      {use: 'textResult', label: 'CDP mixfile', name: 'panorama.mmx',
        summary: text => 'Rendered · ' + (text.trim().split('\n').length - 1) + ' inputs in the mixfile'}
    ],
    check(state, ctx) {
      if (ctx.mode === 1) {
        if (state.sounds_aw > state.lspk_aw) return 'Sound placement width (sounds_aw) must be at most speaker array width (lspk_aw).';
        if (state.sounds_aw === state.lspk_aw && state.sounds_ao !== 0) return 'Sound placement offset (sounds_ao) must be 0 when sounds_aw equals lspk_aw.';
      } else {
        const positions = MCHAN_REUSE.numbers(ctx.command().tables[file]);
        const out = positions.findIndex(p => p < 0 || p > 360);
        if (out >= 0) return 'CDP: “Angular position (' + positions[out].toFixed(6) + ') of loudspeaker ' + (out + 1) + ' out of range (0-360).”';
        if (positions.length < 3 || positions.length > 16) {
          return 'CDP: “Process only works with 3 or more (and no more than 16) loudspeakers. You have entered ' + positions.length + '”';
        }
        for (const [i, angle] of positions.entries()) {
          const close = positions.slice(0, i).find(p => Math.abs(p - angle) < 1);
          if (close !== undefined) return 'CDP: “Loudspeaker positions at ' + close.toFixed(6) + ' and ' + angle.toFixed(6) + ' are unrealisatically close”';
        }
        const left = Math.max(0, ...positions.filter(p => p > 180).map(p => 360 - p));
        const right = Math.max(0, ...positions.filter(p => p <= 180));
        if (left + right <= 180) return 'CDP: “Loudspeakers do not encircle the listening area.”';
        if (positions.includes(0) && positions.includes(360)) return 'Speaker angles 0° and 360° refer to the same position.';
      }
      const inputs = ctx.module('labelledSources').list().length;
      if (inputs % state.config !== 0) return 'CDP: “Sound configuration value is not a divisor of number of input files.”';
      if (inputs === 2 && state.rand > 0) return 'CDP: “No position randomisation possible with 2 inputs, and sound-spread < 360.”';
      return '';
    },
    readout: (_state, ctx) => {
      const sources = ctx.module('labelledSources').list();
      return sources[0] ? 'Mixfile names: ' + sources.map((f, i) => '/in' + (i ? i + 1 : '') + '.wav = ' + f.name).join(' · ') : '';
    },
    notes: [
      {id: 'PANORAMA-001', text: 'The usage describes a sound width at most the speaker array width and an offset only for a narrower spread. new/panorama.c accepts wider or offset placements. The page checks the documented limits in mode 1. Mode 2 has individual angles and no lspk_aw argument.'},
      {id: 'PANORAMA-002', text: 'new/panorama.c checks the integer slot for the double sounds_aw argument. With two inputs, cdp-wasm 0.7.0 rejects nonzero rand even at a 360° sound spread.'},
      {id: 'PANORAMA-003', text: 'new/panorama.c normalises 360° to 0° on its first pass, then reads 360° unchanged on its second. The page flags a file containing both endpoints because they name the same speaker.'},
      {text: 'The mixfile uses the staged names shown below the settings. Those aliases identify the original sources in input order.'}
    ]
  });
})();
