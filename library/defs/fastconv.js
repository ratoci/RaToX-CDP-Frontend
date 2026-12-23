// FASTCONV · fastconv [-aX] [-f] infile impulsefile outfile [dry]
(() => {
  const {el, parseWave} = CDP.util;
  // Secondary audio asset. The source player's WAV remains the signal being convolved.
  CDP.modules.convolutionImpulse = ctx => {
    let impulse = null, status, loadSequence = 0;
    const waveMode = () => ctx.state.impulseType === 0;
    return {
      mount(holder) {
        status = el('span', {role: 'status', text: 'Choose the impulse response WAV.'});
        const picker = el('input', {id: 'impulseWav', type: 'file', accept: '.wav,.wave,audio/wav', 'aria-label': 'Load impulse response WAV'});
        // Loads the impulse response. A newer choice cancels an older one that is still loading.
        picker.onchange = async () => {
          const file = picker.files[0], request = ++loadSequence;
          picker.value = '';
          if (!file) return;
          try {
            const bytes = new Uint8Array(await file.arrayBuffer()), wave = parseWave(bytes);
            if (request !== loadSequence) return;
            impulse = {bytes, rate: wave.rate, channels: wave.channels};
            status.textContent = file.name + ' · ' + wave.channels + ' ch · ' + wave.rate + ' Hz';
            ctx.markChanged(); ctx.update();
          } catch (error) {
            if (request === loadSequence) status.textContent = error.message;
          }
        };
        holder.append(el('div', {id: 'convolutionImpulse', class: 'controls'},
          el('label', {class: 'button'}, 'Load impulse response WAV', picker), status));
      },
      update() { document.getElementById('convolutionImpulse').hidden = !waveMode(); },
      inputFiles() {
        const inputs = ctx.source ? {'/in.wav': ctx.source.bytes} : {};
        if (waveMode() && impulse) inputs['/ir.wav'] = impulse.bytes;
        return inputs;
      },
      problem() {
        if (!waveMode()) return FASTCONV_FAULTS.check(ctx.command().tables['/ir.txt']);
        if (!impulse) return 'Load the impulse response WAV.';
        const source = ctx.source;
        if (source.rate !== impulse.rate) return 'The source and impulse response must share a sample rate.';
        if (source.channels !== impulse.channels && source.channels !== 1 && impulse.channels !== 1) {
          return 'Use matching channel counts, a mono source, or a mono impulse response.';
        }
        return '';
      }
    };
  };
  CDP.process({
    key: 'fastconv', program: 'fastconv', argv0: null, title: 'FASTCONV', processId: 'cdp.reverb.fastconv',
    paths: {cdp: 'Time domain › REVERB › FASTCONV', command: 'fastconv'}, manual: 'fastconv',
    engine: ['fastconv'], standaloneEngine: 'fastconv', dataPanel: true, plotsBesideTimeline: true,
    intro: 'Convolve the source with a WAV response or a mono text impulse. Mix the convolved signal with the original using CDP’s constant-power dry balance.',
    params: [
      {id: 'impulseType', type: 'choice', label: 'Impulse response (impulsefile, WAV or mono TXT)', options: ['WAV impulse response', 'Text coefficients'], args: ['', ''], init: 0},
      {id: 'dry', native: 'dry', type: 'number', desc: 'Dry proportion', range: [0, 1], init: 0},
      {id: 'gain', native: 'scalefac', flag: '-a', type: 'number', desc: 'Output scaling', range: [0, Infinity], rangeText: 'above 0', init: 1, common: 'gain'},
      {id: 'float', flag: '-f', type: 'switch', desc: 'Floating-point output', init: true}
    ],
    modules: [{use: 'convolutionImpulse'}, {use: 'textFile', key: 'impulse', file: '/ir.txt',
      label: 'Impulse response (impulsefile, one finite coefficient per line, typically −1 to 1)',
      init: '1\n0\n-0.35\n0\n0.18\n0\n0.06\n', activeWhen: s => s.impulseType === 1, loadFromPanel: true}],
    argv: ['@module:impulse', '@out', 'dry', 'gain', 'float'],
    transformCommand(cmd, {state}) {
      const flags = cmd.argv.splice(-(state.float ? 2 : 1));
      cmd.argv.unshift(...flags);
      return cmd;
    },
    check: s => s.gain <= 0 ? 'Output scaling (-a) must be above 0.' : '',
    notes: FASTCONV_FAULTS.notes
  });
})();
