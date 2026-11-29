// SNDINFO PROPS · definition for cdp-lib
// CDP: sndinfo props infile. CDP prints the header properties of the file.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfoprops', ...SNDINFO_CMD('sndinfo', 'props'), title: 'SNDINFO PROPS', processId: 'cdp.sndinfo.props',
    paths: N.paths('PROPS', 'sndinfo props'), manual: 'sndinfoprops', textResult: true, renderLabel: 'Show the properties',
    params: [],
    intro: 'Reports the properties of a sound file: sample count, type, sample rate, channels, sample format and the peak chunk if present.',
    modules: N.printed('props.txt', t => { const r = N.grab(/sample rate:\s*\.*\s*(\d+)/i, t), ch = N.grab(/channels:\s*\.*\s*(\d+)/i, t); return r ? r + ' Hz, ' + ch + ' ch' : ''; }),
    argv: ['@out'], outputPath: () => ''
  });
})();
