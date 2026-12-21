// ADDTOMIX: ap_mix.c addtomix_consistency, newmix0.c addtomix.
(function () {
  const S = window.SUBMIX_COMMON, R = window.SUBMIX_REWRITE;
  CDP.process(R.page('ADDTOMIX', {
    intro: 'Append sounds to an existing mixfile. Load the original sounds and mixfile, then queue sounds in the separate list. All queued sounds begin at the original mix end.',
    modules: R.modules({extraSounds: 'append'}),
    params: [],
    argv: ['@module:maquette', '@module:maquette:extras', '@out'],
    notes: [
      S.note('Native placement', 'CDP appends every queued sound at the same time: the maximum of the original active entry times plus their sound durations. Mono is written at level 1, pan C; stereo is written with both levels 1 and pans L and R. Order affects the written lines, not their entry times.'),
      S.note('Sound arguments', 'At least one mono or stereo WAV is required in the addition list (sndfile1 and any further sndfiles). Repeated names are allowed. Names are staged once under bare CDP names and passed in queue order. The original mixfile remains editable separately.'),
      S.note('Output compatibility', 'CDP does not require the appended sounds to have the original sample rate (ap_mix.c addtomix_consistency, newmix0.c addtomix). The output can therefore name sounds that cannot be mixed together; the maquette warns about differing rates. Comments and muted lines are omitted.')
    ]
  }));
})();
