# Interface module map

Each interface module (parameter editor) from the Named modules table in `CDP-interface-modules.md`, with the CDP transformations that use it. For where each module lives in the code and how a definition uses it, see "Using a module in a definition" in `CDP-interface-modules.md`. Updated with the SUBMIX mixfile pages. *(new)* marks modules named in this revision. RTX pages are modified pages.

## On every page

The page shell supplies these to the 522 thin editor pages.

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
| **Fixed number** | Baktobak, Bounce, Ceracu, Drunk, EnvSpeak, Freeze, Hover, Iterate, Iterline, IterlineF, Loop, Motor, Pulser, PulserMulti, Rotor, RTX Ceracu, RTX Ceracu 2, RTX EnvSpeak, RTX IterlineF, Scramble, Scrub, Sequence, SFEcho, Shifter, Shrink, Sorter, Stutter, Tesselate, ZigZag, Userbank, Variable, Wave (duration), Silence (duration), Clicks (time selection), Chord, Multiosc, Multisynth, Newsynth, PulserSynth, Spectra, Synfilt, RTX Synfilt, Tsconvert, TsOscil, TsTrace, Bank, Bankfrqs, Fixed, Lohi, Sweeping, Phasing, Varibank, Varibank2, Filtrage, Iterated, Phasor (-o), Chirikov (splice), Logistic, Extspeak (wsize, offset), Expdecay, Fastconv, Peakchop, Reverb, Roomresp, Roomverb, Tapdelay, RTX Chord, DistortAverage (-m), DistortFractal (-p), DistortHarmonic (-p), DistortPulsed, DistortReplim (-f), Clip (level, fraction), Quirk (powfac), Distcut (-c), DistmoreBright (-s), DistmoreSegszig (dur, -s, -p), Distortt (offset, dur), Distrep (-s), Splinter (target, p1, p2, -s, -p, -f, -d), Deglitch, Endclicks, Gate, HousekeepExtract, Sort, Tostereo, RTX Tapdelay, Attack, Brktoenv, Create, Curtail, Cyclic, Dbtoenv, Dovetail, Envtobrk, Envtodb, Extract, Flatten, Impose, Pluck, Replace, Replot, Reshape, Spike, Swell, Topantail2, Tremenv, Warp, PsowGrab (time, gain), PsowSustain (time), PsowSustain2 (start, end), PsowLocate (time), PsowCutatgrain (time), PsowInterp (startdur, interpdur, enddur), PsowFeatures (attenuation), PsowSplit (uptrans, balance), PsowReinforce (-d delay, -w weight), PsowImpose (wsize, gate), Tweet (minlevel), FofexExtract (minlevel, time), FofexConstruct (gain, minf, maxf, minl, maxl), Ptobrk (min-pitch-dur), SubmixMerge, SubmixCrossfade, SubmixBalance (-b start, -e end), SubmixGetlevel, SubmixAtstep, SubmixAttenuate, SubmixSpacewarp, SubmixTimewarp |
| **Integer** | Bounce, Ceracu, Doublets, Drunk, EnvSpeak, Freeze, Iterate, Iterline, IterlineF, Loop, Madrid, Motor, Pulser, PulserMulti, Rotor, RTX Ceracu, RTX Ceracu 2, RTX EnvSpeak, RTX IterlineF, Scramble, Shifter, Sorter, Stutter, ZigZag, Wave, Noise, Silence, Clicks (line selection and music start), Chord, Impulse, Multisynth, Newsynth, PulserSynth, Synfilt, RTX Synfilt, Synspline, Bank (count, mode 5), Bankfrqs (count, mode 5), Varibank (hcnt), Filtrage (cnt, seed), Phasor (streams, ochans), Logistic (datacount, seed), Extspeak (seed), Reverb, Roomresp, Roomverb, RTX Chord, DistortAverage (-s), DistortDelete (-s), DistortFilter (-s), DistortInterpolate (-s), DistortOmit (B), DistortPitch (-s), DistortPulsed (mode 3), DistortRepeat (-s), DistortRepeat2 (-s), DistortReplace (-s), DistortReplim (-s), DistortShuffle (-s), DistortTelescope (-s), DistmoreDouble (mult), DistmoreSegszig (repets), Distortt (gpcnt, rpt), Distrep (-k), Distshift (grpcnt, shift), WavesetScramble (seed, -c), Splinter (wcnt, shrcnt, ocnt, -e), Batchexpand, Chanphase, Chans, Copy, HousekeepExtract, HousekeepGate, Pairex, Repair, Respec, Tostereo, Pluck, Replot, Reshape, Timegrid, Tremenv, Warp, SqueezedTremolo, PsowGrab (segcnt), PsowSustain (segcnt), PsowSustain2 (nudge), PsowFeatures (segcnt), PsowSplit (subharmno), PsowSpace (subno), PsowInterleave (grplen), PsowReplace (grpcnt), FofexExtract (fofcnt), FofexConstruct (f1, f2, f3), SubmixAttenuate, SubmixShuffle, SubmixSpacewarp, SubmixTimewarp |
| **Choice**<br>mode selector or option list | Drunk (modes), EnvSpeak (25 modes), Freeze (modes), Iterate (modes), Iterline (modes), IterlineF (modes), Loop (modes), Madrid (modes, order), Motor (9 modes), Pulser (modes), PulserMulti (modes), Repeater (modes), Rotor (modes), RTX Ceracu (layout), RTX Ceracu 2 (layout), RTX EnvSpeak (25 modes), RTX IterlineF (modes), Scramble (modes), Shifter (modes, subdiv, order), Shrink (6 modes), Sorter (modes, opch, pch), Tesselate (routing type), ZigZag (modes), Userbank (Hz or MIDI), Variable (4 modes), Wave (waveform, sample rate), Clicknew, Noise, Silence (sample rate), Clicks (selection mode), Chord, Impulse, Multiosc, Newscales, Newsynth, PulserSynth, Synfilt, RTX Synfilt, Bank (6 modes), Bankfrqs (6 modes), Fixed (3 modes), Lohi (Hz or MIDI), Sweeping (4 modes), Phasing (2 modes), Varibank (Hz or MIDI), Varibank2 (Hz or MIDI), Filtrage (2 modes), Iterated (Hz or MIDI), Chirikov (4 modes), Logistic (value or range file), Fractal (2 modes), Extspeak (18 modes), Fastconv, Peakchop, Roomverb, RTX Chord, DistortDelete (3 modes), DistortEnvel (4 modes, envfile drawn or text), DistortFilter (3 modes), DistortInteract (2 modes), DistortOverload (2 modes), DistortPulsed (3 modes, env, transp), DistortReform (8 modes), Clip (2 modes), Quirk (2 modes), Distcut (2 modes), Distmark (2 modes), DistmoreBright (3 modes), DistmoreSegsbkwd (9 modes), DistmoreSegszig (3 modes), Distrep (2 modes), Distshift (2 modes), WavesetScramble (14 modes), Splinter (4 modes, -i / -I), Distwarp (2 modes), Batchexpand, Bundle, Chans, Copy, Gate, HousekeepExtract, HousekeepGate, Respec, Sort, Attack, Create, Curtail, Cyclic, Dovetail, Extract, Impose, Replace, Replot, Reshape, Spike, Swell, Tremolo, Warp, SqueezedTremolo, PsowCutatgrain (2 modes), PsowFeatures (2 modes), PsowReinforce (2 modes), PsowSynth (5 modes), Tweet (3 modes), FofexExtract (3 modes), FofexConstruct (7 modes), SubmixCrossfade (two modes), SubmixGetlevel, SubmixDummy, SubmixSync, SubmixSyncattack, SubmixShuffle, SubmixSpacewarp, SubmixTimewarp |
| **Boolean** | Bounce, Ceracu, Doublets, EnvSpeak, Hover2, Iterate, Iterline, IterlineF, Loop, Madrid, Motor, PulserMulti, Rotor, RTX EnvSpeak, RTX IterlineF, Scramble, Scrub, Shifter, Shrink, Sorter, Stutter, Userbank, Wave (output format), Clicknew, Noise, Silence (output format), Clicks (print line times), Chord, Multisynth, Newsynth, Spectra, Synfilt, RTX Synfilt, Synspline, Tsconvert, TsOscil, TsTrace, Bank, Phasing (-l), Varibank (-d, -o, -n), Varibank2 (-d, -n), Iterated (-d, -i, -e, -n), Phasor (-s, -e), Logistic (-c), Fractal (-s, -o), Extspeak (-t -e -k -i -o -r), Fastconv, Reverb, Roomverb, Tapdelay, RTX Chord, DistortDivide (-i), DistortEnvel (-t, -e on/off), DistortMultiply (-s), DistortPulsed (-s, -e), DistortTelescope (-a), Distmark (-f, -t, -a), DistmoreBright (-d), DistmoreSegszig (-l), Distortt (-t), Chans, Copy, Deglitch, Endclicks, HousekeepExtract, HousekeepGate, Remove, Sort, RTX Tapdelay, Spike, PsowGrab (one chunk only), PsowSustain (-s), PsowFeatures (-a), PsowReinforce (-s), Tweet (-w), FofexExtract (-w), FofexConstruct (-n), SubmixSyncattack, SubmixShuffle |
| **Ordered list** | Ceracu (cycle counts), Madrid (source sequence, mode 2), ZigZag (route, mode 2) |

### Curves

