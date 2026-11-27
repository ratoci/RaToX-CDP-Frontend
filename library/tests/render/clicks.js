const assert = require('node:assert/strict');
const defaultScore = '1 1=120 4:4 1\n2 1=120 4:4 1\n';
const score = '; Meter, rests, pause, time jump, and tempo ramp\n1 1=120 4:4 1 1.10\n2 GP 0 0.5\n3 TIME 3\n4 0.5=120to90 6:8 1 100100\n';

function clickSignal(data, onsets, matchingPulses) {
  let end = 0;
  const pulses = [];
  for (const frame of onsets) {
    const start = frame * 2, pulseEnd = start + 42;
    const pulse = data.subarray(start, pulseEnd);
    if (start < end || pulse.length !== 42 || !pulse.some(v => v !== 0) || data.subarray(end, start).some(v => v !== 0)) return false;
    pulses.push(pulse);
    end = pulseEnd;
  }
  return end === data.length && matchingPulses.every(([first, second]) => pulses[first].equals(pulses[second]));
}
module.exports = {
  program: 'synth', generator: true,
  compareAudio(a, b, {onsets, matchingPulses = []}) {
    // CDP randomises the wave shape between renders and reuses it at each accent level.
    return [a, b].every(data => clickSignal(data, onsets, matchingPulses));
  },
  afterRender: async (page, scenario) => {
    const wave = await page.evaluate(() => {
      const {rate, channels, bits, samples} = CDP.page.result;
      return {rate, channels, bits, frames: samples.length};
    });
    assert.deepEqual(wave, {rate: 44100, channels: 1, bits: 16, frames: scenario.onsets.at(-1) + 21});
  },
  list: [
    {name: 'default two-bar score', argv: ['clicks', '1', '/out.wav', '/clickfile.txt'],
      tables: {'/clickfile.txt': defaultScore}, onsets: Array.from({length: 8}, (_, i) => i * 22050)},
    {name: 'native score with comments, accents, a rest, GP, TIME and tempo ramp', preset: {dataText: score},
      tables: {'/clickfile.txt': score}, onsets: [0, 22050, 44100, 132300, 199999], matchingPulses: [[0, 3], [2, 4]]},
    {name: 'time selection and line timing flags', parameters: {startTime: 0, endTime: 1, lineTimes: true},
      preset: {dataText: defaultScore + '3 . . 1\n'}, argv: ['clicks', '1', '/out.wav', '/clickfile.txt', '-s0', '-e1', '-t'], onsets: [0, 22050, 44100]},
    {name: 'line selection stops at an interior boundary', mode: 2, parameters: {startLine: 1, endLine: 2, lineTimes: true},
      preset: {dataText: defaultScore + '3 . . 1\n'}, argv: ['clicks', '2', '/out.wav', '/clickfile.txt', '-s1', '-e2', '-t'],
      onsets: [0, 22050, 44100, 66150]},
    {name: 'original Clicks preset restores its zero-based line mode',
      preset: {process: 'Clicks', mode: 1, states: [{}, {fields: {
        clickfile: {value: defaultScore}, '-s': {value: 1}, '-e': {value: 2}, '-z': {value: 1}, '-t': {value: true}
      }}]}, argv: ['clicks', '2', '/out.wav', '/clickfile.txt', '-s1', '-e2', '-z1', '-t'],
      tables: {'/clickfile.txt': defaultScore}, onsets: Array.from({length: 8}, (_, i) => i * 22050)},
    {name: 'nonzero start time is blocked before rendering', parameters: {startTime: 2, endTime: 3},
      preset: {dataText: '1 1=120 4:4 1\n2 1=120 3:4 1\n3 1=120 2:4 1\n'},
      problem: 'CDP fault CLICKS-002: use start time 0 or start line 1 to avoid a memory trap.'},
    {name: 'later start line is blocked before rendering', mode: 2, parameters: {startLine: 2, lineTimes: true},
      problem: 'CDP fault CLICKS-002: use start time 0 or start line 1 to avoid a memory trap.'},
    {name: 'comments alone do not reach the unsafe native parser', preset: {dataText: ' ; comment\n'},
      problem: 'Enter at least one numbered score line.'},
    {name: 'music start line must exist', parameters: {zero: 3},
      problem: 'Music start (-z zero) must refer to a numbered line in this score.'},
    {name: 'overlong lines are blocked before fgets splits them', preset: {dataText: defaultScore + ';' + 'x'.repeat(198)},
      problem: 'CDP fault CLICKS-004: use at most 198 bytes per score line and omit NUL characters.'}
  ]
};
