// DISTORT SHUFFLE · definition for cdp-lib
// CDP: distort shuffle infile outfile domain-image [-ccyclecnt] [-sskipcycles]
// domain-image is a word on the command line (read_shuffle_data in distort/ap_distort.c), not a file.
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: -c "I", -s "i") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  const word = raw => raw.trim();
  CDP.process({
    key: 'distortshuffle', ...DISTORT_CMD('distort', 'shuffle'), title: 'DISTORT SHUFFLE', processId: 'cdp.distort.shuffle',
    paths: D.paths('SHUFFLE', 'distort shuffle'), manual: 'distortshuffle', dataPanel: true, timeline: D.timeline,
    intro: 'Wavecycles (or groups of cyclecnt wavecycles) are taken in sets the size of the domain and rewritten in the order of the image. Letters may be reordered, left out or repeated; repeated letters lengthen the output.',
    params: [
      D.count('cyclecnt', 'cyclecnt', 'Wavecycles per letter', 1, 32767, 1, {flag: '-c', note: 'CDP default 1'}),
      D.skip()
    ],
    modules: [{use: 'textFile', file: '/domain-image.txt', rows: 1, inline: word, label: 'Domain and image (domain-image: letters, a dash, letters, for example abcd-dcba)', init: 'abcd-dcba'}],
    argv: ['@module:textFile', 'cyclecnt', 'skip'],
    // The same checks as get_domain_and_image and consistent_domain_and_image (cdp2k/tklib3.c); CDP also accepts ':' as the separator.
    check: (_s, ctx) => {
      const t = ctx.module('textFile').text().trim();
      if (!/^[a-z]+[-:][a-z]+$/i.test(t)) return 'Write the domain and image as letters joined by a dash, for example abcd-dcba.';
      const [dom, img] = t.split(/[-:]/);
      if (new Set(dom).size !== dom.length) return 'Each letter may appear only once in the domain.';
      if ([...img].some(ch => !dom.includes(ch))) return 'Every letter of the image must be in the domain.';
      return '';
    },
    sourceCheck: D.mono
  });
})();
