// Shared declaration helpers for SYNTH definitions. Units and CDP bounds live in each definition.
window.SYNTH_FIELDS = (() => {
  const {cdpNumber} = CDP.util;
  const field = (type, id, desc, range, init, unit, opts) => ({type, id, native: id, desc, range, init, unit, ...opts});
  const number = (id, desc, range, init, unit, opts) => field('number', id, desc, range, init, unit, opts);
  const integer = (id, desc, range, init, unit, opts) => field('integer', id, desc, range, init, unit, opts);
  const curve = (id, desc, range, init, unit, opts) => field('curve', id, desc, range, init, unit, opts);
  const option = (flag, opts = {}) => ({flag, ...opts});
  const toggle = (id, flag, desc, opts) => ({id, flag, type: 'switch', desc, ...opts});
  const duration = (range = [0, 32767], init = 1) => ({native: 'dur', desc: 'Output duration', range, init, unit: 's', commonDuration: true});
  const span = (init = 1) => ({init, range: [.001, 32767]});
  // A pitch lane in MIDI or Hz with the piano-roll view.
  const pitch = (id, desc, range, init, unit, opts) => curve(id, desc, range, init, unit, {
    pitch: unit === 'MIDI' ? 'midi' : 'hz', glissando: true, group: 'Pitch',
    view: unit === 'MIDI' ? [Math.max(36, range[0]), Math.min(84, range[1])] : [Math.max(init / 4, range[0]), Math.min(init * 4, range[1])], ...opts
  });
  const text = (key, native, desc, range, init, extra) => ({
    use: 'textFile', key, native, file: '/' + key + '.txt', label: desc + ' (' + native + ', ' + range + ')', init, ...extra
  });
  const tableArg = key => '@module:' + key;
  const series = text('series', 'indata', 'Time series', 'list of finite numbers', '0 .25 .5 .75 1 .5 0 -.5 -1 -.75 -.5 -.25\n');
  function dataRows(text) {
    return text.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith(';'));
  }
  function rowsIn(ctx, key) { return dataRows(ctx.module(key).text()); }
  // Numbers of a data file, in order; a word that is not a number becomes NaN.
  function numberData(ctx, key) {
    return rowsIn(ctx, key).flatMap(line => line.split(/\s+/).map(v =>
      /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(v) ? Number(v) : NaN));
  }
  // Checks the time series.
  function requireSeries(ctx) {
    const values = numberData(ctx, 'series');
    return values.length < 2 || values.some(v => !Number.isFinite(v)) ? 'Enter at least two finite time-series values.' : '';
  }
  // Converts presets of the earlier SYNTH pages.
  function importLegacy(name, def) {
    return (old, _ctx, current) => {
      if (old?.process !== name || old.version !== 1) return old;
      const saved = old.states?.[old.mode];
      if (!saved?.fields || !Number.isInteger(old.mode)) throw Error('Choose a ' + name + ' preset.');
      const p = current(), mode = old.mode + 1, {fields} = saved;
      p.name = old.name; p.mode = mode;
      const available = spec => !spec.modes || spec.modes.includes(mode);
      const pitchCurves = def.params.filter(spec => spec.pitch);
      for (const spec of def.params) {
        const f = available(spec) ? fields[spec.legacyField || spec.flag || spec.native || spec.id] : null;
        if (spec.type === 'curve') {
          const curve = p.automation.parameters[spec.id];
          const points = Array.isArray(f?.points) ? f.points : [];
          Object.assign(curve, {value: f?.value ?? spec.init, curve: !!(points.length && f?.kind !== 'Fixed'),
            points, axis: Array.isArray(f?.axis) && f.axis.every(Number.isFinite) ? f.axis : spec.view || null,
            distribution: null});
          delete curve.glissando; delete curve.bends; delete curve.handles; delete curve.pitchStep;
          const roll = f?.kind === 'Monophonic roll';
          if (spec === pitchCurves[0]) p.automation.pitchRoll = roll;
          if (spec.pitch && spec !== pitchCurves[0]) p.automation.rolls[spec.id] = roll;
        } else {
          p.parameters[spec.id] = f ? (f.enabled === false && spec.blank !== undefined ? null : f.value) : spec.type === 'switch' ? !!spec.init : spec.init;
        }
      }
      for (const spec of def.modules || []) {
        if (spec.use === 'textFile') p[spec.key] = (available(spec) && fields[spec.legacyField || spec.native]?.value) || spec.init;
      }
      if (p.automation) Object.assign(p.automation, {
        duration: fields.dur?.value || saved.timeline || def.timeline.init,
        snap: !!saved.timeSnap, pitchSnap: !!saved.pitchSnap,
        layout: ({Overlay: 'all', Separate: 'separate', Groups: 'musical'})[saved.layout] || p.automation.layout,
        ...(saved.timeSnap && [.01, .05, .1, .25, .5, 1, 5].includes(saved.grid) ? {grid: saved.grid} : {})
      });
      return def.convertLegacy ? def.convertLegacy(p, saved) : p;
    };
  }
  // Registers one SYNTH page and groups its lanes.
  function process(name, program, argv0, def) {
    const key = name.toLowerCase(), lanes = def.params.filter(p => p.type === 'curve'), groups = {};
    for (const p of lanes) (groups[p.group || p.desc] ||= []).push(p.id);
    CDP.process({key, program, argv0, title: name.toUpperCase(), manual: key, engine: [program], input: 'none',
      processId: 'cdp.' + program + '.' + (argv0 || key),
      paths: {cdp: 'Time domain › SYNTH › ' + name.toUpperCase(), command: [program, argv0].filter(Boolean).join(' ')},
      groups: {musical: groups}, importPreset: importLegacy(def.legacyName || name, def), ...def});
  }
  return {number, integer, curve, option, toggle, duration, span, pitch, text, tableArg,
    series, dataRows, rowsIn, numberData, requireSeries, process, cdpNumber};
})();
