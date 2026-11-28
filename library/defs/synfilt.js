(function () {
  const {number, integer, curve, pitch, duration, toggle, text, tableArg, rowsIn, process} = SYNTH_FIELDS;
  const rates = [44100, 48000, 88200, 96000];
  const lo = 69 + 12 * Math.log2(.1 / 440);
  // The package has no synfilt.wasm. Keep the native job portable and quote every authored value as data.
  CDP.modules.synfiltScript = function (ctx) {
    function renderJob() {
      const {argv, tables} = ctx.command();
      return {argv, tables, commandText: 'synfilt ' + argv.join(' '), message: {custom: 'synfiltScript', argv, tables}};
    }
    return {renderJob};
  };
  function worker(CUSTOM) {
    CUSTOM.synfiltScript = ({argv, tables}) => {
      const quoted = value => "'" + String(value).replaceAll("'", "'\"'\"'") + "'";
      const nativePath = value => value.replace(/^(-[A-Za-z])?\//, '$1');
      const commands = Object.entries(tables).map(([path, body]) => 'printf %s ' + quoted(body) + ' > ' + quoted(nativePath(path)));
      const script = [
        '#!/bin/sh', 'set -eu', 'base=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)',
        'if command -v synfilt >/dev/null 2>&1; then',
        '  synth_bin=$(command -v synfilt)',
        'elif [ -x "$HOME/cdpr8/_cdp/_cdprogs/synfilt" ]; then',
        '  synth_bin="$HOME/cdpr8/_cdp/_cdprogs/synfilt"',
        'else', '  echo "Install CDP SYNFILT and add it to PATH." >&2', '  exit 127', 'fi',
        'run=$(mktemp -d "$base/Synfilt-render.XXXXXX")', 'cd "$run"', ...commands,
        '"$synth_bin" ' + argv.map(nativePath).map(quoted).join(' '), 'printf "WAV: %s/out.wav\\n" "$run"', ''
      ].join('\n');
      return {outs: [{name: 'Synfilt-render.sh', bytes: new TextEncoder().encode(script)}]};
    };
  }
  const def = {
    intro: 'Filter white noise with a time-varying pitch or filter bank. Prepare a script and run it with sh and the desktop CDP SYNFILT executable.',
    engine: [], noCDP: true, workerCode: worker, textResult: true, renderLabel: 'Prepare native render',
    outputPath: () => '/out.wav', timeline: {...duration([.030001, 32767], .5),
      label: mode => mode === 1 ? 'Pitch data duration (data, greater than 0.03 s)' : 'Q editing span (seconds)' },
    modes: [{label: 'Single pitch'}, {label: 'Variable filter bank'}],
    params: [
      pitch('pitch', 'Filter pitch', [lo, 127], 60, 'MIDI', {native: 'data', modes: [1], alwaysFile: true, extendToDuration: true, view: [36, 84]}),
      SYNTH_SETTINGS.rateField('srate', rates),
      integer('chans', 'Output channels', [1, 2], 1, '', {common: 'channels'}),
      curve('Q', 'Filter Q', [.001, 10000], 15, '', {view: [1, 200]}),
      integer('hcnt', 'Harmonics', [1, 200], 1, ''),
      number('rolloff', 'Harmonic rolloff', [-96, 0], -6, 'dB'),
      integer('seed', 'Random seed', [0, 32767], 1, '', {common: 'seed'}),
      toggle('double', '-d', 'Double filtering'), toggle('overflow', '-o', 'Stop on overflow')
    ],
    modules: [
      text('bank', 'data', 'Filter bank', 'time in s, MIDI pitch and level pairs, constant number of bands',
        '0 60 1 67 .5\n.5 62 1 69 .5\n', {modes: [2]}),
      {use: 'synfiltQFault'},
      {use: 'synfiltScript'},
      {use: 'textResult', label: 'Native render script', name: 'Synfilt-render.sh', summary: () => 'Prepared · run the downloaded file with sh and CDP SYNFILT.'}
    ],
    argv: ['pitch', tableArg('bank'), 'sr', 'chans', 'Q', 'hcnt', 'rolloff', 'seed', 'double', 'overflow'],
    rollLookupRate: ({state}) => state.sr,
    check: (_s, ctx) => ctx.mode === 2 && rowsIn(ctx, 'bank').length < 2 ? 'Enter at least two filter-bank rows.' : '',
    convertLegacy(p, {fields}) {
      if (p.mode === 1 && fields.data?.points?.length) {
        p.automation.duration = Math.max(.030001, p.automation.duration, fields.data.points.at(-1)[0]);
      }
      return p;
    },
    notes: [{id: 'SYNFILT-001', text: 'The bundled cdp-wasm release has no SYNFILT engine. The editor exports a script with the native arguments and text data. The final pitch or bank row sets the nominal duration; CDP can write a filter tail after it.'},
      {id: 'SYNFILT-002', text: 'Some native builds print an EXPLODING TAIL warning whenever they take the tail-handling path. They apply gain reduction only when the measured tail exceeds the earlier peak.'},
      {id: 'SYNFILT-003', text: 'Native SYNFILT advances the Q curve during level analysis and starts the final filtering pass without rewinding it. The extra analysis pass and the tail lengths depend on the signal. The script writes the plain curve. When the last Q change is within the pitch or bank duration, the Q lane shows the final value expected during the render.'},
      {id: 'SYNFILT-004', text: 'SYNFILT converts the harmonic rolloff from dB to a gain factor twice. Each harmonic above the first is 0 to 1 dB louder than the one below it, whatever rolloff is set. RTX Synfilt applies the rolloff once.'},
      {id: 'SYNFILT-005', text: 'When the data fits in one 262144-sample buffer (5.94 s mono or 2.97 s stereo at 44.1 kHz), SYNFILT skips the 15 ms end fade, and the render starts with a gain ramp from 2 to 3 instead of a fade-in, because the fade value is not reset between passes.'},
      {id: 'SYNFILT-006', text: 'In the same one-buffer case SYNFILT can treat the whole file as filter tail and fade it from the start: 1 s of data at Q 2 gave 0.66 s of output, silent after about 0.1 s. Longer files are affected only in the last buffer. RTX Synfilt renders without these faults.'}]
  };
  // RTX Synfilt (defs/rtxsynfilt.js) loads before this file and changes the definition; the faithful page does not.
  process('Synfilt', 'synfilt', 'synfilt', window.SYNFILT_RTX ? window.SYNFILT_RTX(def) : def);
})();
