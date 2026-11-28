// FASTCONV engine fault layer. fscanf makes no progress on a nonnumeric character.
const FASTCONV_FAULTS = {
  check(text) {
    const lines = text.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const coefficient = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
    if (!lines.length || lines.some(line => !coefficient.test(line) || !Number.isFinite(Number(line)))) {
      return 'FASTCONV-001: Enter one finite coefficient per line. CDP can hang on a nonnumeric token.';
    }
    return '';
  },
  notes: [{id: 'FASTCONV-001', text: 'A nonnumeric token, including a comment, can trap CDP in the text impulse reader. The page checks the exact text sent to the engine, including Data files overrides.'}]
};
