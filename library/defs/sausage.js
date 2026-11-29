// MODIFY SAUSAGE · definition for cdp-lib
// CDP: modify sausage infile [infile2 ...] outfile velocity density hvelocity hdensity grainsize pitchshift amp space
//        bsplice esplice hgrainsize hpitchshift hamp hspace hbsplice hesplice [-rrange] [-jjitter] [-loutlength] [-cchannel] [-d] [-x] [-n]
// BRASSAGE mode 7 on several sources: each grain comes from one of them. Grain parameters: defs/modify-grains.js.
// Ranges that depend on the source duration use the first source (CDP takes infilesize from the first file).
(function () {
  const D = window.MODIFY_COMMON, G = window.MODIFY_GRAINS;
  CDP.process({
    key: 'sausage', ...MODIFY_CMD('modify', 'sausage'), title: 'SAUSAGE', processId: 'cdp.modify.sausage',
    paths: D.paths('SAUSAGE', 'modify sausage'), manual: 'sausage', output: '' /* SAUSAGE-003: no -f prefix */, dataPanel: true, timeline: D.timeline,
    intro: 'Brassage on several sources at once: the grains are taken from all the sources, so they mix and interleave. Every grain parameter has a low and a high limit; each grain takes a random value between them.',
    params: [...G.params({all: true}), ...G.flags({all: true})],
    modules: [
      {use: 'labelledSources', roles: ['Source 1 (infile)', 'Source 2 (infile2)'], more: n => 'Source ' + n + ' (infile' + n + ')', min: 2, title: 'Sources (infile, infile2 …)',
        check: list => list.some(f => f.channels !== list[0].channels) ? 'Every source must have the same channel count (source 1: ' + list[0].channels + ').' : ''},
      {use: 'grainRanges', pairs: G.PAIRS}
    ],
    argv: [...G.ORDER, 'range', 'jitter', 'outlen', 'channel', 'decel', 'expsplice', 'nointerp'],
    check(s, c) {
      return G.spliceCheck(c) || G.velocityCheck(s, c) || (c.source && c.source.channels === 1 && s.channel > 0 ? 'Mono sources have no channel to extract: set channel (-c) to 0.' : '');
    },
    notes: [
      D.note('SAUSAGE-001', 'Engine. As in BRASSAGE, the -d flag is read but has no effect in CDP8, and a negative channel (-c) value still gives stereo output.'),
      D.note('SAUSAGE-003', 'Engine. With several input files CDP does not recognise the -f (float output) prefix on the output name: it reads “-f…” as a flag and takes the last source as the output name. The page leaves -f out; CDP needs at least two sources.'),
      D.note('SAUSAGE-002', 'CDP: the name of the output file must not end in “1”. The page always writes out.wav.')
    ]
  });
})();
