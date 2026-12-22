// WRAPPAGE · definition for cdp-lib
// CDP: wrappage wrappage infile [infile2 …] outfile centre outchans spread depth velocity hvelocity density hdensity
//        grainsize hgrainsize pitchshift hpitchshift amp hamp bsplice hbsplice esplice hesplice range jitter outlength
//        [-bmult] [-e] [-o]                                        (standalone/wrappage.c; mono sources only)
// Types "iDDDDDDDDDDDDDDDDDDd" after centre; centre is a number or a file of "time centre direction" triples.
// Flags: -b "i" 0–64, switches e o. Ranges (wrappage.c 713–775) are those of SAUSAGE for the grain parameters, so the
// curves come from defs/modify-grains.js; outchans 2–16, spread 0–16 (default 16), depth 0–16 (default 4).
(function () {
  const G = window.GRAIN_COMMON, M = window.MODIFY_GRAINS;
  const SPACE_OUT = ['space', 'hspace'];
  // The grain parameters of SAUSAGE without the stereo position; range, jitter and outlength are positional here.
  const grains = M.params({all: true}).filter(p => !SPACE_OUT.includes(p.id));
  const tail = M.flags({all: true}).filter(p => ['range', 'jitter', 'outlen'].includes(p.id)).map(({flag, ...p}) => p);
  const ORDER = ['velocity', 'hvelocity', 'density', 'hdensity', 'grainsize', 'hgrainsize', 'pitch', 'hpitch', 'amp', 'hamp',
    'bsplice', 'hbsplice', 'esplice', 'hesplice', 'range', 'jitter', 'outlen'];
  const PAIRS = M.PAIRS.filter(([lo]) => lo !== 'space');
  // The centre file: triples "time centre direction"; times from 0 and increasing, centre 0–16, direction 1 or −1 (read_centre_data).
  function checkCentre(t, ctx) {
    const v = t.split(/\s+/).filter(Boolean).map(Number);
    if (!v.length) return 'centre file: enter at least one triple.';
    if (v.some(x => !Number.isFinite(x))) return 'centre file: numbers only.';
    if (v.length % 3) return 'centre file: the values must come in triples (time centre direction).';
    let last = -1, high = 0;
    for (let i = 0; i < v.length; i += 3) {
      const [time, c, dir] = v.slice(i, i + 3), n = i / 3 + 1;
      if (time < 0 || time <= last) return 'centre file, triple ' + n + ': times must start at 0 or later and increase.';
      if (c < 0 || c > 16) return 'centre file, triple ' + n + ': centre must be 0–16.';
      if (dir !== 1 && dir !== -1) return 'centre file, triple ' + n + ': direction must be 1 (clockwise) or −1 (anticlockwise).';
      last = time; high = Math.max(high, c);
    }
    return Math.ceil(high) > ctx.state.outchans ? 'centre file: the highest centre (' + high + ') is beyond the output channels (' + ctx.state.outchans + ').' : '';
  }
  CDP.process({
    key: 'wrappage', ...GRAIN_CMD('wrappage', 'wrappage'), title: 'WRAPPAGE', processId: 'cdp.wrappage.wrappage',
    paths: G.paths('WRAPPAGE', 'wrappage wrappage'), manual: 'wrappage', dataPanel: true, timeline: {sourceClock: true},
    intro: 'Brassage of one or more mono sources over a multichannel output: grains are cut as in SAUSAGE, and each grain is placed at a random position inside a band of channels around a centre that can move round the speakers. Random: each render differs.',
    sourceCheck: (_s, c) => c.source && c.source.channels !== 1 ? 'WRAPPAGE works only on mono files.' : '',
    params: [
      // centreType selects the form of the first argument; it prints nothing itself (args), and is listed first so its control comes first.
      {id: 'centreType', native: 'centre', type: 'choice', desc: 'Centre given as', options: ['Fixed number', 'File of triples (time, centre, direction)'], init: 0, args: [null, null]},
      {id: 'centre', native: 'centre', type: 'number', desc: 'Centre of the image (below 1: between the last channel and the first)', range: [0, 16],
        rangeText: '0 to outchans', init: 1.5, activeWhen: s => s.centreType === 0},
      {id: 'outchans', common: 'channels', native: 'outchans', type: 'integer', desc: 'Output channels', range: [2, 16], rangeText: '2–16', init: 2},
      {id: 'spread', native: 'spread', type: 'curve', desc: 'Width of the image, from far left to far right', unit: 'channels', range: [0, 16],
        rangeText: '0–16 (CDP default 16; limited to outchans)', init: 2, view: [0, 8]},
      {id: 'depth', native: 'depth', type: 'curve', desc: 'Channels with sound behind each edge of the spread', unit: 'channels', range: [0, 16],
        rangeText: '0–16 (CDP default 4; limited to half the spread)', init: 1, view: [0, 8]},
      ...grains, ...tail,
      {id: 'mult', native: 'mult', flag: '-b', type: 'integer', desc: 'Enlarge the output buffers this many times (long silences)', range: [0, 64],
        rangeText: '0–64; 0 = flag left out', init: 0, omitWhen: s => !s.mult},
      {id: 'expsplice', flag: '-e', type: 'switch', desc: 'Exponential splices (default linear)'},
      {id: 'outtime', flag: '-o', type: 'switch', desc: 'Read the curves (except the velocities) at output time, not source time'}],
    modules: [
      {use: 'labelledSources', roles: ['Source 1 (infile)'], more: n => 'Source ' + n + ' (infile' + n + ')', min: 1, title: 'Sources (infile, infile2 …)',
        check: list => list.some(f => f.channels !== 1) ? 'WRAPPAGE works only on mono files.' : ''},
      {use: 'textFile', key: 'centre', file: '/centre.txt', rows: 4, activeWhen: s => s.centreType === 1, check: checkCentre,
        label: 'centre: triples “time centre direction”; direction 1 = clockwise, −1 = anticlockwise, the way the centre moves from its previous position',
        init: '0 1 1\n2 2 1\n4 1 -1\n'},
      {use: 'grainRanges', pairs: PAIRS}],
    argv: ['centreType', 'centre', '@module:centre', 'outchans', 'spread', 'depth', ...ORDER, 'mult', 'expsplice', 'outtime'],
    check(s, c) {
      if (s.centreType === 0 && Math.ceil(s.centre) > s.outchans) return 'The centre (' + s.centre + ') is beyond the output channels (' + s.outchans + ').';
      return M.spliceCheck(c) || M.velocityCheck(s, c);
    },
    notes: [
      G.note('WRAPPAGE-001', 'Engine. With three or more sources, the limits that depend on the source length (grain size, splices, search range) are taken from the shorter of sources 1 and 2 only: the loop that finds the shortest source compares source 2 every time (wrappage.c, insams[1]). The page takes these limits from source 1.'),
      G.note('WRAPPAGE-002', 'Documentation. The manual says depth may not exceed twice the spread; CDP limits depth to half the spread, as the usage text says, and limits the spread to the number of output channels.'),
      G.note('WRAPPAGE-003', 'CDP: the name of the output file must not end in “1”, and every source must be mono. The page always writes out.wav.')]
  });
})();