| Module | Used by |
|---|---|
| **Type 1 curve · numeric**<br>fixed value or breakpoints | Doublets (segdur, source clock), Drunk, DVDWind (source clock), EnvSpeak (source clock), Freeze, Hover (frqrand, locrand), Hover2 (frqrand, locrand), Iterate, Iterline, IterlineF, Madrid, Motor, Pulser, PulserMulti, Repeater (typed, no graph), Repetitions (level, source clock), Rotor, RTX EnvSpeak (source clock), RTX IterlineF, SFEcho, Sorter (esiz on source clock, opch on output clock), Stutter, Userbank (Q, source clock), Variable (acuity, frq, source clock), Wave (frequency and amplitude, output clock), Noise (amplitude), Impulse, Multiosc, Newsynth, PulserSynth, Spectra, Synfilt, RTX Synfilt, Synspline, TsOscil, TsTrace, Bank (Q, source clock), Sweeping (acuity, lofrq, hifrq, sweepfrq, source clock), Phasing (delay in ms, source clock), Varibank (Q, source clock), Varibank2 (Q, source clock), Phasor (phasfrq, shift, source clock), Chirikov (damping, pitch range, timing), Fractal (maxfrac, str, warp), Extspeak (N, gain, per syllable), Peakchop (source clock in mode 2), DistortAverage (cyclecnt, source clock), DistortDelete (cyclecnt, source clock), DistortDivide (N, source clock), DistortEnvel (cyclecnt, troughing, exponent, source clock), DistortFilter (freq, freq1, freq2, source clock), DistortFractal (scaling, loudness, source clock), DistortInterpolate (multiplier, source clock), DistortMultiply (N, source clock), DistortOmit (A, source clock), DistortOverload (clip level, depth, freq, source clock), DistortPitch (octvary, cyclelen, source clock), DistortPulsed (frq, impulse clock), DistortReform (exaggeration, source clock), DistortRepeat (multiplier, cyclecnt, source clock), DistortRepeat2 (multiplier, cyclecnt, source clock), DistortReplace (cyclecnt, source clock), DistortReplim (multiplier, cyclecnt, source clock), DistortReverse (cyclecnt, source clock), DistortShuffle (cyclecnt, source clock), DistortTelescope (cyclecnt, source clock), Distcut (cyclecnt, cyclestep, exp, source clock), Distmark (unitlen, tstretch, rand, gain, source clock), DistmoreSegszig (repets, prop, mode 1, source clock), Distrep (multiplier, cyclecnt, source clock), WavesetScramble (trns, atten, output clock), Splinter (rand, shrand, source clock), Distwarp (warp, wavesetcnt, source clock), Brktoenv, Cyclic, Dbtoenv, Dbtogain, Gaintodb, Impose, Replace, Replot, Reshape, Scaled, Spike, Timegrid, Tremolo, Warp, SqueezedTremolo, PsowGrab (density, spectrans, rand, output clock), PsowSustain (vibrato, transpos, gain, output clock), PsowSustain2 (vibrato, output clock), PsowInterp (vibrato, tremolo, output clock), PsowFeatures (trans, vibrato, spectrans, hoarseness, subharmno, subharmamp, fof-stretching, output clock), PsowSpace (separation, balance, hisuppress, source clock), PsowSynth (depth, output clock), PsowImpose (depth, output clock), PsowInterleave (bias, bal, weight, source clock), Tweet (pkcnt, frq, chirp, source clock), FofexConstruct (pbrk (always a file), env), SubmixBalance (-k balance, source clock), StransMulti, Flutter, Mchiter (delay, rand, pshift, ampcut, fade), FrameShift (rotation, rotation2, gain), Mchanpan (spread, depth, centre, rolloff, eventdur, gap, speed, grouping), Specfnu (formant, pitch and partial controls), SubmixPan |
| **Type 2 curve · source point** | Drunk (loc), Hover (loc), Hover2 (loc) |
| **Type 3 curve · source span** | Drunk (ambitus around loc), Hover (frq as read width), Hover2 (frq as read width) |
| **Monophonic roll** *(new)*<br>option of a Type 1 pitch lane | Iterline (pitch, st), IterlineF (pitch, st), Pulser (pitch, MIDI), PulserMulti (pitch, MIDI), Rotor (minp and maxp, MIDI), RTX IterlineF (pitch, st), Wave (frequency in Hz), Impulse, Multiosc, Newsynth, PulserSynth, Spectra, Synfilt, RTX Synfilt, Synspline, Variable (frq in Hz, step at 128-sample blocks), Sweeping (lofrq and hifrq in Hz), Chirikov (frq, Hz), Fractal (shape, st or MIDI, roll only, held steps), RepitchSmooth (meanpch), RepitchGenerate (pitch line, default editor), RepitchTransposef (semitones), RepitchExag (meanpch), RepitchInvert (meanpch), StransMulti (modes 1–2) |
| **Glissando curve**<br>option of a Type 1 pitch lane | Wave (frequency), Impulse, Multiosc, Newsynth, PulserSynth, Spectra, Synfilt, RTX Synfilt, Synspline, Variable (frq), StransMulti (modes 1–2) |
| **Transposition curve**<br>speed ratio or semitones, converted between paired modes | Speed, Convolve (mode 2), StransMulti (modes 1–2) |
| **Per-segment curve reading** | EnvSpeak, RTX EnvSpeak, Extspeak (syllables of infile0) |
| **Event envelope** *(new)*<br>curve on the event clock | Rotor (env), DistortEnvel (envfile drawn, spline, mode 4) |
| **Output timeline** | Drunk, Freeze, Hover, Hover2, Iterate, Iterline, IterlineF, Madrid, Motor, Pulser, PulserMulti, Repetitions, Rotor, RTX IterlineF, Sequence, Sequence2, SFEcho, Sorter (second timeline for opch), Stutter, ZigZag (mode 2), Wave, Noise, Impulse, Multiosc, Newsynth, PulserSynth, Spectra, Synfilt, RTX Synfilt, Synspline, TsOscil, TsTrace, Chirikov, Fractal (mode 2 dur), Peakchop (output clock in mode 1), DistortPulsed (dur), WavesetScramble (dur, modes 1–2), Brktoenv, Cyclic, Dbtoenv, Dbtogain, Gaintodb, Impose, Replace, Replot, Reshape, Scaled, Spike, Timegrid, Tremolo, Warp, SqueezedTremolo, PsowGrab (dur), PsowSustain (dur), PsowSustain2 (dur), FofexConstruct (last time of pbrk), Mchiter (target duration or automation span) |
| **Second timeline** *(new)*<br>own clock for one datafile | Sorter (output spacing), Fractal (shape, pattern time) |

### Source editors

| Module | Used by |
|---|---|
| **Source interval** | Baktobak (join, one handle), Freeze (start, end), Loop (start, span end), Scrub (early, late), Shrink (centre, mode 4, one handle), ZigZag (start, end, mode 1), Expdecay (decay start and end), Tostereo (start, end), Swell, PsowGrab (time, one handle), PsowSustain (time, one handle), PsowSustain2 (start, end), PsowLocate (time, one handle), PsowCutatgrain (time, one handle) |
| **Impulse response WAV** | Fastconv |
| **Labelled sources** | Convolve, Sausage, Loudness (modes 5, 7, 8), Radical (mode 6), SfeditInsert, SfeditJoin, SfeditJoindyn, SfeditJoinseq, SfeditReplace, SfeditSphinx, SfeditTwixt, Rejoin, Subtract, SndinfoDiff, SndinfoLens, SndinfoMaxi, SndinfoSumlen, SndinfoTimediff, SearchSigstart, GrainAlign, Newtex, Wrappage, PsowInterp, PsowImpose, PsowInterleave, PsowReplace, SubmixMerge, SubmixCrossfade, SubmixBalance, SubmixInterleave (ordered mono list), Analjoin (ordered analysis list), SpecClean (two or three analysis roles), FormantsVocode and Specenv (carrier, envelope source), MorphBridge, MorphGlide, MorphMorph, Newmorph, CombineCross, CombineDiff, CombineInterleave, CombineMax, CombineMean, Specross, Specsphinx, Spectwin, CombineSum, Mchstereo (ordered stereo list), Panorama (ordered mono list) |
| **Source regions** | Repeater, Tweet (exclude, seconds, 0 when empty), FofexExtract (excludefile, sample counts, modes 1 and 3) |
| **Source kept regions** | DVDWind |
| **Marker sequence** | ZigZag (mode 2) |
| **Segment boundaries**<br>sorted source times on the waveform | Doublets (segment starts), EnvSpeak (detected or cut list), Motor (source cuts, modes 2, 5, 8), RTX EnvSpeak (detected or cut list), Shrink (peak positions, mode 6), Sorter (predicted cuts, display only), Stutter (source cuts), Extspeak (detected or cut list, infile0), Distmark (marklist), DistmoreBright (marklist), DistmoreSegsbkwd (marklist), DistmoreSegszig (marklist, mode 1), WavesetScramble (cuts, modes 5–8, 11–14) |
| **Wave-table cycle** *(new)* | Rotor (infile) |
| **Pitch trace** *(new)*<br>pitch-brkpnt-data made by pvoc, repitch and ptobrk | PsowStretch, PsowDupl, PsowDelete, PsowStrtrans, PsowGrab, PsowSustain, PsowLocate, PsowCutatgrain, PsowChop, PsowFeatures, PsowSplit, PsowSpace, PsowReinforce, PsowSynth, PsowImpose, PsowInterleave (infile1 and infile2), PsowReplace (infile1 and infile2), Tweet, FofexExtract, Ptobrk (read-only view; min-pitch-dur from the page) |
| **FOF map** *(new)*<br>grains found by PSOW, chunks, grain lens, predicted output | PsowStretch (stretch per chunk), PsowDupl (repeats per chunk), PsowDelete (kept and deleted), PsowStrtrans (copies per chunk), PsowGrab (grabbed chunk, copies), PsowSustain (held chunk, predicted output), PsowLocate (grain reported), PsowCutatgrain (part kept), PsowChop (files and named grains), PsowFeatures (repeats, predicted output), PsowSplit (groups, grains moved closer), PsowSpace (stereo position per grain), PsowReinforce (added copies, output length), PsowSynth (shifted output (PSOW-014)), PsowImpose (grains of infile1, shifted output), PsowInterleave (both sounds, chunks used), PsowReplace (both sounds, chunks kept) |
| **Held grain** *(new)*<br>SUSTAIN2: start and end snapped to zero crossings | PsowSustain2 |

### Events, banks and streams

| Module | Used by |
|---|---|
| **Output events** | Repetitions, Sequence (pitch and gain), Sequence2 (slot, pitch, gain) |
| **Duration handle**<br>within Output events | Sequence (read-only), Sequence2 |
| **Ordered source bank** | Madrid, Motor (modes 3, 6, 9), PulserMulti, Sequence2, Tesselate, Extspeak (infile0 and new syllables), DistortInteract (infile1 and infile2: one Open button each, Swap), Bakup, Repair |
| **Transposition set** *(new)*<br>25 semitone slots | IterlineF (25 WAVs), RTX IterlineF (generated from one WAV) |
| **Repetition stream table** | RTX Ceracu, RTX Ceracu 2 |
| **Seeded event lanes** | RTX Ceracu, RTX Ceracu 2 |
| **Focus stream table** *(new)*<br>with beat map and placement view | Shifter (cycles) |
| **Speaker sets** *(new)*<br>spacedata | Pulser (mode 3), PulserMulti (mode 3) |
| **Speaker layout view** *(new)*<br>Flat, Spiral or Rings, path drawing and linked Position curve | Mchanpan (mode 1) |
| **Spatial timepoint editor** *(new)*<br>output timeline, exact table, insertion type and native file | Mchanpan (mode 1, panfile) |
| **Multichannel monitor** *(new)*<br>per-channel meters, solo and stereo fold-down | Mchanpan (modes 1–7, 9–10), Brownian, Crystal (modes 1–10), Mton, Mchstereo, StransMulti (modes 1–4), Mchanrev, Flutter, Mchiter (modes 1–2), Mchshred (modes 1–2), Mchzig (modes 1–2), FrameShift (modes 1–8), the six TRANSIT pages, the four TANGENT pages |
| **Stereo routing rows**<br>one integer channel per loaded sound | Mchstereo (ochandata) |
| **Crystal editor** *(new)*<br>3-D and front view, vertex table, presets, event score, envelope, source cycle | Crystal (vdat, process-specific) |
| **Transit editor** *(new)*<br>top view with path and beads, mode drawings, level and time view, sources by role, mixfile preview | TransitSimple, TransitFiltered, TransitDoppler, TransitDoplfilt, TransitSequence, TransitList (process-specific) |
| **Tangent mixfile result** *(new)*<br>CDP's mixfile played with newmix multichan; save unchanged or as ZIP with the sounds under their own names | TangentOnefile, TangentTwofiles, TangentSequence, TangentList, TangentPlus (process-specific) |
| **Mixfile editor (maquette)** *(new)*<br>sound blocks of a mixfile in time; Pan, Level or Free view (multichannel: Space, Level, Free; routes on a speaker ring); time and height zoom; tables of lines and sounds; mixfile text kept exact; Test, Get level, ZIP; ordered sounds, active-line selection, output layer, clipping and grid markers, additions and replacement lists, handoff | SubmixMix, SubmixTest, SubmixGetlevel, SubmixDummy, SubmixOngrid, SubmixAtstep, SubmixSync, SubmixSyncattack, SubmixAttenuate, SubmixPan, SubmixShuffle, SubmixSpacewarp, SubmixTimewarp, SubmixAddtomix, SubmixModel, NewmixMultichan, MultimixCreate (read-only role) (`cdp-lib/maquette.js`) |
| **MIDI file import** *(new)*<br>notes of a .mid file into a pitch editor | Every page with the Monophonic roll, Sequence, Sequence2, TEXTURE pages (reader) | **shared** |
| **Texture editor** *(new)*<br>notedata of the TEXTURE pages and TEXMCHAN: geometry diagram (pitch band, repeated line or rhythm, decoration ranges, group reach, motif and ornament ghosts; draggable), line roll with quarter tones, rhythm lane, motif and ornament rolls (length, level), harmony fields and sets, sound pitches, named lines, motifs and chords shared across texture pages, MIDI import | TextureSimple, TextureDecorated, TextureGrouped, TextureTimed, TextureTgrouped, TextureMotifs, TextureTmotifs, TextureOrnate, Texmchan (`cdp-lib/texture.js`) |
| **Brownian walk editor** *(new)*<br>exact walk before rendering: speaker ring, pitch corridor, level lane, seed gallery | Brownian (process-specific) |
| **Source cycle picker** *(new)*<br>region of a file as one waveform cycle, zero-crossing zoom, cut by sfedit zcut | Brownian (mode 1); Crystal has its own copy |
| **Cycle phase editor** | Tesselate |
| **Click onset table** | Clicknew |
| **Filter-bank table** *(new)*<br>pitch and level per band | Userbank (datafile), Iterated (datafile) |
| **Time-varying filter-bank table** *(new)*<br>bands at successive times, optional partials | Varibank (datafile), Varibank2 (datafile with partials) |
| **Spectrum editor** *(new)*<br>partial levels per timepoint, heat map, synced text | Newsynth (spectrum, modes 1–3), DistortHarmonic (harmonics-file, whole ratios only, unipolar, compact) |
| **Delay tap editor** *(new)*<br>time, gain and pan per tap, heard echoes, synced text | Tapdelay (taps), RTX Tapdelay (taps, heard levels) |

