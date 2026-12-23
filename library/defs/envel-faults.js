// Confirmed native behaviours and preflight checks for ENVEL pages.
const ENVEL_FAULTS = {
  evl: {id: 'ENVEL-EVL-001', text: 'The engine may print “failed to write PEAK data” after writing a valid binary envelope. The saved .evl contains CDP’s window-size property and can be reloaded by ENVEL.'},
  curtail: {id: 'CURTAIL-001', text: 'Modes 4–6 skip CDP’s time-unit conversion, so -t1 or -t2 can produce an empty WAV or run out of memory. The page sends seconds (-t0) in those modes.'},
  curtailLength: {id: 'CURTAIL-002', text: 'Mode 5 treats fade-dur as an absolute end time. Add fadestart to the requested length (limited to the source end) before sending the argument.'},
  replace: {id: 'REPLACE-001', text: 'The manual omits wsize for modes 3 and 4. CDP requires it to extract the envelope being replaced. The page passes it after the output name.'},
  spike: {id: 'SPIKE-001', text: 'The usage prints -m for the ascent limit. CDP parses -u for this parameter. The page sends -u.'},
  tremolo: {id: 'TREMOLO-001', text: 'In mode 2, CDP floors values in a frequency breakpoint file before logarithmic interpolation. A fixed 0 Hz is processed as a fixed parameter.'},
  // Checks the 'trough peak trough' times: triples inside the source, in increasing order.
  spikeTimes(text, duration) {
    const numbers = text.split(/\r?\n/).flatMap(line => line.split(';')[0].trim().split(/\s+/).filter(Boolean)).map(Number);
    if (!numbers.length || numbers.length % 3 || numbers.some(value => !Number.isFinite(value) || value < 0 || value > duration)) {
      return 'Enter trough, peak and trough times in seconds within the source.';
    }
    for (let i = 0; i < numbers.length; i += 3) {
      if (!(numbers[i] < numbers[i + 1] && numbers[i + 1] < numbers[i + 2]) || (i && numbers[i] < numbers[i - 1])) {
        return 'Each peak must be between its troughs. Successive triplets may share a trough.';
      }
    }
    return '';
  }
};
