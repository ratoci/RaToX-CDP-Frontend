# Interface module map

Each interface module (parameter editor) from the Named modules table in `CDP-interface-modules.md`, with the CDP transformations that use it. For where each module lives in the code and how a definition uses it, see "Using a module in a definition" in `CDP-interface-modules.md`. Built from `library/defs/*.js` and `library/cdp-lib/cdp-lib.js` on 27 November 2026. *(new)* marks modules named in this revision. RTX pages are modified pages.

## On every page

The page shell supplies these to all 101 transformations.

- **Process paths**: CDP and Soundshaper menu paths in the header.
- **CDP help**: original manual entry in a modal. Not on RTX Ceracu and RTX Ceracu 2, which load no CDP manual.
- **Source player**: waveform, spectrogram, transport. Bank pages show it for the inspected slot; Shifter mode 2 has a source per stream. SYNTH pages take their input from parameters or text files.
- **Result player**: rendered audio, duration, waveform, WAV download.
- **Process preset**: version 1 preset format.
- **Render record**: command line, auxiliary tables, engine messages. RTX Ceracu pages record their own renderer's settings instead of a CDP command.

## Modules and the transformations that use them

### Parameter controls

| Module | Used by |
|---|---|
| **Fixed number** | Baktobak, Bounce, Ceracu, Drunk, EnvSpeak, Freeze, Hover, Iterate, Iterline, IterlineF, Loop, Motor, Pulser, PulserMulti, Rotor, RTX Ceracu, RTX Ceracu 2, RTX EnvSpeak, RTX IterlineF, Scramble, Scrub, Sequence, SFEcho, Shifter, Shrink, Sorter, Stutter, Tesselate, ZigZag, Userbank, Variable, Wave (duration), Silence (duration), Clicks (time selection), Chord, Multiosc, Multisynth, Newsynth, PulserSynth, Spectra, Synfilt, RTX Synfilt, Tsconvert, TsOscil, TsTrace, Bank, Bankfrqs, Fixed, Lohi, Sweeping, Phasing, Varibank, Varibank2, Filtrage, Iterated, Phasor (-o), Chirikov (splice), Logistic, Extspeak (wsize, offset), RTX Chord, Attack, Brktoenv, Create, Curtail, Cyclic, Dbtoenv, Dovetail, Envtobrk, Envtodb, Extract, Flatten, Impose, Pluck, Replace, Replot, Reshape, Spike, Swell, Topantail2, Tremenv, Warp |
| **Integer** | Bounce, Ceracu, Doublets, Drunk, EnvSpeak, Freeze, Iterate, Iterline, IterlineF, Loop, Madrid, Motor, Pulser, PulserMulti, Rotor, RTX Ceracu, RTX Ceracu 2, RTX EnvSpeak, RTX IterlineF, Scramble, Shifter, Sorter, Stutter, ZigZag, Wave, Noise, Silence, Clicks (line selection and music start), Chord, Impulse, Multisynth, Newsynth, PulserSynth, Synfilt, RTX Synfilt, Synspline, Bank (count, mode 5), Bankfrqs (count, mode 5), Varibank (hcnt), Filtrage (cnt, seed), Phasor (streams, ochans), Logistic (datacount, seed), Extspeak (seed), RTX Chord, Pluck, Replot, Reshape, Timegrid, Tremenv, Warp, SqueezedTremolo |
| **Choice**<br>mode selector or option list | Drunk (modes), EnvSpeak (25 modes), Freeze (modes), Iterate (modes), Iterline (modes), IterlineF (modes), Loop (modes), Madrid (modes, order), Motor (9 modes), Pulser (modes), PulserMulti (modes), Repeater (modes), Rotor (modes), RTX Ceracu (layout), RTX Ceracu 2 (layout), RTX EnvSpeak (25 modes), RTX IterlineF (modes), Scramble (modes), Shifter (modes, subdiv, order), Shrink (6 modes), Sorter (modes, opch, pch), Tesselate (routing type), ZigZag (modes), Userbank (Hz or MIDI), Variable (4 modes), Wave (waveform, sample rate), Clicknew, Noise, Silence (sample rate), Clicks (selection mode), Chord, Impulse, Multiosc, Newscales, Newsynth, PulserSynth, Synfilt, RTX Synfilt, Bank (6 modes), Bankfrqs (6 modes), Fixed (3 modes), Lohi (Hz or MIDI), Sweeping (4 modes), Phasing (2 modes), Varibank (Hz or MIDI), Varibank2 (Hz or MIDI), Filtrage (2 modes), Iterated (Hz or MIDI), Chirikov (4 modes), Logistic (value or range file), Fractal (2 modes), Extspeak (18 modes), RTX Chord, Attack, Create, Curtail, Cyclic, Dovetail, Extract, Impose, Replace, Replot, Reshape, Spike, Swell, Tremolo, Warp, SqueezedTremolo |
| **Boolean** | Bounce, Ceracu, Doublets, EnvSpeak, Hover2, Iterate, Iterline, IterlineF, Loop, Madrid, Motor, PulserMulti, Rotor, RTX EnvSpeak, RTX IterlineF, Scramble, Scrub, Shifter, Shrink, Sorter, Stutter, Userbank, Wave (output format), Clicknew, Noise, Silence (output format), Clicks (print line times), Chord, Multisynth, Newsynth, Spectra, Synfilt, RTX Synfilt, Synspline, Tsconvert, TsOscil, TsTrace, Bank, Phasing (-l), Varibank (-d, -o, -n), Varibank2 (-d, -n), Iterated (-d, -i, -e, -n), Phasor (-s, -e), Logistic (-c), Fractal (-s, -o), Extspeak (-t -e -k -i -o -r), RTX Chord, Spike |
| **Ordered list** | Ceracu (cycle counts), Madrid (source sequence, mode 2), ZigZag (route, mode 2) |