### Files, readouts and layers

| Module | Used by |
|---|---|
| **Analysis file source** *(new)*<br>mono .ana or .pvx with native frame metadata | PvocSynth, FturanalAnal, SpecinfoChannel, SpecinfoFrequency, SpecinfoWindowcnt, SpecinfoLevel, SpecinfoOctvu, SpecinfoPeak, SpecinfoPrint, SpecinfoReport, GetPartials, PeakExtract, BlurAvrg, BlurBlur, Caltrain, BlurChorus, BlurDrunk, BlurNoise, BlurScatter, Selfsim, BlurShuffle, BlurSpread, BlurSuppress, SuppressPartials, BlurWeave, FocusAccu, FocusExag, FocusFocus, FocusFold, FocusFreeze, FocusHold, FocusStep, Specfold, Superaccu, HiliteArpeg, HiliteBand, HiliteBltr, HiliteFilter, Glisten, HiliteGreq, HilitePluck, HiliteTrace, HiliteVowels, RepitchGetpitch, RepitchTransposef, StrangeGlis, StrangeInvert, StrangeShift, StrangeWaver, Analjoin, SpecBare, SpecClean, SpecCut, SpecGain, SpecGate, SpecGrab, SpecMagnify, FormantsGet, FormantsGetsee, FormantsPut, FormantsVocode, Specenv, Specfnu |
| **Pitch file source** *(new)*<br>CDP binary pitch file (.frq) as the source | RepitchSmooth, RepitchQuantise, RepitchSynth, RepitchVowels, RepitchApprox, RepitchExag, RepitchInvert, RepitchRandomise, RepitchVibrato, RepitchPchshift |
| **Pitch view** *(new)*<br>input trace, result, pitch set, mean pitch and transposition on one note axis | RepitchSmooth, RepitchQuantise, RepitchGenerate, RepitchTranspose, RepitchTransposef, RepitchSynth, RepitchVowels, RepitchCombine, RepitchCombineb, RepitchApprox, RepitchExag, RepitchInvert, RepitchRandomise, RepitchVibrato, RepitchPchshift |
| **Spectrum and pitch trace** *(new)*<br>analysis spectrogram with CDP's pitch on top, Hz and note axes, listen to original and pitch | RepitchGetpitch |
| **Interval map**<br>input and output semitone pairs | RepitchInvert |
| **Variation bias**<br>signed slew slider with an Equal position | RepitchRandomise |
| **Grouped mode menu**<br>native modes under Range, Contour and Both | RepitchExag |
| **Pitch data result** *(new)*<br>binary pitch or transposition file, unchanged | RepitchGetpitch, RepitchSmooth, RepitchQuantise, RepitchGenerate, RepitchCombine, RepitchCombineb, RepitchApprox, RepitchExag, RepitchInvert, RepitchRandomise, RepitchVibrato, RepitchPchshift |
| **Transposition file input**<br>TRANSPOSE[F] mode 4 input 2 | RepitchTranspose, RepitchTransposef |
| **Vowel lane** *(new)*<br>vowel timepoints, formants glide between | RepitchVowels |
| **Second pitch input** *(new)*<br>file or drawn input 2 | RepitchCombine, RepitchCombineb |
| **Spectral shift placement**<br>analysis spectrogram with editable SHIFT boundaries | StrangeShift |
| **Spectral band placement**<br>drag band edges over the measured analysis; per-band action-bit checkboxes, gain and transposition sliders; band response overlay | HiliteBand |
| **Binary pitch data source**<br>native REPITCH data on its analysis clock | PitchinfoConvert, PitchinfoHear, PitchinfoInfo, PitchinfoSee, PitchinfoZeros |
| **Pitch data display**<br>pseudo-WAV data on the pitch frame clock | PitchinfoSee |
| **Binary formant file**<br>native FORMANTS GET data | FormantsGet, FormantsPut, FormantsSee, OneformGet |
| **Formant reference**<br>second input as native formant data | FormantsPut, OneformPut, OneformCombine |
| **Formant display**<br>native pseudo-WAV for inspection | FormantsGetsee, FormantsSee |
| **Spectral level display**<br>pseudo-WAV data on the analysis clock | SpecinfoLevel |
| **Binary pitch file**<br>REPITCH GETPITCH mode 1 data | SpecBare, PitchAltharms, PitchOctmove |
| **Analysis file result** *(new)*<br>analysis or value file metadata and native download. Saves .ana and .pvx. Listen and Download WAV: pvoc synth once, kept until the next render. BLUR, FOCUS, HILITE, STRANGE, SPEC and FORMANTS keep the input format and add the transformation name | PvocAnal, BlurAvrg, BlurBlur, Caltrain, BlurChorus, BlurDrunk, BlurNoise, BlurScatter, Selfsim, BlurShuffle, BlurSpread, BlurSuppress, SuppressPartials, BlurWeave, FocusAccu, FocusExag, FocusFocus, FocusFold, FocusFreeze, FocusHold, FocusStep, Specfold, Superaccu, HiliteArpeg, HiliteBand, HiliteBltr, HiliteFilter, Glisten, HiliteGreq, HilitePluck, HiliteTrace, HiliteVowels, RepitchTransposef, StrangeGlis, StrangeInvert, StrangeShift, StrangeWaver, Analjoin, SpecBare, SpecClean, SpecCut, SpecGain, SpecGate, SpecGrab, SpecMagnify, FormantsPut, FormantsVocode, Specenv, MorphBridge, MorphGlide, MorphMorph, Newmorph, Newmorph2, PitchAltharms, PitchChord, PitchChordf, PitchOctmove, PitchPick, Spectune, PitchTransp, PitchTune, Tunevary, CombineCross, CombineDiff, CombineInterleave, CombineMake, CombineMake2, CombineMax, CombineMean, Specross, Specsphinx, Spectwin, CombineSum, Specfnu |
| **Morph analysis set**<br>numbered analysis outputs | Newmorph |
| **Peak morph result**<br>text or analysis by mode | Newmorph2 |
| **SPECTUNE mode result**<br>analysis or pitch report | Spectune |
| **SPECFNU mode result**<br>analysis, text or pseudo-WAV by mode | Specfnu, SpecfnuPlus |
| **Formant map** *(new)*<br>CDP formant tracks and pitch over the spectrogram, edited on the map | SpecfnuPlus |
| **Fly-by view** *(new)*<br>TANGENT events computed exactly before the render, on the speaker ring and a time strip; focus, direction, side, maxangle, skew by click and drag | TangentPlus |
| **Turntable view** *(new)*<br>SPIN motion computed exactly before the render: turning bar, speaker meters, edge strip with Doppler colour; RATE drawn by turning | SpinPlus |
| **Breaking plate view** *(new)*<br>CRUMBLE's channel groups on a disc at the shown time; ORIENT and stage boundaries by drag; measured output by group after the render | CrumblePlus |
| **Envelope cards** *(new)*<br>ETAB lines as envelope cards on a time ruler, edited by drag with CDP rules; FRACTURE stream spokes; mode 2 front view | FracturePlus |
| **Echo staircase** *(new)*<br>CASCADE clips and echo sets as blocks on the output channel lanes; cut times by click; measured levels after the render | CascadePlus |
| **Zigzag ribbon** *(new)*<br>MCHZIG read path (output time across, source time up); draw a zigzag by mode 1 rules and render it with mode 2; corners draggable | MchzigPlus |
| **Snake ring** *(new)*<br>FRAME SHIFT modes 1–2: speaker ring with the snake route; click speakers to draw it; input channels at a scrubbed time, computed exactly; computed and measured speaker strips | FrameShiftPlus |
| **WAV as a spectral source** *(new)*<br>a mono WAV in place of the native file: pvoc anal 1, then repitch getpitch 1 or formants get where the page needs pitch or formants. FFT points and overlap in the Source section | Every page listed under Analysis file source, SpecfnuPlus, Specav, Specvu, and the pages that load a pitch or formant file (REPITCH, PITCHINFO, CombineMake, CombineMake2, OneformCombine, OneformGet, FormantsSee) |
| **File or auxiliary table**<br>data file written or imported as text | Ceracu (counts), Doublets (segdur from markers), EnvSpeak (cut list), Madrid (seqfile), Motor (cuts), Pulser (spacedata), PulserMulti (spacedata), Repeater (datafile), Repetitions (timesfile), Rotor (env), RTX EnvSpeak (cut list), Sequence (score), Sequence2 (score), Shifter (cycles), Shrink (peaktimes), Stutter (cuts), Tesselate (datafile), ZigZag (timefile), Userbank (datafile), Clicknew (onsets), Clicks (plain-text clickfile), Chord, Multisynth, Newscales, PulserSynth, Synfilt, RTX Synfilt, Tsconvert, TsOscil, TsTrace, Vfilters (pitch list), Logistic (R and timestep range files), Extspeak (pattern, targets, cut file), Fastconv (FIR coefficients), Peakchop (breakpoints), Reverb (reflections and delays), Roomverb (reflections), RTX Chord, DistortEnvel (envfile), DistortPulsed (env, transp), DistortShuffle (domain-image, on the command line), Batchexpand (template, values), HousekeepExtract (retired mode 5), Sort (list), Brktoenv, Create, Cyclic, Dbtoenv, Dbtogain, Gaintodb, Impose, Replace, Replot, Reshape, Scaled, Spike, Timegrid, Tremolo, Warp, SqueezedTremolo, PsowChop (time-grain pairs), PsowReinforce (harmonic-level pairs), PsowSynth (oscillator data, per mode), FofexConstruct (fofinf; opened from FOFEX EXTRACT with the fofbank), Mchstereo (ochandata), Flutter (chanseq), Mchzig (timefile), FrameShift (snake, reorient, chaninfo), Mchanpan (speaker sequence, maps), Panorama (lspk_positions), Specfnu (filter, mapping, pitch-field data), SubmixOngrid, SubmixSync, SubmixSyncattack, SubmixPan |
| **Envelope asset input** | Envtobrk, Envtodb, Impose, Replace, Reshape (read-only contour and loaded duration), CombineMake, CombineMake2 |
| **CREATE envelope graph** | Create (synchronised time/level graph and native text) |
| **Binary envelope result** | Brktoenv, Create, Cyclic, Dbtoenv, Extract, Reshape |
| **Peak-count result** | Replot, Reshape, Warp |
| **Data files panel** | PsowStretch, PsowDupl, PsowDelete, PsowStrtrans, Bank, Chirikov, Expdecay, Extspeak, Fastconv, Fixed, Fractal, Lohi, Newsynth, Peakchop, Phasing, Reverb, Roomresp, Roomverb, Sweeping, Tapdelay, Userbank, Variable, Varibank, Varibank2, Vfilters, Bakup, Batchexpand, Bundle, Chanphase, Chans, Copy, Deglitch, Disk, Endclicks, Gate, HousekeepExtract, HousekeepGate, Pairex, Remove, Repair, Respec, Sort, Tostereo, RTX Tapdelay, Attack, Brktoenv, Create, Curtail, Cyclic, Dbtoenv, Dbtogain, Dovetail, Envtobrk, Envtodb, Extract, Flatten, Gaintodb, Impose, Pluck, Replace, Replot, Reshape, Scaled, Spike, Swell, Timegrid, Topantail2, Tremenv, Tremolo, Warp, SqueezedTremolo, PsowGrab, PsowSustain, PsowSustain2, PsowCutatgrain, PsowChop, PsowInterp, PsowFeatures, PsowSplit, PsowSpace, PsowReinforce, PsowSynth, PsowImpose, PsowInterleave, PsowReplace, Tweet, FofexExtract, FofexConstruct, SubmixBalance (-k breakpoint file), RepitchSmooth, RepitchQuantise, RepitchGenerate, RepitchTransposef, Mchstereo, StransMulti, Flutter, Mchiter, Mchzig, FrameShift, Panorama, Specfnu, SubmixOngrid, SubmixPan |
| **Event prediction** *(new)* | Rotor (predicted events), Shifter (beat map, placement) |
| **Derived readout** | Baktobak, Bounce, Ceracu, DVDWind (clip count), Freeze, Hover (splice limit), Iterate, Loop, Motor (pulse diagram), Rotor (table length), Scrub, ZigZag (travel time), Bank, Bankfrqs, Fixed, Lohi, Sweeping, Phasing, Varibank, Varibank2, Iterated (repeats, buffer setting), Phasor, Chirikov (pitch range written), Logistic (R per file), Fractal (elements, pattern length), Expdecay, Roomresp, Tapdelay (output scale, heard levels), RTX Tapdelay (computed tapgain and mix), SubmixInterleave (output channel count) |
| **Result file set** *(new)*<br>several output files | EnvSpeak (modes 10, 22), RTX EnvSpeak (modes 10, 22), Shrink (modes 5–6, full mix, ZIP), Newscales, Distcut (out0.wav …), Chans, Copy, HousekeepExtract (mode 1), HousekeepGate, Repair, Sort, Timegrid, PsowChop (out.wav, out_001.wav …), FofexExtract (mode 1 fofbank + fofinfo, ZIP, Open in FOFEX CONSTRUCT; mode 3 out0.wav …) |
| **Printed result** | Findpan, Loudness (mode 7), Speed (modes 3–4), Retime (mode 11), SndinfoChandiff, SndinfoDiff, SndinfoFindhole, SndinfoLen, SndinfoLens, SndinfoLoudchan, SndinfoMaxsamp, SndinfoMaxsamp2, SndinfoProps, SndinfoSmptime, SndinfoSumlen, SndinfoTimediff, SndinfoTimesmp, SndinfoUnits, SndinfoZcross, SearchSigstart, GrainCount, GrainAssess, PsowLocate, Chxformat, Njoin, Rmsinfo, Sfprops, SubmixTest, SubmixGetlevel (mode 1), SubmixFileformat (usage-only exit) |
| **Pan lane** | Space, Scaledpan, Dshift, SubmixPan |
| **Text result** | Tsconvert (converted text), Bankfrqs, Vfilters (file set), Filtrage (VARIBANK datafile), Chirikov (modes 3–4), Logistic (file set), Peakchop (mode 2 envelope), Roomresp (early reflections), DistortCyclecnt (printed count), Batchexpand, Bundle, HousekeepExtract (mode 6), Sort, Create, Dbtogain, Envtobrk, Envtodb, Extract, Gaintodb, Replot, PsowLocate (printed grain start), Ptobrk (pitch-brkpnt-data), Panorama (native mixfile), Specfnu (modes 7, 21, 22), SubmixTest, SubmixGetlevel, SubmixFileformat, SubmixDummy, SubmixOngrid, SubmixAtstep, SubmixSync, SubmixSyncattack, SubmixAttenuate, SubmixPan, SubmixShuffle, SubmixSpacewarp, SubmixTimewarp, SubmixAddtomix, SubmixModel |
| **Chord view**<br>pitch only or pitch with level, snapped or microtonal | Userbank (filter bands), Bank, Bankfrqs (read-only), Varibank (selected line), Varibank2 (selected line), Iterated (filter bands), Chord and RTX Chord (pitch only), RepitchQuantise (q-set, pitch only) |
| **Chord input**<br>note names and numeric text | Chord, RTX Chord |
| **Filter bank preview** *(new)*<br>computed bands, read-only | Bank, Bankfrqs |
| **Filter response plot** *(new)*<br>computed from the CDP filter equations; level zoom, source spectrum average or at the cursor | Userbank, Variable, Fixed (handle frq), Lohi (handles pass and stop), Sweeping (at the cursor), Phasing, Iterated (one pass of the bank) |
| **Sweep path** *(new)*<br>frequency of an oscillating filter over time, computed with the CDP rule | Sweeping |
| **Packet view** *(new)*<br>one phasing packet at the cursor, computed with the CDP rule | Phasor |
| **Engine-fault layer** | EnvSpeak (ENVSPEAK-001, -002), Variable (VARIABLE-002), Wave (WAVE-001), Clicknew (CLICKNEW-001, -002), Noise (WAVE-001), Silence (WAVE-001, SILENCE-001), Clicks (CLICKS-001, -002, -004), Chord and RTX Chord (CHORD-002), Impulse, Multiosc, Newscales, Newsynth, PulserSynth (PULSERSYNTH-001 fixed-spectrum option, -002, -003), Synfilt (SYNFILT-003), Synspline, Tsconvert, TsOscil (TSOSCIL-001), Bank (BANK-003), Sweeping (SWEEPING-003, follows the sweep path), Varibank (VARIBANK-002), Varibank2 (VARIBANK-002, VARIBANK2-002), Iterated (ITERATED-001, -002), Fastconv (FASTCONV-001), Reverb (REVERB-001, -002), Roomresp (ROOMRESP-001 to -003), DistortHarmonic (DISTORT-023), Batchexpand, Copy, HousekeepExtract, Pairex, Curtail, Replot, Reshape, Warp |
| **Named file list** | Bakup, Batchexpand, Bundle, Copy, Disk, Remove, Repair, Sort |
| **Output file list** | Chans, Copy, HousekeepExtract, HousekeepGate, Repair, Sort |
| **Time/value file plot** *(new)*<br>numbered time/value files drawn together, text and ZIP unchanged | Strands, Refocus, Spacedesign |
| **Spectral text windows** *(new)*<br>one window of a native text analysis at a time, slider and plot | Specanal, Specav, Specvu |
| **Spectrum input/output overlay** *(new)*<br>input and output frequency/amplitude pairs on one graph | Cubicspline, Notchinvert, Peakiso |
| **Generated analysis result** *(new)*<br>analysis made from text data: download, Listen, WAV | SpectrumFixed, SpectrumLines |
| **Ordered pattern files** *(new)*<br>event patterns in order, and a plot of the resulting events | Unknot |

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
| **Create** | Fixed number · Choice · File or auxiliary table · CREATE envelope graph · Text result · Binary envelope result · Data files panel |
| **Curtail** | Fixed number · Choice · Engine-fault layer · Data files panel |
| **Cyclic** | Fixed number · Choice · Type 1 curve · numeric · Output timeline · File or auxiliary table · Binary envelope result · Data files panel |
| **Dbtoenv** | Fixed number · Type 1 curve · numeric · Output timeline · File or auxiliary table · Binary envelope result · Data files panel |
| **Dbtogain** | Type 1 curve · numeric · Output timeline · File or auxiliary table · Text result · Data files panel |
| **DistortAverage** | Fixed number (-m) · Integer (-s) · Type 1 curve · numeric (cyclecnt, source clock) |
| **DistortCyclecnt** | Text result (printed count) |
| **DistortDelete** | Integer (-s) · Choice (3 modes) · Type 1 curve · numeric (cyclecnt, source clock) |
| **DistortDivide** | Boolean (-i) · Type 1 curve · numeric (N, source clock) |
| **DistortEnvel** | Choice (4 modes, envfile drawn or text) · Boolean (-t, -e on/off) · Type 1 curve · numeric (cyclecnt, troughing, exponent, source clock) · Event envelope (envfile drawn, spline, mode 4) · File or auxiliary table (envfile) |
| **DistortFilter** | Integer (-s) · Choice (3 modes) · Type 1 curve · numeric (freq, freq1, freq2, source clock) |
| **DistortFractal** | Fixed number (-p) · Type 1 curve · numeric (scaling, loudness, source clock) |
| **DistortHarmonic** | Fixed number (-p) · Spectrum editor (harmonics-file, whole ratios only, unipolar, compact) · Engine-fault layer (DISTORT-023) |
| **DistortInteract** | Choice (2 modes) · Ordered source bank (infile1 and infile2: one Open button each, Swap) |
| **DistortInterpolate** | Integer (-s) · Type 1 curve · numeric (multiplier, source clock) |
| **DistortMultiply** | Boolean (-s) · Type 1 curve · numeric (N, source clock) |
| **DistortOmit** | Integer (B) · Type 1 curve · numeric (A, source clock) |
| **DistortOverload** | Choice (2 modes) · Type 1 curve · numeric (clip level, depth, freq, source clock) |
| **DistortPitch** | Integer (-s) · Type 1 curve · numeric (octvary, cyclelen, source clock) |
| **DistortPulsed** | Fixed number · Integer (mode 3) · Choice (3 modes, env, transp) · Boolean (-s, -e) · Type 1 curve · numeric (frq, impulse clock) · Output timeline (dur) · File or auxiliary table (env, transp) |
| **DistortReform** | Choice (8 modes) · Type 1 curve · numeric (exaggeration, source clock) |
| **DistortRepeat** | Integer (-s) · Type 1 curve · numeric (multiplier, cyclecnt, source clock) |
| **DistortRepeat2** | Integer (-s) · Type 1 curve · numeric (multiplier, cyclecnt, source clock) |
| **DistortReplace** | Integer (-s) · Type 1 curve · numeric (cyclecnt, source clock) |
| **DistortReplim** | Fixed number (-f) · Integer (-s) · Type 1 curve · numeric (multiplier, cyclecnt, source clock) |
| **DistortReverse** | Type 1 curve · numeric (cyclecnt, source clock) |
| **DistortShuffle** | Integer (-s) · Type 1 curve · numeric (cyclecnt, source clock) · File or auxiliary table (domain-image, on the command line) |
| **DistortTelescope** | Integer (-s) · Boolean (-a) · Type 1 curve · numeric (cyclecnt, source clock) |
| **Clip** | Fixed number (level, fraction) · Choice (2 modes) |
| **Quirk** | Fixed number (powfac) · Choice (2 modes) |
| **Distcut** | Fixed number (-c) · Choice (2 modes) · Type 1 curve · numeric (cyclecnt, cyclestep, exp, source clock) · Result file set (out0.wav …) |
| **Distmark** | Choice (2 modes) · Boolean (-f, -t, -a) · Type 1 curve · numeric (unitlen, tstretch, rand, gain, source clock) · Segment boundaries (marklist) |
| **DistmoreBright** | Fixed number (-s) · Choice (3 modes) · Boolean (-d) · Segment boundaries (marklist) |
| **DistmoreDouble** | Integer (mult) |
| **DistmoreSegsbkwd** | Choice (9 modes) · Segment boundaries (marklist) |
| **DistmoreSegszig** | Fixed number (dur, -s, -p) · Integer (repets) · Choice (3 modes) · Boolean (-l) · Type 1 curve · numeric (repets, prop, mode 1, source clock) · Segment boundaries (marklist, mode 1) |
| **Distortt** | Fixed number (offset, dur) · Integer (gpcnt, rpt) · Boolean (-t) |
| **Distrep** | Fixed number (-s) · Integer (-k) · Choice (2 modes) · Type 1 curve · numeric (multiplier, cyclecnt, source clock) |
| **Distshift** | Integer (grpcnt, shift) · Choice (2 modes) |
| **WavesetScramble** | Integer (seed, -c) · Choice (14 modes) · Type 1 curve · numeric (trns, atten, output clock) · Output timeline (dur, modes 1–2) · Segment boundaries (cuts, modes 5–8, 11–14) |
| **Splinter** | Fixed number (target, p1, p2, -s, -p, -f, -d) · Integer (wcnt, shrcnt, ocnt, -e) · Choice (4 modes, -i / -I) · Type 1 curve · numeric (rand, shrand, source clock) |
| **Distwarp** | Choice (2 modes) · Type 1 curve · numeric (warp, wavesetcnt, source clock) |
| **Doublets** | Integer · Boolean · Type 1 curve · numeric (segdur, source clock) · Segment boundaries (segment starts) · File or auxiliary table (segdur from markers) |
| **Dovetail** | Fixed number · Choice · Data files panel |
| **Drunk** | Fixed number · Integer · Choice (modes) · Type 1 curve · numeric · Type 2 curve · source point (loc) · Type 3 curve · source span (ambitus around loc) · Output timeline |
| **DVDWind** | Type 1 curve · numeric (source clock) · Source kept regions · Derived readout (clip count) |
| **EnvSpeak** | Fixed number · Integer · Choice (25 modes) · Boolean · Type 1 curve · numeric (source clock) · Per-segment curve reading · Segment boundaries (detected or cut list) · File or auxiliary table (cut list) · Result file set (modes 10, 22) · Engine-fault layer (ENVSPEAK-001, -002) |
| **RTX EnvSpeak** (RTX) | Fixed number · Integer · Choice (25 modes) · Boolean · Type 1 curve · numeric (source clock) · Per-segment curve reading · Segment boundaries (detected or cut list) · File or auxiliary table (cut list) · Result file set (modes 10, 22) |
| **Envtobrk** | Fixed number · Text result · Envelope asset input · Data files panel |
| **Envtodb** | Fixed number · Text result · Envelope asset input · Data files panel |
| **Extract** | Fixed number · Choice · Text result · Binary envelope result · Data files panel |
| **Expdecay** | Fixed number · Source interval (decay start and end) · Derived readout · Data files panel · Engine notes (EXPDECAY-001) |
| **Extspeak** | Fixed number · Integer · Choice (18 modes) · Boolean · Type 1 curve · numeric (N, gain) · Per-segment curve reading · Segment boundaries · Ordered source bank · File or auxiliary table (pattern, targets) |
| **Fastconv** | Fixed number · Choice (WAV or TXT) · Boolean · Impulse response WAV · File or auxiliary table (FIR coefficients) · Data files panel · Engine-fault layer (FASTCONV-001) |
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
| **Newsynth** | Fixed number · Integer · Choice · Boolean · Type 1 curve · numeric · Output timeline · Monophonic roll · Glissando curve · Spectrum editor (spectrum) · Engine-fault layer |
| **Noise** | Choice (sample rate) · Integer (channels) · Boolean (output format) · Type 1 curve (amplitude) · Output timeline · Engine-fault layer |
| **Peakchop** | Fixed number · Choice (2 modes) · Type 1 curve · numeric (source clock in mode 2) · Output timeline (mode 1) · File or auxiliary table (breakpoints) · Text result (mode 2) · Data files panel · Engine notes (PEAKCHOP-001 to -003) |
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
| **Reshape** | Fixed number · Integer · Choice · Type 1 curve · numeric · Output timeline · File or auxiliary table · Engine-fault layer · Envelope asset input (contour and duration) · Binary envelope result · Peak-count result · Data files panel |
| **Reverb** | Fixed number · Integer (channels) · Boolean · File or auxiliary table (early reflections and filter delays) · Data files panel · Engine-fault layer (REVERB-001, -002) |
| **Roomresp** | Fixed number · Integer (nrefs) · Text result (reflections) · Derived readout · Data files panel · Engine-fault layer (ROOMRESP-001 to -003) |
| **Roomverb** | Fixed number · Integer (channels) · Choice (room size) · Boolean · File or auxiliary table (early reflections) · Data files panel · Engine notes (ROOMVERB-001) |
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
| **Synfilt** | Fixed number · Integer · Choice · Boolean · Type 1 curve · numeric · Output timeline · Monophonic roll · Glissando curve · File or auxiliary table · Engine-fault layer (SYNFILT-003) |
| **RTX Synfilt** (RTX) | Fixed number · Integer · Choice · Boolean · Type 1 curve · numeric · Output timeline · Monophonic roll · Glissando curve · File or auxiliary table |
| **Synspline** | Integer · Boolean · Type 1 curve · numeric · Output timeline · Monophonic roll · Glissando curve · Engine-fault layer |
| **Tapdelay** | Fixed number · Boolean · Delay tap editor (taps) · Data files panel · Derived readout · Engine notes (TAPDELAY-001 to -005) |
| **RTX Tapdelay** (RTX) | Fixed number · Boolean · Delay tap editor (taps, heard levels, always stereo) · Data files panel · Derived readout (computed tapgain and mix) · Engine notes (handles TAPDELAY-002, -004, -005) |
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
| **PsowDelete** | Integer curve (propkeep) · Pitch trace · FOF map (kept and deleted) · Data files panel |
| **PsowDupl** | Integer curve (repeat-cnt) · Integer (segcnt) · Pitch trace · FOF map · Data files panel |
| **PsowStretch** | Type 1 curve · numeric (timestretch, source clock) · Integer (segcnt) · Pitch trace · FOF map · Data files panel |
| **PsowStrtrans** | Type 1 curve · numeric (timestretch, trans) · Integer (segcnt) · Pitch trace · FOF map · Data files panel |
| **PsowGrab** | Fixed number (time, gain) · Integer (segcnt) · Boolean (one chunk only) · Type 1 curve · numeric (density, spectrans, rand, output clock) · Output timeline (dur) · Source interval (time) · Pitch trace · FOF map (grabbed chunk) · Data files panel |
| **PsowSustain** | Fixed number (time) · Integer (segcnt) · Boolean (-s) · Type 1 curve · numeric (vibrato, transpos, gain) · Output timeline (dur) · Source interval (time) · Pitch trace · FOF map (held chunk) · Data files panel |
| **PsowSustain2** | Fixed number (start, end) · Integer (nudge) · Type 1 curve · numeric (vibrato) · Output timeline (dur) · Source interval (start, end) · Held grain · Data files panel |
| **PsowLocate** | Fixed number (time) · Source interval (time) · Pitch trace · FOF map (grain reported) · Printed result · Text result |
| **PsowCutatgrain** | Fixed number (time) · Choice (2 modes) · Source interval (time) · Pitch trace · FOF map (part kept) · Data files panel |
| **PsowChop** | Pitch trace · FOF map (files and named grains) · File or auxiliary table (time-grain pairs) · Result file set · Data files panel |
| **PsowInterp** | Fixed number (startdur, interpdur, enddur) · Type 1 curve · numeric (vibrato, tremolo) · Labelled sources (two grains, Swap) · Data files panel |
| **PsowFeatures** | Choice (2 modes) · Integer (segcnt) · Fixed number (attenuation) · Boolean (-a) · Type 1 curve · numeric (trans, vibrato, spectrans, hoarseness, subharmno, subharmamp, fof-stretching) · Pitch trace · FOF map (predicted output) · Data files panel |
| **PsowSplit** | Integer (subharmno) · Fixed number (uptrans, balance) · Pitch trace · FOF map (groups) · Data files panel |
| **PsowSpace** | Integer (subno) · Type 1 curve · numeric (separation, balance, hisuppress) · Pitch trace · FOF map (stereo positions) · Data files panel |
| **PsowReinforce** | Choice (2 modes) · File or auxiliary table (harmonic-level pairs) · Fixed number (-d, -w) · Boolean (-s) · Pitch trace · FOF map · Data files panel |
| **PsowSynth** | Choice (5 modes) · File or auxiliary table (oscillator data, follows the mode) · Type 1 curve · numeric (depth) · Pitch trace · FOF map (shifted output) · Data files panel |
| **PsowImpose** | Labelled sources (infile1, infile2) · Type 1 curve · numeric (depth) · Fixed number (wsize, gate) · Pitch trace · FOF map (shifted output) · Data files panel |
| **PsowInterleave** | Labelled sources (infile1, infile2) · Integer (grplen) · Type 1 curve · numeric (bias, bal, weight) · Pitch trace ×2 · FOF map ×2 (chunks used) · Data files panel |
| **PsowReplace** | Labelled sources (infile1, infile2) · Integer (grpcnt) · Pitch trace ×2 · FOF map ×2 · Data files panel |
| **Tweet** | Pitch trace · Source regions (exclude) · Choice (3 modes) · Fixed number (minlevel) · Type 1 curve · numeric (pkcnt, frq, chirp) · Boolean (-w) · Data files panel |
| **FofexExtract** | Pitch trace · Source regions (excludefile, samples) · Choice (3 modes) · Fixed number (minlevel, time) · Integer (fofcnt) · Boolean (-w) · Result file set (fofbank + fofinfo; out0.wav …) · Data files panel |
| **FofexConstruct** | Choice (7 modes) · Type 1 curve · numeric (pbrk, env) · Output timeline · Fixed number (gain, minf, maxf, minl, maxl) · Integer (f1–f3) · Boolean (-n) · File or auxiliary table (fofinf) · Data files panel |
| **Ptobrk** | Pitch trace (read-only) · Fixed number (min-pitch-dur) · Text result |

