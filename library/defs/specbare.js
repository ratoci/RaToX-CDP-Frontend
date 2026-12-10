(() => {
  const S = SPECTRAL;
  // BARE reads native GETPITCH binary data. CDP validates its pitch header against the main analysis.
  CDP.modules.specBarePitch = ctx => {
    let pitch, revision = 0;
    return {
      mountSource(holder) {
        const label = document.createElement('label');
        label.textContent = 'Binary pitch data (pitchfile, REPITCH GETPITCH mode 1) ';
        const picker = document.createElement('input');
        picker.type = 'file';
        picker.id = 'specPitchFile';
        const status = document.createElement('span');
        status.setAttribute('role', 'status');
        picker.onchange = async () => {
          const file = picker.files[0];
          if (!file) return;
          const request = ++revision;
          try {
            const bytes = new Uint8Array(await file.arrayBuffer());
            if (request !== revision) return;
            if (!bytes.length) throw Error('The pitch file is empty.');
            if (CDP_PITCH_DATA.parse(bytes).transposition) throw Error('This is a transposition file. Load binary pitch data from REPITCH GETPITCH mode 1.');
            pitch = bytes;
            status.textContent = file.name;
            ctx.markChanged();
            ctx.update();
          } catch (error) {
            if (request === revision) status.textContent = error.message;
          }
        };
        label.append(picker);
        holder.append(label, status);
      },
      earlyProblem: () => pitch ? '' : 'Load binary pitch data from REPITCH GETPITCH mode 1.',
      inputFiles() {
        const inputs = {[CDP.analysisSource.path(ctx.source)]: ctx.source.bytes};
        if (pitch) inputs['/pitch.wav'] = pitch;
        return inputs;
      }
    };
  };
  const result = S.result('Harmonic analysis');
  S.process('SPEC', 'specbare', 'spec', 'bare', {
    ...result,
    intro: 'Keep channels that contain harmonics of the fundamental. Use REPITCH GETPITCH mode 1 on this analysis to make the binary pitch data.',
    params: [S.toggle('lessBody', '-x', 'Reduce body in the spectrum')],
    modules: [...result.modules, {use: 'specBarePitch'}],
    argv: ['lessBody'],
    notes: [{id: 'SPEC-001', text: 'The manual says -x gives more body. CDP usage and harmonic selection say it gives less body.'}]
  });
})();
