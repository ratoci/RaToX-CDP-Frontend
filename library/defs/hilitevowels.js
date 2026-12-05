(() => {
  const S = SPECTRAL;
  S.process('HILITE', 'hilitevowels', 'hilite', 'vowels', {
    ...S.result('HiliteVowels analysis'),
    intro: "Impose a time sequence of vowel formants on the spectrum.",
    params: [
      S.number('halfwidth', 'Formant half-width', [.01, 10], .2, 'fraction of centre frequency'),
      S.number('steepness', 'Formant peak steepness', [.1, 10], 2),
      S.number('range', 'Formant peak range', [0, 1], .75),
      S.number('threshold', 'Envelope threshold', [0, 1], .5)],
    argv: ['@module:vowelfile', 'halfwidth', 'steepness', 'range', 'threshold'],
    modules: [...S.result('Vowel-filtered analysis').modules,
      S.textFile('vowelfile', 'Vowel sequence (vowelfile, seconds from zero and ee i e ai a ar o or oa u oo xx x)', '0 ee\n0.25 a\n0.5 oo\n',
        (raw, ctx) => {
          const rows = raw.split(/\r?\n/).map(line => line.split(';')[0].trim()).filter(Boolean);
          let last = -1;
          for (const row of rows) {
            const fields = row.split(/\s+/), t = Number(fields[0]);
            if (fields.length !== 2 || !/^(?:ee|i|e|ai|a|ar|o|or|oa|u|oo|xx|x)$/.test(fields[1]))
              return 'Enter a time and one known vowel on each line.';
            if (!Number.isFinite(t) || (last < 0 ? t !== 0 : t <= last) || t > ctx.d)
              return 'Vowel times must start at zero and increase within the analysis.';
            last = t;
          }
          return rows.length ? '' : 'Enter a vowel at time zero.';
        })], dataPanel: true
  });
})();
