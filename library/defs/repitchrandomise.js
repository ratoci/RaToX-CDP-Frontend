(() => {
  const R = REPITCH;
  const {el, $} = CDP.util;
  const curve = ctx => '/timestep.txt' in ctx.command().tables;
  // MODULE: slew slider. Skips the values between −1 and 1, which CDP does not accept.
  CDP.modules.randomiseSlew = ctx => {
    let slider;
    return {
      mount(holder) {
        const field = $('f-slew');
        slider = el('input', {id: 'slewWeight', type: 'range', min: -50, max: 50, step: 'any',
          'aria-label': 'Variation bias (-s slew, −50 to below −1, above 1 to 50, or Equal)'});
        slider.style.background = 'linear-gradient(to right, #546c73 48%, #9a9e99 48%, #9a9e99 52%, #546c73 52%)';
        // Writes the slider value into the parameter field.
        slider.oninput = () => {
          const value = slider.valueAsNumber;
          field.value = Math.abs(value) <= 1 ? 0 : value;
          field.dispatchEvent(new Event('input'));
        };
        holder.append(el('div', {class: 'controls'},
          el('span', {text: 'Down ×50'}), slider, el('span', {text: 'Up ×50'}),
          el('button', {text: 'Equal', onclick: () => { field.value = 0; field.dispatchEvent(new Event('input')); }})));
      },
      update() {
        const value = ctx.state.slew;
        slider.value = value ?? 0;
        slider.setAttribute('aria-valuetext', value ? (value < 0 ? 'Down ×' : 'Up ×') + Math.abs(value) : 'Equal');
      }
    };
  };
  R.contour('randomise', {
    intro: 'Randomise the pitch at scattered points and interpolate between them. The timestep limits the spacing between successive points.',
    params: [
      {id: 'maxinterval', native: 'maxinterval', type: 'curve', desc: 'Maximum pitch deviation', unit: 'semitones',
        range: [0, 96], init: 1, view: [0, 12]},
      {id: 'timestep', native: 'timestep', type: 'curve', desc: 'Maximum time between points', unit: 'ms',
        range: [R.frameMs, d => d * 1000], rangeText: 'one analysis window to file length, in ms',
        init: (d, rate, channels, s) => Math.min(d * 1000, Math.max(50, R.frameMs(d, rate, channels, s))), view: [0, 250]},
      {id: 'slew', native: 'slew', flag: '-s', type: 'number', desc: 'Variation bias',
        range: [-50, 50], rangeText: '−50 to below −1, above 1 to 50, or 0 for equal (flag omitted)',
        init: 0, omitWhen: s => s.slew === 0}
    ],
    groups: {musical: {'Pitch and fluctuation timing': ['maxinterval', 'timestep']}},
    argv: ['maxinterval', 'timestep', 'slew'],
    check: s => s.slew && Math.abs(s.slew) <= 1 ? 'CDP requires slew above 1 or below −1. Set 0 for Equal without -s.' : '',
    modules: [{use: 'randomiseSlew'}],
    readout: (s, ctx) => curve(ctx) ? 'CDP misreads timestep curves in milliseconds. Use a fixed timestep.' : '',
    errorHint: (s, ctx, error) => curve(ctx) && /Too much unpitched data/.test(error) ?
      ' (use a fixed timestep.)' : '',
    notes: [{id: 'REPITCH-005', text: 'Engine. For timestep curves, CDP scales the table times instead of converting the values from ms to seconds. It can skip past the source and report “Too much unpitched data”. A fixed value works. The curve control still sends native breakpoints.'}]
  }, {previous: true});
})();