### SUBMIX

| Transformation | Modules |
|---|---|
| **SubmixMerge** | Labelled sources (sndfile1, sndfile2, Swap) · Fixed number (-s stagger, -j skip, -k skew, -b start, -e end) · Engine notes (SUBMIX-001, -002) |
| **SubmixCrossfade** | Labelled sources (sndfile1, sndfile2, Swap) · Choice (two modes) · Fixed number (-s stagger, -b begin, -e end, -p powfac in mode 2) · Engine notes (SUBMIX-003) |
| **SubmixBalance** | Labelled sources (sndfile1, sndfile2, Swap) · Fixed number (-b start, -e end) · Type 1 curve · numeric (-k balance, source clock) · Data files panel · Engine notes (SUBMIX-004, -005) |
| **SubmixInterleave** | Labelled sources (ordered mono list) · Derived readout (output channel count) · Engine notes (SUBMIX-006, -007) |
| **SubmixMix** | Mixfile editor (maquette: Pan / Level / Free views, tables of lines and sounds, line inspector, mixfile text, Test, Get level, ZIP) · Fixed number (-s START, -e END) · Common settings (-g attenuation) · Boolean (-a) · Engine notes (SUBMIX-011) |


### TEXTURE

| Transformation | Modules |
|---|---|
| **TextureSimple** | Choice (modes 1–5) · Ordered source bank (mono) · Texture editor (diagram: pitch band MINPICH–MAXPICH and density; Harmony; Sounds) · Type 1 curve (packing, scatter, grid, sound range, gain, duration, pitch range, -a -p -s) · Integer (omit, -r seed) · Boolean (-w, -c, -p) · Data files (notedata) · Result player · Engine notes (TEXTURE-001) |
| **TextureDecorated** | Choice (modes 1–5; DECORATED, PREDECOR, POSTDECOR) · Ordered source bank (mono) · Texture editor (diagram: line repeated every skiptime with decoration ranges; Line roll; Harmony; Sounds) · Fixed number (skiptime) · Type 1 curve (group size, spacing, pitch range, gains, -a -p -s) · Choice (spacing type, contour, centring) · Boolean (-w, -d, -i, -h, -e, -k) · Data files (notedata) · Result player · Engine notes (TEXTURE-001, -002, -003) |
| **TextureGrouped** | Choice (modes 1–5) · Ordered source bank (mono) · Texture editor (diagram: pitch band, onsets, group reach; Harmony; Sounds) · Type 1 curve (onsets, sound range, gain, duration, pitch range, group size, spacing, range, -a -p -s) · Choice (gpspace, contour 0–6) · Boolean (-w, -d, -i) · Data files (notedata) · Result player |
| **TextureTimed** | Choice (modes 1–5) · Ordered source bank (mono) · Texture editor (diagram: pitch band, rhythm repeats; Rhythm lane; Harmony; Sounds) · Fixed number (skiptime) · Type 1 curve · Boolean (-w) · Data files (notedata) · Result player · Engine notes (TEXTURE-004) |
| **TextureTgrouped** | As TextureTimed, plus group parameters (size, spacing, range, contour 0–6, gpspace) and -d, -i; diagram: group reach |
| **TextureMotifs** | Choice (modes 1–5; MOTIFS, MOTIFSIN) · Ordered source bank (mono) · Texture editor (diagram: pitch band, onsets, motif ghosts; Motifs roll with length and level; Harmony; Sounds) · Type 1 curve (onsets, multlo, multhi, …) · Choice (gpspace, contour) · Boolean (-w, -d, -i) · Data files (notedata) · Result player |
| **TextureTmotifs** | As TextureMotifs with a Rhythm lane and Fixed number (skiptime) in place of packing and scatter (TMOTIFS, TMOTIFSIN) · Engine notes (TEXTURE-004) |
| **TextureOrnate** | Choice (modes 1–5; ORNATE, PREORNATE, POSTORNATE) · Ordered source bank (mono) · Texture editor (diagram: line repeats with ornament ghosts; Line roll; Ornaments roll with length and level; Harmony; Sounds) · Fixed number (skiptime) · Type 1 curve · Choice (gpspace, contour 0–8) · Boolean (-w, -d, -i, -h, -e) · Data files (notedata) · Result player · Engine notes (TEXTURE-004) |
### PVOC

