const {envelope, shape, automation} = require('./envel-fixtures.cjs');
const names = [
  'Normalise', 'Reverse', 'Exaggerate', 'Attenuate', 'Lift', 'Time stretch', 'Flatten', 'Gate',
  'Invert', 'Limit', 'Corrugate', 'Expand', 'Trigger', 'Ceiling', 'Duck', 'Count peaks'
];
const settings = [
  [], [], ['2'], ['0.5'], ['0.1'], ['1.4'], ['4'], ['0.15', '0'], ['0.15', '0.45'], ['0.7', '0.4'],
  ['2', '4'], ['0.15', '0.4', '0'], ['0.15', '0.15', '80'], [], ['0.15', '0.4'], ['4']
];
module.exports = kind => {
  const sound = kind === 'warp', binary = kind === 'reshape', text = kind === 'replot';
  const input = sound ? '/in.wav' : binary ? '/in.evl' : '/shape.txt';
  const out = sound ? '-f/out.wav' : binary ? '/out.evl' : '/out.txt';
  const modeList = names.map((name, i) => {
    const mode = i + 1;
    const sc = {
      name: 'mode ' + mode + ' · ' + name, mode,
      ...(text ? {automation: {shape: automation(shape)}, parameters: {reduce: 0}} : {}),
      argv: [kind, String(mode), input, out, ...(mode === 13 ? ['/ramp.txt'] : []),
        ...(binary ? [] : ['20']), ...settings[i], ...(text ? ['-d0'] : [])]
    };
    if (mode === 16) {
      sc.peakCount = sound ? 4 : 2;
      sc.nativeMessage = binary ? "Can't write to output soundfile" : text ? 'fput_brk(): Problem writing brkpnt' : undefined;
    }
    return sc;
  });
  modeList.push({name: 'attenuation from a breakpoint file', mode: 4,
    automation: {attenuation: automation([[0, .8], [1, .35]]), ...(text ? {shape: automation(shape)} : {})},
    argv: [kind, '4', input, out, ...(binary ? [] : ['20']), '/attenuation.txt', ...(text ? ['-d0.0002'] : [])]});
  return {
    program: 'envel', wav: 'gaps.wav', generator: !sound, ...(binary ? {assets: [envelope]} : {}), dataPanel: true,
    textModes: text ? names.slice(0, 15).map((_, i) => i + 1) : [],
    binaryModes: binary ? names.slice(0, 15).map((_, i) => i + 1) : [],
    list: modeList
  };
};