### Curves

| Module | Used by |
|---|---|
| **Type 1 curve · numeric**<br>fixed value or breakpoints | Doublets (segdur, source clock), Drunk, DVDWind (source clock), EnvSpeak (source clock), Freeze, Hover (frqrand, locrand), Hover2 (frqrand, locrand), Iterate, Iterline, IterlineF, Madrid, Motor, Pulser, PulserMulti, Repeater (typed, no graph), Repetitions (level, source clock), Rotor, RTX EnvSpeak (source clock), RTX IterlineF, SFEcho, Sorter (esiz on source clock, opch on output clock), Stutter, Userbank (Q, source clock), Variable (acuity, frq, source clock), Wave (frequency and amplitude, output clock), Noise (amplitude), Impulse, Multiosc, Newsynth, PulserSynth, Spectra, Synfilt, RTX Synfilt, Synspline, TsOscil, TsTrace, Bank (Q, source clock), Sweeping (acuity, lofrq, hifrq, sweepfrq, source clock), Phasing (delay in ms, source clock), Varibank (Q, source clock), Varibank2 (Q, source clock), Phasor (phasfrq, shift, source clock), Chirikov (damping, pitch range, timing), Fractal (maxfrac, str, warp), Extspeak (N, gain, per syllable), Brktoenv, Cyclic, Dbtoenv, Dbtogain, Gaintodb, Impose, Replace, Replot, Reshape, Scaled, Spike, Timegrid, Tremolo, Warp, SqueezedTremolo |
| **Type 2 curve · source point** | Drunk (loc), Hover (loc), Hover2 (loc) |
| **Type 3 curve · source span** | Drunk (ambitus around loc), Hover (frq as read width), Hover2 (frq as read width) |
| **Monophonic roll** *(new)*<br>option of a Type 1 pitch lane | Iterline (pitch, st), IterlineF (pitch, st), Pulser (pitch, MIDI), PulserMulti (pitch, MIDI), Rotor (minp and maxp, MIDI), RTX IterlineF (pitch, st), Wave (frequency in Hz), Impulse, Multiosc, Newsynth, PulserSynth, Spectra, Synfilt, RTX Synfilt, Synspline, Variable (frq in Hz, step at 128-sample blocks), Sweeping (lofrq and hifrq in Hz), Chirikov (frq, Hz), Fractal (shape, st or MIDI, roll only, held steps) |
| **Glissando curve**<br>option of a Type 1 pitch lane | Wave (frequency), Impulse, Multiosc, Newsynth, PulserSynth, Spectra, Synfilt, RTX Synfilt, Synspline, Variable (frq) |
| **Per-segment curve reading** | EnvSpeak, RTX EnvSpeak, Extspeak (syllables of infile0) |
| **Event envelope** *(new)*<br>curve on the event clock | Rotor (env) |
| **Output timeline** | Drunk, Freeze, Hover, Hover2, Iterate, Iterline, IterlineF, Madrid, Motor, Pulser, PulserMulti, Repetitions, Rotor, RTX IterlineF, Sequence, Sequence2, SFEcho, Sorter (second timeline for opch), Stutter, ZigZag (mode 2), Wave, Noise, Impulse, Multiosc, Newsynth, PulserSynth, Spectra, Synfilt, RTX Synfilt, Synspline, TsOscil, TsTrace, Chirikov, Fractal (mode 2 dur), Brktoenv, Cyclic, Dbtoenv, Dbtogain, Gaintodb, Impose, Replace, Replot, Reshape, Scaled, Spike, Timegrid, Tremolo, Warp, SqueezedTremolo |
| **Second timeline** *(new)*<br>own clock for one datafile | Sorter (output spacing), Fractal (shape, pattern time) |

