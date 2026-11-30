// Render scenarios for ASCIIGET (tests/render.js). CDP prints the list and ends with exit code 1.
module.exports = {
  program: 'asciiget', flushed: true, textStdout: true, generator: true,
  list: [
    {name: 'list characters', argv: ['/in.txt']},
    {name: 'tabs and spaces', preset: {file: 'a\tb c\n'}}
  ]
};