| Transformation | Modules |
|---|---|
| **PvocAnal** | Choice (mode and output format) · Integer (points and overlap) · Analysis file result · Engine notes (PVOC-001, -003) |
| **PvocExtract** | Integer (points, overlap and channel bounds) · Choice (dochans) · Boolean (float WAV) · Engine notes (PVOC-001, -002) |
| **PvocSynth** | Analysis file source · Result player · Engine notes (PVOC-003, -004) |
| **FturanalAnal** | Analysis file source · Choice (mode) · Fixed number (rand) · File or auxiliary table (marklist) · Text result · Data files panel · Engine notes (FTURANAL-001) |
| **FturanalSynth** | Choice (mode) · Fixed number (splicelen) · File or auxiliary table (feature file) · Data files panel · Engine notes (FTURANAL-002, -003) |

### SPECINFO

| Transformation | Modules |
|---|---|
| **SpecinfoChannel** | Analysis file source · Fixed number · Printed result · Text result |
| **SpecinfoFrequency** | Analysis file source · Integer · Printed result · Text result |
| **SpecinfoWindowcnt** | Analysis file source · Printed result · Text result |
| **SpecinfoLevel** | Analysis file source · Spectral level display |
| **SpecinfoOctvu** | Analysis file source · Fixed numbers · Text result |
| **SpecinfoPeak** | Analysis file source · Fixed numbers · Boolean · Text result |
| **SpecinfoPrint** | Analysis file source · Fixed number · Integer · Text result |
| **SpecinfoReport** | Analysis file source · Choice · Integer · Boolean · Type 1 curves · Data files panel · Text result |
| **GetPartials** | Analysis file source · Choice · Fixed numbers · Boolean · Text result |
| **PeakExtract** | Analysis file source · Choice · Fixed numbers · Boolean · Text result |