### Source editors

| Module | Used by |
|---|---|
| **Source interval** | Baktobak (join, one handle), Freeze (start, end), Loop (start, span end), Scrub (early, late), Shrink (centre, mode 4, one handle), ZigZag (start, end, mode 1), Swell |
| **Source regions** | Repeater |
| **Source kept regions** | DVDWind |
| **Marker sequence** | ZigZag (mode 2) |
| **Segment boundaries**<br>sorted source times on the waveform | Doublets (segment starts), EnvSpeak (detected or cut list), Motor (source cuts, modes 2, 5, 8), RTX EnvSpeak (detected or cut list), Shrink (peak positions, mode 6), Sorter (predicted cuts, display only), Stutter (source cuts), Extspeak (detected or cut list, infile0) |
| **Wave-table cycle** *(new)* | Rotor (infile) |

### Events, banks and streams

| Module | Used by |
|---|---|
| **Output events** | Repetitions, Sequence (pitch and gain), Sequence2 (slot, pitch, gain) |
| **Duration handle**<br>within Output events | Sequence (read-only), Sequence2 |
| **Ordered source bank** | Madrid, Motor (modes 3, 6, 9), PulserMulti, Sequence2, Tesselate, Extspeak (infile0 and new syllables) |
| **Transposition set** *(new)*<br>25 semitone slots | IterlineF (25 WAVs), RTX IterlineF (generated from one WAV) |
| **Repetition stream table** | RTX Ceracu, RTX Ceracu 2 |
| **Seeded event lanes** | RTX Ceracu, RTX Ceracu 2 |
| **Focus stream table** *(new)*<br>with beat map and placement view | Shifter (cycles) |
| **Speaker sets** *(new)*<br>spacedata | Pulser (mode 3), PulserMulti (mode 3) |
| **Cycle phase editor** | Tesselate |
| **Click onset table** | Clicknew |
| **Filter-bank table** *(new)*<br>pitch and level per band | Userbank (datafile), Iterated (datafile) |
| **Time-varying filter-bank table** *(new)*<br>bands at successive times, optional partials | Varibank (datafile), Varibank2 (datafile with partials) |

### Files, readouts and layers

