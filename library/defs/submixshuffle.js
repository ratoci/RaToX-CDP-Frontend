// MIXSHUFL: parstruct.c seven modes, -s/-e all modes, -x only mode 7.
(function () {
  const S = window.SUBMIX_COMMON, R = window.SUBMIX_REWRITE;
  CDP.process(R.page('SHUFFLE', {
    intro: 'Duplicates, reorders, replaces or removes sound lines. In mode 7 use the new-name button in the sound table to choose the sound for the duplicates.',
    modes: [
      {label: 'Duplicate each line'}, {label: 'Reverse the file names'}, {label: 'Scatter the file names'},
      {label: 'Use the first selected file name'}, {label: 'Omit selected lines'}, {label: 'Omit alternate lines'},
      {label: 'Duplicate and rename'}
    ],
    modules: R.modules({lines: true, replacement: (s, mode) => mode === 7}),
    params: [...R.lines(), {id: 'noCheck', flag: '-x', type: 'switch', desc: 'Disable new-name compatibility check',
      modes: [7], states: ['check compatibility', 'skip native check']}],
    argv: mode => ['@module:maquette', '@out', ...(mode === 7 ? ['@module:maquette:replacement'] : []), 'start', 'end', 'noCheck'],
    check(s, ctx) {
      const m = ctx.module('maquette'); if (m.problem()) return '';
      const issue = R.rangeProblem(s); if (issue) return issue;
      const all = R.active(m), chosen = R.selected(m, s);
      if (ctx.mode === 5 && chosen.length === all.length) return 'SHUFFLE mode 5 would delete the whole mixfile; leave at least one sound line.';
      if ([5, 6].includes(ctx.mode) && all.some((e, i) => i && e.time < all[i-1].time))
        return 'SHUFFLE omission requires time-ordered lines. Use TIMEWARP mode 1 first.';
      if (ctx.mode === 6 && chosen.length < 2) return 'SHUFFLE mode 6 needs at least two selected lines (SUBMIX-023: single-line selection can corrupt the output).';
      if (ctx.mode === 7) {
        const name = m.replacementName(), sound = m.sounds().find(x => x.name === name);
        if (!sound) return 'Choose a loaded sound as newname in the sound table.';
        if (/^out(_\d+)?\.wav$/i.test(name)) return 'Rename ' + name + ' (reserved output name).';
        if (!s.noCheck && chosen.some(e => e.chans !== sound.chans)) return 'SHUFFLE mode 7: newname must match every selected line’s channel count, unless -x is enabled.';
      }
      return '';
    },
    notes: [
      S.note('Names and channels', 'Modes 2–4 change the names, not the channel counts, times, levels or pans. If the names refer to sounds with different channel counts, CDP can write an incompatible mixfile. The page highlights such an output. Mode 7 checks the new sound’s channel count against each copied line unless -x disables the test. The page still stages the chosen loaded sound under its bare name.'),
      S.note('SUBMIX-023', 'Engine fault (mixshuf1.c altdel_times). With a one-line selection mode 6 can read beyond meaningful time-gap data and write nonsensical or empty output. Verified with -s1 -e1 on a four-line mixfile. The marked fault layer requires at least two selected sound lines in mode 6. Other ranges retain CDP’s own result, which may omit more lines than expected.'),
      S.note('Line order', 'Modes 5–6 assume increasing entry times. CDP closes gaps when removing lines; sort with TIMEWARP 1 first if necessary. Comments and muted lines do not count as sound lines.')
    ]
  }));
})();
