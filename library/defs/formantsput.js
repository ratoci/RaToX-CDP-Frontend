(() => {
  const S = SPECTRAL, F = FORMANTS;
  const {el} = CDP.util;
  CDP.modules.formantReference = ctx => {
    let envelope, revision = 0;
    return {
      mountSource(holder) {
        const picker = el('input', {id: 'formantReference', type: 'file', accept: F.source.accept});
        const status = el('span', {role: 'status'});
        holder.append(el('div', {class: 'controls'},
          el('label', {for: picker.id}, 'Envelope (fmntfile, binary FORMANTS GET file)'), picker, status));
        picker.onchange = async () => {
          const file = picker.files[0], request = ++revision;
          if (!file) return;
          picker.value = '';
          try {
            const next = F.source.parse(new Uint8Array(await file.arrayBuffer()));
            if (request !== revision) return;
            envelope = next;
            status.textContent = file.name + ' · ' + F.source.summary(next);
            ctx.markChanged();
            ctx.update();
          } catch (error) {
            if (request === revision) status.textContent = error.message;
          }
        };
      },
      earlyProblem() {
        if (!envelope) return 'Load a binary formant file from FORMANTS GET.';
        const analysis = ctx.source;
        if (envelope.rate !== analysis.rate) return 'CDP: “Incompatible original-sample-rate in input file /in2.for.”';
        if (envelope.rate / envelope.hop !== analysis.frameRate) return 'CDP: “Incompatible analysis-sample-rate in input file /in2.for.”';
        if (envelope.window !== analysis.window) return 'CDP: “Incompatible analysis-window-length in input file /in2.for.”';
        return '';
      },
      inputFiles() {
        if (!ctx.source) return {};
        const inputs = {[CDP.analysisSource.path(ctx.source)]: ctx.source.bytes};
        if (envelope) inputs['/in2.for'] = envelope.bytes;
        return inputs;
      }
    };
  };
  const result = S.result('Analysis with applied formants');
  S.process('FORMANTS', 'formantsput', 'formants', 'put', {
    ...result,
    intro: 'Apply the evolving envelope of a binary FORMANTS GET file to the loaded analysis.',
    modes: S.modes('Replace the source envelope', 'Impose on the source envelope'),
    params: [S.toggle('quick', '-i', 'Quick formant search'), ...F.limits(40)],
    argv: ['quick', ...F.limitArgs],
    check: state => state.hif <= state.lof ? 'CDP: “Frequency limits incompatible.” Set hif above lof.' : '',
    modules: [...result.modules, {use: 'formantReference'}],
    notes: [{id: 'FORMANTS-003', text: 'The engine accepts -i in both modes. Quick search is used when CDP extracts the source envelope for replacement in mode 1.'}]
  });
})();
