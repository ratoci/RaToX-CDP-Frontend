// ASCIIGET · definition for cdp-lib
// CDP: asciiget filename        (standnew/asciiget.c; prints each character and its code, ends with exit code 1)
(function () {
  const S = window.SYSUTILS;
  S.define('asciiget', {
    intro: 'Lists the characters of a text file, each with its ASCII decimal code, to find tabs, line ends or stray characters in a data file.',
    modules: [S.input('file', '/in.txt', 'filename: the text file to list', '0 1\n0.5\t0.25\n')],
    printed: true, successCode: 1, outputPath: () => '', resultName: 'asciiget.txt',
    params: [],
    argv: ['@module:file', '@out'],
    notes: [
      S.note('ASCIIGET-001', 'The usage text calls the program getascii. CDP prints the list on the error stream and ends with exit code 1 when it succeeds; the page expects 1.'),
      S.note('ASCIIGET-002', 'Engine. The list ends with an unprintable character: the program prints the end-of-file value as a character before it tests for the end of the file. A line end shows as a line break followed by 10.')]
  });
})();