### SPECFNU

| Transformation | Modules |
|---|---|
| **Specfnu** | Analysis file source · Choice (23 modes) · Fixed number · Integer · Boolean · Type 1 curve · File or auxiliary table (filter data, interval map, pitch field) · Analysis file result with Listen · Text result (7, 21, 22) · WAV result (20) · Data files panel · Engine notes (SPECFNU-001 to -006) |
| **SpecfnuPlus** | Analysis file source (WAV) · Formant map · Choice (all modes except 20) · the controls of Specfnu (shared definition `specfnu-common.js`) · SPECFNU mode result |

### BLUR

| Transformation | Modules |
|---|---|
| **BlurAvrg** | Analysis file source · Analysis file result · Type 1 integer curve · Data files panel · Engine notes |
| **BlurBlur** | Analysis file source · Analysis file result · Type 1 integer curve · Data files panel |
| **Caltrain** | Analysis file source · Analysis file result · Fixed numbers |
| **BlurChorus** | Analysis file source · Analysis file result · Choice · Type 1 curves · Data files panel |
| **BlurDrunk** | Analysis file source · Analysis file result · Integer · Fixed numbers · Boolean · Engine notes (BLUR-002, -003) |
| **BlurNoise** | Analysis file source · Analysis file result · Type 1 curve · Data files panel |
| **BlurScatter** | Analysis file source · Analysis file result · Type 1 curves · Booleans · Data files panel |
| **Selfsim** | Analysis file source · Analysis file result · Integer |
| **BlurShuffle** | Analysis file source · Analysis file result · Mapping text · Integer |
| **BlurSpread** | Analysis file source · Analysis file result · Choice · Integer · Boolean · Type 1 curve · Data files panel |
| **BlurSuppress** | Analysis file source · Analysis file result · Type 1 integer curve · Data files panel |
| **SuppressPartials** | Analysis file source · Analysis file result · File or auxiliary table · Fixed numbers · Integer · Data files panel |
| **BlurWeave** | Analysis file source · Analysis file result · File or auxiliary table · Data files panel |

### FOCUS

| Transformation | Modules |
|---|---|
| **FocusAccu** | Analysis file source · Analysis file result · Type 1 curves · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **FocusExag** | Analysis file source · Analysis file result · Type 1 curve · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **FocusFocus** | Analysis file source · Analysis file result · Choice · Integer · Boolean · Type 1 curves · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **FocusFold** | Analysis file source · Analysis file result · Type 1 curves · Boolean · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **FocusFreeze** | Analysis file source · Analysis file result · Choice · File or auxiliary table · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **FocusHold** | Analysis file source · Analysis file result · File or auxiliary table · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **FocusStep** | Analysis file source · Analysis file result · Fixed number · Engine notes (BLUR-002, HILITE-001..003) |
| **Specfold** | Analysis file source · Analysis file result · Choice · Integers · Boolean · Engine notes (BLUR-002, HILITE-001..003) |
| **Superaccu** | Analysis file source · Analysis file result · Choice · Type 1 curves · Boolean · File or auxiliary table · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |

### HILITE

| Transformation | Modules |
|---|---|
| **HiliteArpeg** | Analysis file source · Analysis file result · Choice · Type 1 curves · Fixed numbers · Boolean · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **HiliteBand** | Analysis file source · Analysis file result · Spectral band placement · File or auxiliary table · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **HiliteBltr** | Analysis file source · Analysis file result · Type 1 integer curves · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **HiliteFilter** | Analysis file source · Analysis file result · Choice · Type 1 curves · Fixed number · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **Glisten** | Analysis file source · Analysis file result · Type 1 curves · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **HiliteGreq** | Analysis file source · Analysis file result · Choice · File or auxiliary table · Boolean · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **HilitePluck** | Analysis file source · Analysis file result · Type 1 curve · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **HiliteTrace** | Analysis file source · Analysis file result · Choice · Type 1 curves · Boolean · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |
| **HiliteVowels** | Analysis file source · Analysis file result · File or auxiliary table · Fixed numbers · Data files panel · Engine notes (BLUR-002, HILITE-001..003) |

### STRANGE

| Transformation | Modules |
|---|---|
| **StrangeGlis** | Analysis file source · Choice · Integer · Boolean · Type 1 curve · Fixed numbers · Data files panel · Analysis file result · Engine notes (STRANGE-001, STRANGE-005, BLUR-002) |
| **StrangeInvert** | Analysis file source · Choice · Analysis file result · Engine notes (BLUR-002) |
| **StrangeShift** | Analysis file source · Spectral shift placement · Choice · Type 1 curves · Boolean · Data files panel · Analysis file result · Engine notes (STRANGE-002, BLUR-002) |
| **StrangeWaver** | Analysis file source · Choice · Type 1 curves · Fixed numbers · Data files panel · Analysis file result · Engine notes (STRANGE-003, STRANGE-004, BLUR-002) |

### SPEC

| Transformation | Modules |
|---|---|
| **Analjoin** | Analysis file source · Labelled sources (ordered analysis list) · Analysis file result |
| **SpecBare** | Analysis file source · Binary pitch file · Boolean · Analysis file result · Engine notes (SPEC-001, BLUR-002) |
| **SpecClean** | Analysis file source · Labelled sources (two or three analysis roles) · Choice · Fixed numbers · Analysis file result · Engine notes (SPEC-003, BLUR-002) |
| **SpecCut** | Analysis file source · Fixed numbers · Analysis file result · Engine notes (SPEC-003, BLUR-002) |
| **SpecGain** | Analysis file source · Type 1 curve · Data files panel · Analysis file result · Engine notes (SPEC-002, BLUR-002) |
| **SpecGate** | Analysis file source · Type 1 curve · Data files panel · Analysis file result |
| **SpecGrab** | Analysis file source · Fixed number · Analysis file result |
| **SpecMagnify** | Analysis file source · Fixed numbers · Analysis file result |