| Module | Used by |
|---|---|
| **File or auxiliary table**<br>data file written or imported as text | Ceracu (counts), Doublets (segdur from markers), EnvSpeak (cut list), Madrid (seqfile), Motor (cuts), Pulser (spacedata), PulserMulti (spacedata), Repeater (datafile), Repetitions (timesfile), Rotor (env), RTX EnvSpeak (cut list), Sequence (score), Sequence2 (score), Shifter (cycles), Shrink (peaktimes), Stutter (cuts), Tesselate (datafile), ZigZag (timefile), Userbank (datafile), Clicknew (onsets), Clicks (plain-text clickfile), Chord, Multisynth, Newscales, Newsynth, PulserSynth, Synfilt, RTX Synfilt, Tsconvert, TsOscil, TsTrace, Vfilters (pitch list), Logistic (R and timestep range files), Extspeak (pattern, targets, cut file), RTX Chord, Brktoenv, Create, Cyclic, Dbtoenv, Dbtogain, Gaintodb, Impose, Replace, Replot, Reshape, Scaled, Spike, Timegrid, Tremolo, Warp, SqueezedTremolo |
| **Envelope asset input** | Envtobrk, Envtodb, Impose, Replace, Reshape |
| **Binary envelope result** | Brktoenv, Create, Cyclic, Dbtoenv, Extract, Reshape |
| **Peak-count result** | Replot, Reshape, Warp |
| **Data files panel** | Attack, Brktoenv, Create, Curtail, Cyclic, Dbtoenv, Dbtogain, Dovetail, Envtobrk, Envtodb, Extract, Flatten, Gaintodb, Impose, Pluck, Replace, Replot, Reshape, Scaled, Spike, Swell, Timegrid, Topantail2, Tremenv, Tremolo, Warp, SqueezedTremolo |
| **Event prediction** *(new)* | Rotor (predicted events), Shifter (beat map, placement) |
| **Derived readout** | Baktobak, Bounce, Ceracu, DVDWind (clip count), Freeze, Hover (splice limit), Iterate, Loop, Motor (pulse diagram), Rotor (table length), Scrub, ZigZag (travel time), Bank, Bankfrqs, Fixed, Lohi, Sweeping, Phasing, Varibank, Varibank2, Iterated (repeats, buffer setting), Phasor, Chirikov (pitch range written), Logistic (R per file), Fractal (elements, pattern length) |
| **Result file set** *(new)*<br>several output files | EnvSpeak (modes 10, 22), RTX EnvSpeak (modes 10, 22), Shrink (modes 5–6, full mix, ZIP), Newscales, Timegrid |
| **Text result** | Tsconvert (converted text), Synfilt (native script), Bankfrqs, Vfilters (file set), Filtrage (VARIBANK datafile), Chirikov (modes 3–4), Logistic (file set), Create, Dbtogain, Envtobrk, Envtodb, Extract, Gaintodb, Replot |
| **Chord view**<br>pitch only or pitch with level, snapped or microtonal | Userbank (filter bands), Bank, Bankfrqs (read-only), Varibank (selected line), Varibank2 (selected line), Iterated (filter bands), Chord and RTX Chord (pitch only) |
| **Chord input**<br>note names and numeric text | Chord, RTX Chord |
| **Filter bank preview** *(new)*<br>computed bands, read-only | Bank, Bankfrqs |
| **Filter response plot** *(new)*<br>computed from the CDP filter equations; level zoom, source spectrum average or at the cursor | Userbank, Variable, Fixed (handle frq), Lohi (handles pass and stop), Sweeping (at the cursor), Phasing, Iterated (one pass of the bank) |
| **Sweep path** *(new)*<br>frequency of an oscillating filter over time, computed with the CDP rule | Sweeping |
| **Packet view** *(new)*<br>one phasing packet at the cursor, computed with the CDP rule | Phasor |
| **Engine-fault layer** | EnvSpeak (ENVSPEAK-001, -002), Variable (VARIABLE-002), Wave (WAVE-001), Clicknew (CLICKNEW-001, -002), Noise (WAVE-001), Silence (WAVE-001, SILENCE-001), Clicks (CLICKS-001, -002, -004), Chord and RTX Chord (CHORD-002), Impulse, Multiosc, Newscales, Newsynth, PulserSynth (PULSERSYNTH-001 fixed-spectrum option, -002, -003), Synfilt (SYNFILT-003), Synspline, Tsconvert, TsOscil (TSOSCIL-001), Bank (BANK-003), Sweeping (SWEEPING-003, follows the sweep path), Varibank (VARIBANK-002), Varibank2 (VARIBANK-002, VARIBANK2-002), Iterated (ITERATED-001, -002), Curtail, Replot, Reshape, Warp |

## By transformation

Shell modules are left out.

