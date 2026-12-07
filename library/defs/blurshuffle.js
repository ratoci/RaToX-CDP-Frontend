(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'blurshuffle', 'blur', 'shuffle', {
    ...S.result('BlurShuffle analysis'),
    intro: "Apply a repeated mapping to groups of analysis frames.",
    params: [S.integer('grpsize', 'Frames per letter', [1, 32767], 1, 'frames')],
    argv: ['@module:mapping', 'grpsize'],
    modules: [...S.result('Shuffled analysis').modules, {...S.textFile('mapping',
      'Frame mapping (domain-image, successive lowercase letters and their output order)', 'abc-acb',
      text => {
        const [domain, image] = text.trim().split('-');
        if (!/^[a-z]{1,26}-[a-z]+$/.test(text.trim())) return 'Enter a domain-image such as abc-acb.';
        if (domain !== 'abcdefghijklmnopqrstuvwxyz'.slice(0, domain.length) || [...image].some(c => !domain.includes(c)))
          return 'Use successive letters starting at a and select only those letters in the image.';
        return '';
      }), inline: text => text.trim(), rows: 1}]
  });
})();