### PITCHINFO

| Transformation | Modules |
|---|---|
| **PitchinfoConvert** | Binary pitch data source · Fixed number · Text result · Engine notes (PITCHINFO-001) |
| **PitchinfoHear** | Binary pitch data source · Fixed number · Analysis file result · Engine notes (PITCHINFO-002) |
| **PitchinfoInfo** | Binary pitch data source · Printed result · Text result · Engine notes (PITCHINFO-003) |
| **PitchinfoSee** | Binary pitch data source · Choice · Fixed number · Pitch data display · Engine notes (PITCHINFO-004, PITCHINFO-005) |
| **PitchinfoZeros** | Binary pitch data source · Printed result · Text result · Engine notes (PITCHINFO-006) |

### FORMANTS

| **FormantsGet** | Analysis file source · Choice · Integer · Boolean · Binary formant file · Engine notes (FORMANTS-001) |
| **FormantsGetsee** | Analysis file source · Choice · Integer · Booleans · Formant display · Engine notes (FORMANTS-001, FORMANTS-002) |
| **FormantsPut** | Analysis file source · Binary formant file · Choice · Boolean · Fixed numbers · Analysis file result · Engine notes (FORMANTS-003, BLUR-002) |
| **FormantsSee** | Binary formant file · Boolean · Formant display |
| **Specenv** | Analysis file source · Labelled sources · Integer · Fixed number · Booleans · Analysis file result · Engine notes (FORMANTS-005, BLUR-002) |
| **FormantsVocode** | Analysis file source · Labelled sources · Choice · Integer · Boolean · Fixed numbers · Analysis file result · Engine notes (FORMANTS-001, FORMANTS-004, BLUR-002) |

### MULTICHANNEL

| Transformation | Modules |
|---|---|
| **Mchanpan** | Choice (modes 1–7, 9–10) · Integer · Fixed number · Boolean · Type 1 curve · Speaker layout view and Spatial timepoint editor (mode 1) · File or auxiliary table · Labelled sources (mode 6) · Data files panel · Multichannel monitor · Engine notes (MCHANPAN-001 to -007) |
| **Crystal** | Choice (10 modes) · Type 1 curve · numeric (rota, rotb, twidth, tstep, plo, phi) · Output timeline (dur) · Fixed number (-p, -s, -a, -P, -F, -S) · Crystal editor (vdat, source cycle, sfedit zcut) · Data files panel · Multichannel monitor · Result file set (mode 10) · Engine notes (CRYSTAL-001 to -005) |
| **TransitSimple** | Choice (5 modes) · Integer / half-value focus · numeric (dur, steps, max, dec)· Fixed number (-t, -d, -e, -m)  · Switch (-l) · Transit editor (path, levels, sources) · Multichannel monitor · Engine notes (TRANSIT-001 to -006) |
| **TransitFiltered** | Choice (5 modes) · Integer / half-value focus · numeric (dur, steps, max, dec, fdec)· Fixed number (-t, -d, -e, -m)  · Switch (-l) · Transit editor (path, levels, filtered copy made by filter lohi or loaded) · Multichannel monitor · Engine notes (TRANSIT-001 to -006) |
| **TransitDoppler** | Choice (5 modes) · Integer / half-value focus · numeric (dur, steps, max, dec)· Fixed number (-t, -d, -e, -m)  · Switch (-l) · Transit editor (path, levels, departure and in-between sounds made by modify speed or loaded) · Multichannel monitor · Engine notes (TRANSIT-001 to -006) |
| **TransitDoplfilt** | Choice (5 modes) · Integer / half-value focus · numeric (dur, steps, max, dec, fdec)· Fixed number (-t, -d, -e, -m)  · Switch (-l) · Transit editor (path, levels, four role sounds and in-between sounds, made or loaded) · Multichannel monitor · Engine notes (TRANSIT-001 to -006) |
| **TransitSequence** | Choice (5 modes) · Integer / half-value focus · numeric (dur, max, dec) · Switch (-l) · Transit editor (path, levels, source cards) · Multichannel monitor · Engine notes (TRANSIT-001 to -006) |
| **TransitList** | Choice (5 modes) · Integer / half-value focus · numeric (dur, max, dec) · Switch (-l) · Transit editor (path, levels, source cards, list file in the Data files panel) · Multichannel monitor · Engine notes (TRANSIT-001 to -006) |
| **Brownian** | Choice (2 modes) · Type 1 curve · numeric (att, dec, plo, phi, step, sstep, tick, -a, -m, -s, -d) · Fixed number (pstart, sstart) · Output timeline (dur) · Common settings (chans, Random seed) · Switch (-l) · Brownian walk editor · Source cycle picker (mode 1) · Multichannel monitor · Engine notes (BROWNIAN-001 to -006) |
| **Mton** | Integer (outchans) · Multichannel monitor |
| **Mchstereo** | Integer (ochans) · Fixed number (pregain) · Boolean (-s) · Labelled sources · Stereo routing rows (ochandata) · Data files panel · Multichannel monitor · Engine notes (MCHSTEREO-001 to -002) |
| **StransMulti** | Choice (4 modes) · Transposition curve (modes 1–2) · Monophonic roll (modes 1–2) · Boolean (-o, modes 1–2) · Fixed number (accel, goaltime, -s starttime) · Type 1 curve (vibfrq, vibdepth) · Data files panel · Multichannel monitor · Engine notes (STRANSMULTI-001) |
| **Mchanrev** | Fixed number (gain, roll_off, size, centre, spread) · Integer (count, outchans) · Multichannel monitor · Engine notes (MCHANREV-001 to -002) |
| **Flutter** | Fixed number (gain) · Boolean (-r) · Type 1 curve (freq, depth) · File or auxiliary table (chanseq) · Data files panel · Multichannel monitor · Engine notes (FLUTTER-001 to -003) |
| **Mchiter** | Choice (2 modes) · Integer (outchans, repetitions, seed) · Fixed number (gain) · Type 1 curve · Output timeline · Data files panel · Multichannel monitor · Engine notes (MCHITER-001, -002) |
| **Mchshred** | Choice (2 modes) · Integer (repeats, outchans) · Fixed number (chunklen, scatter) · Multichannel monitor · Engine notes (MCHSHRED-001) |
| **MultimixCreate** | Choice (modes 1–8) · Mixfile editor, read-only role (ordered sound list with ↑ ↓ + ✕, the mixfile CDP wrote in the maquette, Open in NEWMIX MULTICHAN, ZIP) · Fixed number · Integer · multimix then newmix multichan · Multichannel monitor |
| **Texmchan** | Choice (modes 1–5) · Ordered source bank (mono) · Texture editor (as TextureSimple) · Type 1 curve (onsets, sound range, gain, duration, pitch range, position and spread in channels, -a) · Integer (outchans 2–16, -r seed) · Boolean (-w, -c, -p, -z) · Data files (notedata) · Result player · Multichannel monitor · Engine notes (TEXMCHAN-001, -002) |
| **NewmixMultichan** | Mixfile editor (maquette: Space / Level / Free views, routes on a speaker ring, output channel count, tables of lines and sounds, line inspector, mixfile text, ZIP) · Fixed number (-s START, -e END) · Common settings (-g ATTENUATION) · Result player · Multichannel monitor · Engine notes (NEWMIX-001) |
| **Mchzig** | Choice (modes 1–2) · File or auxiliary table (timefile, mode 2) · Integer (outchans) · Fixed number (splicelen) · Boolean (-a) · Data files panel · Multichannel monitor · Engine notes (MCHZIG-001, -002) |
| **MchzigPlus** | Zigzag ribbon · Choice (modes 1–2) · File or auxiliary table (timefile, mode 2) · Integer (outchans) · Fixed number (splicelen) · Boolean (-a) · Data files panel · Multichannel monitor · Engine notes (MCHZIG-001, -002) |
| **FrameShift** | Choice (modes 1–8) · File or auxiliary table (snake, reorient, chaninfo) · Fixed number (mirrorplane) · Integer (swapA, swapB) · Boolean (-b) · Type 1 curve (rotation, rotation2, gain) · Data files panel · Multichannel monitor · Engine notes (FRAME-001, -002, -003) |
| **FrameShiftPlus** | Snake ring · Choice (modes 1–2) · File or auxiliary table (snake) · Fixed number (smear) · Type 1 curve (rotation, rotation2) · Data files panel · Multichannel monitor · Engine notes (FRAME-001, -002, -003) |
| **Panorama** | Choice (2 modes) · Labelled sources · File or auxiliary table (lspk_positions) · Integer (lspk_cnt, config) · Fixed number (width, offset, rand) · Boolean (-p, -q) · Data files panel · Text result (mixfile) · Engine notes (PANORAMA-001 to -003) |

| **Cascade** | Choice · Fixed number · Integer · Type 1 curve · Data files panel · Multichannel monitor · File or auxiliary table |
| **CascadePlus** | Echo staircase · Choice · Fixed number · Integer · Type 1 curve · Data files panel · Multichannel monitor · File or auxiliary table |
| **Crumble** | Choice · Fixed number · Integer · Type 1 curve · Data files panel · Multichannel monitor |
| **CrumblePlus** | Breaking plate view · Choice · Fixed number · Integer · Type 1 curve · Data files panel · Multichannel monitor |
| **Fracture** | Choice · Fixed number · Integer · Type 1 curve · Data files panel · Multichannel monitor · File or auxiliary table |
| **FracturePlus** | Envelope cards · Choice · Fixed number · Integer · Type 1 curve · Data files panel · Multichannel monitor · File or auxiliary table |
| **SpinQuad** | Choice · Fixed number · Integer · Type 1 curve · Data files panel · Multichannel monitor · Labelled sources |
| **SpinStereo** | Choice · Fixed number · Integer · Type 1 curve · Data files panel · Multichannel monitor |
| **SpinPlus** | Program menu (stereo, quad; `?program=`) · Turntable view · the controls of the plain SPIN pages (shared definition `spin-common.js`) · Labelled sources (QUAD) · Multichannel monitor · Data files panel |
| **TangentList** | Choice · Fixed number · Integer · Boolean · Type 1 curve · Labelled sources (multiple-input forms) · Tangent mixfile result (newmix multichan, ZIP with sounds) · Multichannel monitor · Data files panel |
| **TangentOnefile** | Choice · Fixed number · Integer · Boolean · Type 1 curve · Labelled sources (multiple-input forms) · Tangent mixfile result (newmix multichan, ZIP with sounds) · Multichannel monitor · Data files panel |
| **TangentPlus** | Program menu (onefile, twofiles, list, sequence; `?program=`) · Fly-by view · the controls of the plain TANGENT pages (shared definition `tangent-common.js`) · Tangent mixfile result · Multichannel monitor · Data files panel |
| **TangentSequence** | Choice · Fixed number · Integer · Boolean · Type 1 curve · Labelled sources (multiple-input forms) · Tangent mixfile result (newmix multichan, ZIP with sounds) · Multichannel monitor · Data files panel |
| **TangentTwofiles** | Choice · Fixed number · Integer · Boolean · Type 1 curve · Labelled sources (multiple-input forms) · Tangent mixfile result (newmix multichan, ZIP with sounds) · Multichannel monitor · Data files panel |

### MISC

CDP8 programs outside the CDP manuals.