| Transformation | Modules |
|---|---|
| **Attack** | Fixed number · Choice · Data files panel |
| **Baktobak** | Fixed number · Source interval (join, one handle) · Derived readout |
| **Bank** | Fixed number · Integer (count, mode 5) · Choice (6 modes) · Boolean · Type 1 curve · numeric (Q, source clock) · Filter bank preview · Chord view (read-only) · Engine-fault layer (BANK-003) · Derived readout |
| **Bankfrqs** | Fixed number · Integer (count, mode 5) · Choice (6 modes) · Filter bank preview · Chord view (read-only) · Text result · Derived readout |
| **Bounce** | Fixed number · Integer · Boolean · Derived readout |
| **Brktoenv** | Fixed number · Type 1 curve · numeric · Output timeline · File or auxiliary table · Binary envelope result · Data files panel |
| **Ceracu** | Fixed number · Integer · Boolean · Ordered list (cycle counts) · File or auxiliary table (counts) · Derived readout |
| **RTX Ceracu** (RTX) | Fixed number · Integer · Choice (layout) · Repetition stream table · Seeded event lanes |
| **RTX Ceracu 2** (RTX) | Fixed number · Integer · Choice (layout) · Repetition stream table · Seeded event lanes |
| **Chirikov** | Fixed number · Choice (4 modes) · Type 1 curve · numeric · Monophonic roll (frq, Hz) · Output timeline · Text result (modes 3–4) · Derived readout |
| **Chord** | Fixed number · Integer · Choice · Boolean · File or auxiliary table · Chord input · Chord view · Engine-fault layer (CHORD-002) |
| **RTX Chord** (RTX) | Fixed number · Integer · Choice · Boolean · File or auxiliary table · Chord input · Chord view · Engine-fault layer (CHORD-002) |
| **Clicknew** | Choice (sample rate) · Boolean (output format) · Click onset table · File or auxiliary table · Engine-fault layer |
| **Clicks** | Choice (selection mode) · Fixed number (time selection) · Integer (line selection and music start) · Boolean (print line times) · File or auxiliary table (plain-text clickfile) · Engine-fault layer |
| **Create** | Fixed number · Choice · File or auxiliary table · Text result · Binary envelope result · Data files panel |
| **Curtail** | Fixed number · Choice · Engine-fault layer · Data files panel |
| **Cyclic** | Fixed number · Choice · Type 1 curve · numeric · Output timeline · File or auxiliary table · Binary envelope result · Data files panel |
| **Dbtoenv** | Fixed number · Type 1 curve · numeric · Output timeline · File or auxiliary table · Binary envelope result · Data files panel |
| **Dbtogain** | Type 1 curve · numeric · Output timeline · File or auxiliary table · Text result · Data files panel |
| **Doublets** | Integer · Boolean · Type 1 curve · numeric (segdur, source clock) · Segment boundaries (segment starts) · File or auxiliary table (segdur from markers) |
| **Dovetail** | Fixed number · Choice · Data files panel |
| **Drunk** | Fixed number · Integer · Choice (modes) · Type 1 curve · numeric · Type 2 curve · source point (loc) · Type 3 curve · source span (ambitus around loc) · Output timeline |
| **DVDWind** | Type 1 curve · numeric (source clock) · Source kept regions · Derived readout (clip count) |
| **EnvSpeak** | Fixed number · Integer · Choice (25 modes) · Boolean · Type 1 curve · numeric (source clock) · Per-segment curve reading · Segment boundaries (detected or cut list) · File or auxiliary table (cut list) · Result file set (modes 10, 22) · Engine-fault layer (ENVSPEAK-001, -002) |
| **RTX EnvSpeak** (RTX) | Fixed number · Integer · Choice (25 modes) · Boolean · Type 1 curve · numeric (source clock) · Per-segment curve reading · Segment boundaries (detected or cut list) · File or auxiliary table (cut list) · Result file set (modes 10, 22) |
| **Envtobrk** | Fixed number · Text result · Envelope asset input · Data files panel |
| **Envtodb** | Fixed number · Text result · Envelope asset input · Data files panel |
| **Extract** | Fixed number · Choice · Text result · Binary envelope result · Data files panel |
| **Extspeak** | Fixed number · Integer · Choice (18 modes) · Boolean · Type 1 curve · numeric (N, gain) · Per-segment curve reading · Segment boundaries · Ordered source bank · File or auxiliary table (pattern, targets) |
| **Filtrage** | Fixed number · Integer (cnt, seed) · Choice (2 modes) · Text result (VARIBANK datafile) |
| **Fixed** | Fixed number · Choice (3 modes) · Filter response plot (handle frq) · Derived readout |
| **Flatten** | Fixed number · Data files panel |
| **Fractal** | Choice (2 modes) · Boolean · Type 1 curve · numeric · Monophonic roll (shape, roll only) · Second timeline (shape) · Output timeline (mode 2) · Derived readout |
| **Freeze** | Fixed number · Integer · Choice (modes) · Type 1 curve · numeric · Output timeline · Source interval (start, end) · Derived readout |
| **Gaintodb** | Type 1 curve · numeric · Output timeline · File or auxiliary table · Text result · Data files panel |
| **Hover** | Fixed number · Type 1 curve · numeric (frqrand, locrand) · Type 2 curve · source point (loc) · Type 3 curve · source span (frq as read width) · Output timeline · Derived readout (splice limit) |
| **Hover2** | Boolean · Type 1 curve · numeric (frqrand, locrand) · Type 2 curve · source point (loc) · Type 3 curve · source span (frq as read width) · Output timeline |
| **Impose** | Fixed number · Choice · Type 1 curve · numeric · Output timeline · File or auxiliary table · Envelope asset input · Data files panel |
| **Impulse** | Integer · Choice · Type 1 curve · numeric · Output timeline · Monophonic roll · Glissando curve · Engine-fault layer |
| **Iterate** | Fixed number · Integer · Choice (modes) · Boolean · Type 1 curve · numeric · Output timeline · Derived readout |
| **Iterated** | Fixed number · Choice (Hz or MIDI) · Boolean (-d, -i, -e, -n) · Filter-bank table (datafile) · Filter response plot · Chord view (filter bands) · Engine-fault layer (ITERATED-001, -002) · Derived readout |
| **Iterline** | Fixed number · Integer · Choice (modes) · Boolean · Type 1 curve · numeric · Monophonic roll (pitch, st) · Output timeline |
| **IterlineF** | Fixed number · Integer · Choice (modes) · Boolean · Type 1 curve · numeric · Monophonic roll (pitch, st) · Output timeline · Transposition set (25 WAVs) |
| **RTX IterlineF** (RTX) | Fixed number · Integer · Choice (modes) · Boolean · Type 1 curve · numeric · Monophonic roll (pitch, st) · Output timeline · Transposition set (generated from one WAV) |
| **Logistic** | Fixed number · Integer · Choice (value or range file) · Boolean · File or auxiliary table (range files) · Text result (file set) · Derived readout |
| **Lohi** | Fixed number · Choice (Hz or MIDI) · Filter response plot (handles pass and stop) · Derived readout |
| **Loop** | Fixed number · Integer · Choice (modes) · Boolean · Source interval (start, span end) · Derived readout |
| **Madrid** | Integer · Choice (modes, order) · Boolean · Ordered list (source sequence, mode 2) · Type 1 curve · numeric · Output timeline · Ordered source bank · File or auxiliary table (seqfile) |
| **Motor** | Fixed number · Integer · Choice (9 modes) · Boolean · Type 1 curve · numeric · Output timeline · Segment boundaries (source cuts, modes 2, 5, 8) · Ordered source bank (modes 3, 6, 9) · File or auxiliary table (cuts) · Derived readout (pulse diagram) |
| **Multiosc** | Fixed number · Choice · Type 1 curve · numeric · Output timeline · Monophonic roll · Glissando curve · Engine-fault layer |
| **Multisynth** | Fixed number · Integer · Boolean · File or auxiliary table |
| **Newscales** | Choice · File or auxiliary table · Result file set · Engine-fault layer |
| **Newsynth** | Fixed number · Integer · Choice · Boolean · Type 1 curve · numeric · Output timeline · Monophonic roll · Glissando curve · File or auxiliary table · Engine-fault layer |
| **Noise** | Choice (sample rate) · Integer (channels) · Boolean (output format) · Type 1 curve (amplitude) · Output timeline · Engine-fault layer |
| **Phasing** | Fixed number · Choice (2 modes) · Boolean (-l) · Type 1 curve · numeric (delay in ms, source clock) · Filter response plot · Derived readout |
| **Phasor** | Integer (streams, ochans) · Fixed number (-o) · Boolean (-s, -e) · Type 1 curve · numeric (phasfrq, shift, source clock) · Packet view · Derived readout |
| **Pluck** | Fixed number · Integer · Data files panel |
| **Pulser** | Fixed number · Integer · Choice (modes) · Type 1 curve · numeric · Monophonic roll (pitch, MIDI) · Output timeline · Speaker sets (mode 3) · File or auxiliary table (spacedata) |
| **PulserMulti** | Fixed number · Integer · Choice (modes) · Boolean · Type 1 curve · numeric · Monophonic roll (pitch, MIDI) · Output timeline · Ordered source bank · Speaker sets (mode 3) · File or auxiliary table (spacedata) |
| **PulserSynth** | Fixed number · Integer · Choice · Type 1 curve · numeric · Output timeline · Monophonic roll · Glissando curve · File or auxiliary table · Engine-fault layer (PULSERSYNTH-001 fixed-spectrum option, -002, -003) |
| **Repeater** | Choice (modes) · Type 1 curve · numeric (typed, no graph) · Source regions · File or auxiliary table (datafile) |
| **Repetitions** | Type 1 curve · numeric (level, source clock) · Output timeline · Output events · File or auxiliary table (timesfile) |
| **Replace** | Fixed number · Choice · Type 1 curve · numeric · Output timeline · File or auxiliary table · Envelope asset input · Data files panel |
| **Replot** | Fixed number · Integer · Choice · Type 1 curve · numeric · Output timeline · File or auxiliary table · Text result · Engine-fault layer · Peak-count result · Data files panel |
| **Reshape** | Fixed number · Integer · Choice · Type 1 curve · numeric · Output timeline · File or auxiliary table · Engine-fault layer · Envelope asset input · Binary envelope result · Peak-count result · Data files panel |
| **Rotor** | Fixed number · Integer · Choice (modes) · Boolean · Type 1 curve · numeric · Monophonic roll (minp and maxp, MIDI) · Event envelope (env) · Output timeline · Wave-table cycle (infile) · File or auxiliary table (env) · Event prediction (predicted events) · Derived readout (table length) |
| **Scaled** | Type 1 curve · numeric · Output timeline · File or auxiliary table · Data files panel |
| **Scramble** | Fixed number · Integer · Choice (modes) · Boolean |
| **Scrub** | Fixed number · Boolean · Source interval (early, late) · Derived readout |
| **Sequence** | Fixed number · Output timeline · Output events (pitch and gain) · Duration handle (read-only) · File or auxiliary table (score) |
| **Sequence2** | Output timeline · Output events (slot, pitch, gain) · Duration handle · Ordered source bank · File or auxiliary table (score) |
| **SFEcho** | Fixed number · Type 1 curve · numeric · Output timeline |
| **Shifter** | Fixed number · Integer · Choice (modes, subdiv, order) · Boolean · Focus stream table (cycles) · File or auxiliary table (cycles) · Event prediction (beat map, placement) |
| **Shrink** | Fixed number · Choice (6 modes) · Boolean · Source interval (centre, mode 4, one handle) · Segment boundaries (peak positions, mode 6) · File or auxiliary table (peaktimes) · Result file set (modes 5–6, full mix, ZIP) |
| **Silence** | Choice (sample rate) · Integer (channels) · Fixed number (duration) · Boolean (output format) · Engine-fault layer |
| **Sorter** | Fixed number · Integer · Choice (modes, opch, pch) · Boolean · Type 1 curve · numeric (esiz on source clock, opch on output clock) · Output timeline (second timeline for opch) · Segment boundaries (predicted cuts, display only) |
| **Spectra** | Fixed number · Boolean · Type 1 curve · numeric · Output timeline · Monophonic roll · Glissando curve |
| **Spike** | Fixed number · Choice · Boolean · Type 1 curve · numeric · Output timeline · File or auxiliary table · Data files panel |
| **SqueezedTremolo** | Integer · Choice · Type 1 curve · numeric · Output timeline · File or auxiliary table · Data files panel |
| **Stutter** | Fixed number · Integer · Boolean · Type 1 curve · numeric · Output timeline · Segment boundaries (source cuts) · File or auxiliary table (cuts) |
| **Sweeping** | Fixed number · Choice (4 modes) · Type 1 curve · numeric (acuity, lofrq, hifrq, sweepfrq, source clock) · Monophonic roll (lofrq and hifrq, Hz) · Sweep path · Filter response plot (at the cursor) · Engine-fault layer (SWEEPING-003) · Derived readout |
| **Swell** | Fixed number · Choice · Source interval · Data files panel |
| **Synfilt** | Fixed number · Integer · Choice · Boolean · Type 1 curve · numeric · Output timeline · Monophonic roll · Glissando curve · File or auxiliary table · Text result · Engine-fault layer (SYNFILT-003) |
| **RTX Synfilt** (RTX) | Fixed number · Integer · Choice · Boolean · Type 1 curve · numeric · Output timeline · Monophonic roll · Glissando curve · File or auxiliary table |
| **Synspline** | Integer · Boolean · Type 1 curve · numeric · Output timeline · Monophonic roll · Glissando curve · Engine-fault layer |
| **Tesselate** | Fixed number · Choice (routing type) · Ordered source bank · Cycle phase editor · File or auxiliary table (datafile) |
| **Timegrid** | Integer · Type 1 curve · numeric · Output timeline · File or auxiliary table · Result file set · Data files panel |
| **Topantail2** | Fixed number · Data files panel |
| **Tremenv** | Fixed number · Integer · Data files panel |
| **Tremolo** | Choice · Type 1 curve · numeric · Output timeline · File or auxiliary table · Data files panel |
| **Tsconvert** | Fixed number · Boolean · File or auxiliary table · Text result · Engine-fault layer |
| **TsOscil** | Fixed number · Boolean · Type 1 curve · numeric · Output timeline · File or auxiliary table · Engine-fault layer (TSOSCIL-001) |
| **TsTrace** | Fixed number · Boolean · Type 1 curve · numeric · Output timeline · File or auxiliary table |
| **Userbank** | Fixed number · Choice (Hz or MIDI) · Boolean · Type 1 curve · numeric (Q, source clock) · Filter-bank table (datafile) · Chord view (filter bands) · Filter response plot · File or auxiliary table (datafile) |
| **Variable** | Fixed number · Choice (4 modes) · Type 1 curve · numeric (acuity, frq, source clock) · Monophonic roll (frq, Hz) · Glissando curve (frq) · Filter response plot · Engine-fault layer (VARIABLE-002) |
| **Varibank** | Fixed number · Integer (hcnt) · Choice (Hz or MIDI) · Boolean (-d, -o, -n) · Type 1 curve · numeric (Q, source clock) · Time-varying filter-bank table (datafile) · Chord view (selected line) · Engine-fault layer (VARIBANK-002) · Derived readout |
| **Varibank2** | Fixed number · Choice (Hz or MIDI) · Boolean (-d, -n) · Type 1 curve · numeric (Q, source clock) · Time-varying filter-bank table (datafile with partials) · Chord view (selected line) · Engine-fault layer (VARIBANK-002, VARIBANK2-002) · Derived readout |
| **Vfilters** | File or auxiliary table (pitch list) · Text result (file set) |
| **Warp** | Fixed number · Integer · Choice · Type 1 curve · numeric · Output timeline · File or auxiliary table · Engine-fault layer · Peak-count result · Data files panel |
| **Wave** | Fixed number (duration) · Integer · Choice (waveform, sample rate) · Boolean (output format) · Type 1 curve · Monophonic roll · Glissando curve · Output timeline · Engine-fault layer (WAVE-001) |
| **ZigZag** | Fixed number · Integer · Choice (modes) · Ordered list (route, mode 2) · Output timeline (mode 2) · Source interval (start, end, mode 1) · Marker sequence (mode 2) · File or auxiliary table (timefile) · Derived readout (travel time) |

## Notes on the mapping

- **Segment boundaries** covers every sorted list of source times edited on the waveform. The gestures differ by page: EnvSpeak (detected boundaries or a cut list; click adds, drag moves, Shift-click removes), Doublets (click adds, Shift-click removes), Motor and Stutter (Source cuts: click to hear an element, double-click to split, drag a cut), Shrink mode 6 (peak positions; click adds or selects, drag moves). Sorter only displays the predicted cuts. The row in the reference still describes the EnvSpeak version.
- **Source interval** with one handle (Baktobak join, Shrink mode 4 centre) uses the same marker code as the two-handle pages.
- **Choice** includes the mode selector on every page with more than one mode.
- **Derived readout** lists pages with a readout line or a computed display. Event prediction is listed separately.
- **Type 1 curve** entries are on output time unless marked *source clock*. Repeater accepts a value or time/value pairs typed into a field, with no graph.

Source files: `/mnt/project-files/library/defs/`, `/mnt/project-files/library/cdp-lib/cdp-lib.js`. Reference: `/mnt/project-files/CDP-interface-modules.md`, Named modules.
