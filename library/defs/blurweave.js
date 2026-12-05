(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'blurweave', 'blur', 'weave', {
    ...S.result('BlurWeave analysis'),
    intro: "Repeat a sequence of forward and backward steps through analysis frames.",
    params: [],
    argv: ['@module:weavfile'],
    modules: [...S.result('').modules.map(m => ({...m, label: () => 'Rendered analysis'})),
      S.textFile('weavfile', 'Frame steps (weavfile, signed integer offsets, ending after the start)', "2 -1 2\n", (text, ctx) => {
        const steps = text.trim().split(/\s+/), limit = ctx.source.frames;
        if (!steps.every(s => /^-?\d+$/.test(s) && Number.isSafeInteger(Number(s)) && Math.abs(Number(s)) < limit))
          return 'Enter integer steps smaller than the source in frames.';
        let position = 0;
        for (const step of steps) {
          position += Number(step);
          if (position < 0) return 'The weave cannot step before its start.';
        }
        return position > 0 ? '' : 'The weave must end after its start.';
      })], dataPanel: true
  });
})();