| Transformation | Modules |
|---|---|
| **Iterfof** | Choice (4 modes, portamento) · Type 1 curve · Monophonic roll (modes 2, 4) · Output timeline · Fixed number · Integer · Data files panel · Engine notes |
| **Strands** | Choice (3 modes, 3D motion) · Type 1 curve · Output timeline · Fixed number · Integer · File or auxiliary table (thread counts, mode 3) · Time/value file plot · Result file set (mode 2) · Engine notes |
| **Refocus** | Choice (5 modes) · Type 1 curve · Output timeline · Integer · Fixed number · Time/value file plot · Engine notes |
| **Unknot** | Choice (3 modes) · Ordered pattern files · File or auxiliary table (combos) · Integer · Fixed number · Boolean · Text result · Printed result (mode 3) · Engine notes |
| **HfpermHfchords** | Choice (4 modes) · Chord input · File or auxiliary table · Integer · Fixed number · Boolean · Result file set (mode 2) · Text result (modes 3–4) · Engine notes |
| **HfpermHfchords2** | As HfpermHfchords, without the pitch range · Engine notes |
| **Frfractal** | Integer · Derived readout · Engine notes |
| **SpectrumFixed** | File or auxiliary table (spectrum, peak widths) · Fixed number · Integer · Choice · Boolean · Generated analysis result · Engine notes |
| **SpectrumFormat** | File or auxiliary table · Integer · Choice · Text result · Derived readout · Engine notes |
| **SpectrumLines** | Choice (2 modes) · File or auxiliary table · Fixed number · Integer · Generated analysis result (mode 1) · Text result (mode 2) · Engine notes |
| **Spacedesign** | Choice (3 modes) · Fixed number · Type 1 curve (width) · File or auxiliary table (edge times) · Time/value file plot · Engine notes |
| **Specanal** | Choice (10 modes) · Integer · Fixed number · Boolean · Analysis file result (mode 1) · Spectral text windows · Engine notes |
| **Specav** | Analysis file source (WAV) · Labelled sources (mode 2, analysis files) · Fixed number · Integer · Boolean · Spectral text windows · Engine notes |
| **Cubicspline** | File or auxiliary table · Integer · Choice · Boolean · Spectrum input/output overlay · Engine notes |
| **Notchinvert** | File or auxiliary table · Choice · Fixed number · Spectrum input/output overlay · Engine notes |
| **Peakiso** | File or auxiliary table · Choice · Fixed number · Spectrum input/output overlay · Engine notes |
| **Specvu** | Analysis file source (WAV) · Integer · Spectral text windows · Derived readout · Engine notes |

### M-C TOOLKIT

| Transformation | Modules |
|---|---|
| **Channelx** | Boolean per channel · Output basename · Result file set · Engine notes (CHANNELX-001) |
| **Chorder** | Channel order text · Multichannel monitor · Engine notes (CHORDER-001) |
| **Chxformat** | Choice · Speaker mask text · Printed result · Text result · Multichannel monitor · Engine notes (CHXFORMAT-001) |
| **Interlx** | Ordered source bank · Choice · Integer (silent entries after each source) · Multichannel monitor · Engine notes (INTERLX-001) |
| **Njoin** | Ordered source bank · Choice · Fixed number · Booleans · Data files panel (`filelist.txt`) · Printed report · Cue sheet · Multichannel monitor · Engine notes (NJOIN-001 to -003) |
| **Nmix** | Labelled sources · Booleans · Fixed number · Multichannel monitor · Engine notes (NMIX-001) |
| **Rmsinfo** | Boolean · Fixed numbers · Printed result · Text result · Engine notes (RMSINFO-001) |
| **Sfprops** | Choice · Printed result · Text result · Engine notes (SFPROPS-001) |
| **Abfdcode** | Ambisonic WAV source · Boolean (-x) · Multichannel monitor · Engine notes |
| **Copysfx** | Choice (sample type, WAV format) · Boolean · Multichannel monitor · Derived readout · Engine notes |

### HOUSEKEEP

| Transformation | Modules |
|---|---|
| **Bakup** | Ordered source bank · Named file list · Data files panel |
| **Batchexpand** | Choice · Integer · Named file list · File or auxiliary table · Text result · Engine-fault layer · Data files panel |
| **Bundle** | Choice · Named file list · Text result · Data files panel |
| **Chanphase** | Integer · Data files panel |
| **Chans** | Choice · Integer · Boolean · Result file set · Output file list · Data files panel |
| **Copy** | Choice · Integer · Boolean · Named file list · Output file list · Engine-fault layer · Data files panel |
| **Deglitch** | Fixed number · Boolean · Data files panel |
| **Disk** | Named file list · Text result · Data files panel · Engine notes
| **Endclicks** | Fixed number · Boolean · Data files panel |
| **Gate** | Choice · Fixed number · Data files panel |
| **HousekeepExtract** | Choice · Fixed number · Integer · Boolean · File or auxiliary table · Result file set · Output file list · Text result · Engine-fault layer · Data files panel |
| **HousekeepGate** | Choice · Integer · Boolean · Result file set · Output file list · Data files panel |
| **Pairex** | Integer · Engine-fault layer · Data files panel |
| **Remove** | Boolean · Named file list · Text result · Data files panel · Engine notes
| **Repair** | Integer · Ordered source bank · Named file list · Result file set · Output file list · Data files panel |
| **Respec** | Choice · Integer · Data files panel |
| **Sort** | Choice · Fixed number · Boolean · Named file list · File or auxiliary table · Text result · Output file list · Data files panel |
| **Tostereo** | Fixed number · Integer · Source interval · Data files panel |

## Notes on the mapping

- **Segment boundaries** covers every sorted list of source times edited on the waveform. The gestures differ by page: EnvSpeak (detected boundaries or a cut list; click adds, drag moves, Shift-click removes), Doublets (click adds, Shift-click removes), Motor and Stutter (Source cuts: click to hear an element, double-click to split, drag a cut), Shrink mode 6 (peak positions; click adds or selects, drag moves). Sorter only displays the predicted cuts. The row in the reference still describes the EnvSpeak version.
- **Source interval** with one handle (Baktobak join, Shrink mode 4 centre) uses the same marker code as the two-handle pages.
- **Choice** includes the mode selector on every page with more than one mode.
- **Derived readout** lists pages with a readout line or a computed display. Event prediction is listed separately.
- **Type 1 curve** entries are on output time unless marked *source clock*. Repeater accepts a value or time/value pairs typed into a field, with no graph.

Source files: `/mnt/project-files/library/defs/`, `/mnt/project-files/library/cdp-lib/cdp-lib.js`. Reference: `/mnt/project-files/CDP-interface-modules.md`, Named modules.


### REPITCH pitch-file utilities

| CDP transformations | Interface modules |
|---|---|
| RepitchAnalenv | Analysis source, Binary envelope result |
| Brktopi | File or auxiliary table, Pitch view, Pitch data result |
| RepitchCut | Pitch file source, Pitch view, Type 1 curve on both cut times, Data files, Pitch data result |
| RepitchFix | Pitch file source, Pitch view, Fixed number, Integer, Boolean, Pitch data result |
| RepitchInsertsil, RepitchInsertzeros | Pitch file source, Pitch view, Choice, File or auxiliary table, Data files, Pitch data result |
| RepitchInterp, RepitchNoisetosil, RepitchPitchtosil | Pitch file source, Pitch view, Pitch data result (Choice in INTERP) |
| RepitchPchtotext | Pitch file source, Pitch view, Text result |

### SPECNU · Plain transformations

| CDP transformations | Interface modules |
|---|---|
| FractalSpectrum | Analysis source, Second timeline, Monophonic roll, Type 1 curve, Data files, Analysis result |
| SpecnuClean, SpecnuSubtract | Labelled sources (analysis), Fixed number, Analysis result |
| Matrix | Source player, Choice, Integer, Boolean, File or auxiliary table, Data files, Result player, Text result |
| SpecnuRand, SpecnuRemove, SpecnuSqueeze | Analysis source, Type 1 curve, Data files, Analysis result (Choice in REMOVE) |
| SpecnuSlice, Specgrids | Analysis source, Result file set, Analysis result (SLICE also uses Choice, Type 1 curve and File or auxiliary table) |
| Speculate | Analysis source, Fixed number, Boolean, Result file set |

### SUBMIX · Plain transformations

| CDP transformations | Interface modules |
|---|---|
| SubmixFaders | Labelled sources, File or auxiliary table, Type 1 curve, Data files, Result player, Multichannel monitor |
| SubmixInbetween | Labelled sources, Choice, Integer, File or auxiliary table, Data files, Result file set, Multichannel monitor |
| SubmixInbetween2 | Labelled sources, Integer, Fixed number, Result file set, Multichannel monitor |
| SubmixMergemany | Labelled sources, Result player, Multichannel monitor |
| SubmixMix | Mixfile editor (maquette), Fixed number, Boolean, Result player |

### SUBMIX · Standard mixfile transformations

| CDP transformation | Interface modules |
|---|---|
| SubmixTest | Mixfile editor (maquette) · Printed result · Text result |
| SubmixGetlevel | Mixfile editor (maquette, clipping markers) · Choice (3 modes) · Fixed number (-s/-e seconds) · Printed result (1) · Text result · Engine notes (SUBMIX-013, -014) |
| SubmixFileformat | Printed result (usage-only exit) · Text result · link to SUBMIX MIX |
| SubmixDummy | Mixfile editor (maquette, ordered sounds) · Choice (3 modes) · Text result |
| SubmixOngrid | Mixfile editor (maquette, ordered sounds and grid markers) · File or auxiliary table (grid) · Data files panel · Text result |
| SubmixAtstep | Mixfile editor (maquette, ordered sounds) · Fixed number (STEP) · Text result |
| SubmixSync | Mixfile editor (maquette, list or mixfile) · Choice (3 modes, input type) · Text result · Engine notes (SUBMIX-015) |
| SubmixSyncattack | Mixfile editor (maquette, list or mixfile, search times) · Choice (input type, -w) · Boolean (-p) · Text result · Engine notes (SUBMIX-016) |
| SubmixAttenuate | Mixfile editor (maquette, line range) · Fixed number (GAINVAL) · Integer (-s/-e) · Text result · Engine notes (SUBMIX-018 to -020) |
| SubmixPan | Mixfile editor (maquette, pan curve overlay) · Type 1 curve · Pan lane · Data files panel · Text result · Engine notes (SUBMIX-021, -022) |
| SubmixShuffle | Mixfile editor (maquette, line range and new name) · Choice (7 modes) · Integer (-s/-e) · Boolean (-x) · Text result · Engine notes (SUBMIX-023) |
| SubmixSpacewarp | Mixfile editor (maquette, pan band and line selection) · Choice (8 modes) · Fixed number (Q, Q1, Q2) · Integer (-s/-e, line) · Text result · Engine notes (SUBMIX-017) |
| SubmixTimewarp | Mixfile editor (maquette, line range) · Choice (16 modes) · Fixed number (Q) · Integer (-s/-e) · Text result · Engine notes (SUBMIX-024) |
| SubmixAddtomix | Mixfile editor (maquette, ordered additions) · Text result |
| SubmixModel | Mixfile editor (maquette, ordered replacements and assignments) · Text result · Engine notes (SUBMIX-012) |

### M-C TOOLKIT · Ambisonic encoding and decoding

| CDP transformations | Interface modules |
|---|---|
| Abfpan, Abfpan2 | Source player, Fixed number, Choice, Result player, Multichannel monitor |
| Fmdcode | Ambisonic WAV or AMB source, Choice, Result player, Multichannel monitor |
