# CDP8 bug list for the CDP project

Dec 23, 2026

This list covers faults in the CDP8 programs. The confirmed ones were run on a native Linux build of ComposersDesktop/CDP8 at commit 28bc42c. Nothing was run on macOS or Windows. Memory errors were found with a second build using AddressSanitizer.

The unconfirmed ones are in their own section. “Ref” numbers are our own fault numbers. File and line references are to `dev/` at 28bc42c.

## Confirmed: crashes and endless loops

| Program | What happens | Cause, where known | Ref |
| --- | --- | --- | --- |
| `pvoc extract` | Division by zero with the default output format. | `create_sized_outfile()`, `mainfuncs.c:1615`, calls `sndcreat_formatted()`, `snd.c:539`, which reads outside a table. | PVOC-002 |
| `fturanal anal 2` | Segmentation fault on valid marks. | `fturanal.c:1897`. Arrays are sized before the mark count is set. | FTURANAL-001 |
| `pulser synth 1` | Segmentation fault with a fixed spectrum. | `do_pulser_preprocess()`, `pulser.c:1501`. | PULSERSYNTH-001 |
| `specfnu` 21, 22 | Abort (double free) after the text file is written. | `complete_output()` closes `dz->fp`; `superfree()` closes it again. | SPECFNU-001 |
| `specvu` | Abort for some window numbers (window 174 of a 698-window file). | `specvu.c:220`. The seek is multiplied by `sizeof(float)`, so window n reads window 4n. | SPECVU-001, -002 |
| `clicks` | Segmentation fault on an empty or comment-only score. | `ap_synthesis.c:728`. | CLICKS-001 |
| synth `clicks -s2 -e3` | Abort (invalid free) in time mode. | Detected at `dzsetup.c:230`. | CLICKS-002 |
| `tweet` with an excluded area at the end | Segmentation fault. | `get_exclude_data()`, `tweet.c:2733`. | PSOW-024 |
| `spin stereo 1` with rate 0 | Never ends. | Division by the rate. Fixed in the fork listed below. | (none) |
| `filter iterated` with a delay under half a sample | Never ends (delay 0.00001 s). | The delay rounds to 0 samples. | ITERATED-002 |
| `flutter -r` with one channel set | Never ends. | `cyclicperm()`, `flutter.c:1407`, waits for a different first set. | FLUTTER-002 |
| `fastconv` with text in the FIR file | Never ends. | The reader retries the same word. | FASTCONV-001 |
| `envspeak` with a segment shorter than two splices | Never ends. | The short segment is not rejected. | ENVSPEAK-003 |

## Confirmed: reads or writes outside memory

The program may appear to work, but AddressSanitizer reports an error.

| Program | Location | Ref |
| --- | --- | --- |
| `distcut 2` | `distcut.c:1380`, `1427`, `1428`. The output is one empty file. | DISTORT-022 |
| `mchstereo` with a position above the channel count | `mchstereo.c:1271`. The range check accepts one too many. | MCHSTEREO-002 |
| `mchzig zag 1` | `mchzig.c:1310–1331` (splice arrays) | (new) |
| `strange waver` with a high bottom frequency | `strange.c:659`, `660`, `1475–1485` | STRANGE-004 |
| `psow chop` with a cut in the first grain | `psow.c:2773` | PSOW-011 |
| `submix shuffle 6` with one line selected | `ap_mix.c:497` | SUBMIX-023 |
| `submix timewarp 6` with one line | `mixshuf1.c:604` | SUBMIX-024 |
| `submix mergemany` | `mixmerge.c:981` | (new) |
| `submix merge`, mono and 3-channel | `sfputpeaks()`, `sfsys.c:6691`. A stray `_temp.wav` is left behind. | SUBMIX-001 |
| `spectrum fixed` | `spectrum.c:1443` | (new) |
| `housekeep respec 3` | `set_param_ranges()`, `tklib1.c:5500` | (new) |
| `gate` | `gate.c:570–572`, `992` | (new) |
| `psow`, `fofex`, `tweet` | `psow.c:4823`, `fofex.c:2346` and `3917`, `tweet.c:1665` and `2368` | (new) |
| Any program given a very short file name | `_stricmp()`, `osbind.c:244`, called from `gettypefromname98()`, `sfsys.c:3361` | (new) |

## Confirmed: valid commands that fail or write nothing

| Program | What happens | Cause, where known | Ref |
| --- | --- | --- | --- |
| `housekeep disk`, `housekeep remove` | “Invalid process\_type 14” and “20”. Both commands are unusable. | HOUSE\_DISK and HOUSE\_DEL are missing from the exception list in `mainfuncs.c`, about line 1213. | HOUSEKEEP-DISK-001, -REMOVE-001 |
| `-f` before the output name, with several inputs | Refused in `sfedit join`, `modify loudness 8`, `extend sequence2` and `submix interleave`. | The last input is taken as the output name. | SFEDIT-007 and others |
| `filter iterated`, source over about 87,000 samples | “Failed to read all of source file”. | An unsigned size goes below zero in `create_fltiter_buffer()`, `ap_filter.c:822`. `CDP_MEMORY_BBSIZE=20480` avoids it. | ITERATED-001 |
| `filter vfilters` | Some valid pitch lists are refused as the wrong file type. | The file type is guessed from the contents. | VFILTERS-001 |
| `pvoc synth` from .pvx with a float source | “Cannot open output file”, unless `-f` is used. |  | PVOC-004 |
| `pvoc anal 2` to .pvx | Header with 0 frames, exit code 0. |  | PVOC-003 |
| `repitch smooth` with a time-frame curve | “Too much unpitched data”. A fixed value works. | `convert_msecs_to_secs()`, `tklib3.c:832`, scales the times instead of the values. | REPITCH-002 |
| `repitch fix -s1 -w` | Says that `-s` is missing. | `ap_repitch.c:1636` treats 1 as unset. | REPITCH-012 |
| `pitch pick 4` | Refuses breakpoint files that the parameter table allows. |  | PITCH-001 |
| envel `curtail` mode 4 with `-t1` | Writes 0 frames. | Modes 4–6 skip the sample-time conversion. | CURTAIL-001 |
| envel `curtail` mode 5 | “INSUFFICIENT MEMORY” where mode 2 works with the same values. | `envfuncs.c:1503`, `1574`. The duration is used as an end time. | CURTAIL-002 |
| `modify scaledpan` with one pan value | Stops with a system error. |  | SCALEDPAN-002 |
| `modify convolve 2` | Always fails when the lowest transposition is 0. | Semitones are used as a ratio. | CONVOLVE-001 |
| `modify radical 3 (scrub)`, duration 0.5 | Writes 0 frames. |  | SCRUB-002 |
| `sfedit replace 2` | Cannot be used. | Sample counts are checked against seconds. | SFEDIT-006 |
| `sndinfo zcross` without `-s` or `-e` | “Insufficient parameters”, though both are optional. |  | ZCROSS-002 |
| `synth silence`, very short duration | 0 frames, exit code 0. | The length rounds to 0. | SILENCE-001 |
| `submix attenuate`, gain 10 | “word alignment error”. | Column widths are measured before scaling. | SUBMIX-020 |
| `submix interleave`, 1000 files | “Cannot open output file”. 999 files work. |  | SUBMIX-006 |
| `transit` mode 5 | `newmix` refuses the mixfile when the path leaves the ring. | Lines with a zero left gain lack the channel count. | TRANSIT-002 |
| `tangent onefile 2`, 3 steps, skew 0.8 | The mixfile contains `-nan` levels. | Division by zero when steps × (1 − skew) is below 1. | TANGENT-004 |
| `panorama` with 2 inputs and `-r` | Refused, even at 360°. | `PANO_SPRD` is read from the integer array. | PANORAMA-002 |
| `refocus` without `-e` | Refused, though `-e` is optional. | The default end is 0. | REFOCUS-001 |
| `copysfx -t9` | Refused, though listed. | The limit was left at type 8 in `copysf.c`. | COPYSFX-001 |
| `specanal 10` with a lowest pitch above 0 | “ERROR IN OUT-OF-RANGE PITCH PROCESSING”. | `specanal.c:3952–3963`. The removal list is not updated. | SPECANAL-002 |
| `tapdelay` with all taps to one side | “unable to create delay line”. | One channel sum is 0. | TAPDELAY-002 |
| `housekeep respec 3`, 64000 Hz | Refused, though it is the manual’s example. |  | HOUSEKEEP-RESPEC-001 |
| `fractal wave -t0` | Refused, though the usage says 0 means off. | The range is 1–2. | FRACTAL-001 |
| `tostereo -r0` | Refused, though 0 is the default. | The range starts at 1. | TOSTEREO-001 |
| `sndinfo units 32` | Refused, though the conversion is in the source. | The mode check stops at 31. | UNITS-001 |
| `repeater -s` | Refused, though it is in the usage. |  | (new) |

## Confirmed: wrong output

| Program | What happens | Cause, where known | Ref |
| --- | --- | --- | --- |
| `filter variable 3` | Writes NaN samples at acuity 1 and 8750 Hz, exit code 0. | The filter becomes unstable at high frequencies. | VARIABLE-002 |
| `filter variable 1` | The notch has no true zero. | Update order in `multifilter()`, `filters0.c:1067`. | VARIABLE-006 |
| `filter lohi 2` | MIDI numbers are used as Hz: note 69 cuts at 69 Hz, not 440 Hz. | The result of `miditohz()` is discarded. | LOHI-001 |
| `filter lohi` | 60 dB requested, about 13 dB obtained at 880 Hz. | Each section filters the original input and only the last is kept. | LOHI-002 |
| `filter varibank2` | 220 Hz with partials 2 and 3 gives 440 and 1320 Hz, not 660. | `newfval2()`, `filters0.c:1292`, multiplies by partial 1 first. | VARIBANK2-001 |
| `filter varibank -n` with a Q curve | The curve is not followed. | The Q table is not rewound for the second pass. | VARIBANK-002 |
| `filter bank`, mode 4, negative offset | Clipped noise when a band falls below 0 Hz. | No range check. | BANK-003 |
| `filter iterated`, stereo | The file ends with half a frame. |  | ITERATED-007 |
| `phasor` with a changing `phasfrq` | Channel 1 almost disappears (peak 0.0025 against 0.95). | `calculate_streams()` limits a buffer position with a packet length. | PHASOR-006 |
| `synfilt` with a Q curve | The whole output uses the last Q. | `synfilt.c:1915`. The Q table is not rewound. | SYNFILT-003 |
| `synfilt` rolloff | −96 dB per harmonic changes almost nothing. | dB is converted twice, `synfilt.c:1062` and `1215`. | SYNFILT-004 |
| `synth chord 3` with three chords | The second chord is not played. | An absolute position is subtracted from the time left, `wave.c`. | CHORD-002 |
| `clicknew`, `clicks` with float output | Values on the 16-bit scale, and NaN. |  | CLICKNEW-001, CLICKS-005 |
| `tsoscil`, cubic | 1 silent frame. | The read pointer is left at the end after the peak pass. | TSOSCIL-001 |
| `extend sequence2`, stereo | The end splice does not reach zero. |  | (new) |
| `repeater` 1 and 3, overlapping repeats | Silent gaps, such as 0.105–0.150 s. |  | REPEATER-001 |
| `envspeak` with a `repet` curve | The first syllable is played once instead of 5 times. |  | ENVSPEAK-001 |
| `grain align`, mono first and stereo second | Mono header over stereo data. | The first file’s header is used. | ALIGN-002 |
| `psow chop` | The next file starts too early. | `graincount` is added as samples, not grains. | PSOW-012 |
| `submix balance`, mono first and stereo second | Mono header, double length. |  | SUBMIX-004 |
| `submix balance -b1.25` with a curve | Writes the full 2 s instead of 0.75 s. |  | SUBMIX-005 |
| `submix inbetween2`, stereo second file | Accepted and mixed as one interleaved signal. |  | SUBMIX-010 |
| Mixfile, stereo line, right pan `C` | Read as 0.5 instead of 0. | `check_right_pan()`, `setupmix.c`. | SUBMIX-011 |
| `submix model` | Reports a wrong line number (16 in a 3-line file). | The word index is printed. | SUBMIX-012 |
| `submix getlevel -s0.5` | Reports a peak at 0.1 s. | The start sound is stored before the seek. | SUBMIX-013 |
| `submix getlevel` | Constant clipping gives an empty clip list. | The last run is not written. | SUBMIX-014 |
| `submix attenuate -e1` | Also changes the right level of line 2. | The right-channel limit is one too high. | SUBMIX-018 |
| `submix pan` | A four-word mono line is rewritten as seven words. | Every four-word line is taken as stereo. | SUBMIX-021 |
| `submix pan` with dB levels | Negative gains (−2.2500). | `atof` is used instead of the dB reader. | SUBMIX-022 |
| `pitchinfo info` | Mean 87.5 Hz, below the minimum of 177.2 Hz. | `specpinfo.c:113` divides by all windows, not only the pitched ones. | PITCHINFO-003 |
| `repitch generate` | A 1 s pitch line at 48 kHz gives a 72 MB file. | The sample rate is used as the duration. | REPITCH-001 |
| `hilite band`, transposition bit | 440 Hz × 2 gives neither 440 nor 880 Hz. | The target frequency is also written to the source channel. | HILITE-002 |
| `chirikov` 3 and 4 | The output name loses its extension. |  | CHIRIKOV-003 |
| `mchanpan 1` | A direct move after a rotation starts from speaker 1, not from the rotation’s end. |  | MCHANPAN-001 |
| `mchanpan 1` | About 0.4% of the level stays in the next speaker after a rotation ends. |  | MCHANPAN-002 |
| `mchanpan 1`, one line `0 0.25 1` | Silent output. | The fractional position is rounded to a speaker. | MCHANPAN-004 |
| `mchstereo` with an inline position | One speaker too high: position 1 is centred on speaker 2. | The value is not made zero-based. | MCHSTEREO-001 |
| `frame shift 1`, anticlockwise | Every channel starts one speaker too far. | `rotate()`, `frame.c:1366`. | FRAME-003 |
| `crystal rotate 4` | Starts on speakers 5 and 7, not 1 and 3. | The pair is not reset after the level pass. | CRYSTAL-005 |
| `spin quad 1` | Wrong levels for part of the sound. With buffer expansion 1 this occurs in the first 0.2 s, with 4 at about 0.36–0.56 s. | Not found. | SPIN-005 |
| `brownian motion` | The data can end in part of a frame. | The last write includes a channel offset. | BROWNIAN-003 |
| `njoin -c`, second track at 62 s | Cue index `01:61:-4425`. | `njoin.c:643`: `pos - mins` should be `pos - 60 * mins`. | NJOIN-003 |

## Confirmed: options and limits that do not work

| Program | What happens | Cause, where known | Ref |
| --- | --- | --- | --- |
| `filter bank` gain | Gains 0.5 and 2 give the same peak. | The peak is measured with the gain already applied. | BANK-001 |
| `iterfof -s` seed | Renders with the same seed differ. | `iterfof.c:1357–1358` and `1439–1440`: `initrand48()` reseeds from the clock after `srand()`. | ITERFOF-004 |
| `mchzig zag 1 -r` seed | Ignored unless `-a` is set. | The wrong flag is tested. | MCHZIG-003 |
| `psow space` separation | +0.8 and −0.8 give identical files. | The sign is removed. | PSOW-013 |
| `fofex extract 2` fofcnt | 1 and 4 give the same result. |  | PSOW-025 |
| `fofex extract 1` | The info file is named `o.wav.txt`. | The extension is not replaced. | PSOW-021 |
| `rmresp -r` | 0.1 and 2 ms give the same result. | Seconds are compared with sample indices. | ROOMRESP-001 |
| `synfilt` tail warning | Printed also for normal tails. | `synfilt.c:1670`. | SYNFILT-002 |
| `modify radical 3 -l`, `-h` alone | Very different lengths from similar values (5,748 and 1,405,965 frames). |  | SCRUB-001 |
| `pairex` | Pair 15 is accepted for a 4-channel file. | `pairex.c:1031` tests `chan1` twice; the second test should be `chan2`. | PAIREX-001 |
| `distort harmonic` | `2.5 0.3` is accepted and read as harmonic 2, level 0.5. | `sscanf("%d%lf")`. | DISTORT-023 |
| `sndinfo smptime -g` | Accepts a sample count past the end. | The check uses all channels. | SMPTIME-001 |
| `mchanpan 1` | Accepts times that go backwards. | The previous time is not updated. | MCHANPAN-005 |
| `submix faders` | Accepts times that go backwards. | Each time is compared only with the first. | SUBMIX-008 |

## Not confirmed

These have not been reproduced in the native build. Each needs a check before it is treated as a bug.

**Seen in the WebAssembly build of the same source (cdp-wasm 0.7.0)**

| Program | Report | Ref |
| --- | --- | --- |
| `chirikov` 3, 4 | Pitch runs below `pmin` by up to the full range. Our short native test gave 47.3–71.9 for 48–72. | CHIRIKOV-001 |
| `pulser synth` | The header takes the chosen sample rate, but the sound is made for 44.1 kHz. | PULSERSYNTH-003 |
| `filter varibank2` | A partial that passes Nyquist between two timepoints is unstable. | VARIBANK2-002 |
| `filter bank` | “Ran out of Q values” with a Q curve. A short curve worked natively. | BANK-008 |
| `transit 5` | The sound jumps across the room after the closest point. | TRANSIT-001 |
| `transit 2` | Outer events are one speaker short when the first step is beyond 67.5°. | TRANSIT-006 |
| `spin` | The pitch shift ignores the direction, front boost can move to the rear, and quad mode with bare centre lowers the front edge. | SPIN-002 to -004 |
| `brownian`, line array | The walk can leave the line below speaker 1. | BROWNIAN-006 |
| `psow` | `sustain` holds the grain before the one asked for, and vibrato affects the whole sound. `interleave` handles the end cuts wrongly. | PSOW-009, -010, -020 |
| `fofex construct` | Mode 7 gives NaN when minl is above maxl. FOF number 0 stops the program. | PSOW-026, -027 |
| `envspeak 11` | The order is not repeatable with a seed. | ENVSPEAK-004 |
| `repitch invert` | A mean-pitch curve is ignored. | REPITCH-008 |
| `fturanal synth` | Third-formant order has no effect. | FTURANAL-002 |
| `newmorph` | The output is a few frames too long or too short. | RTXMORPH-001 |
| `spectrum` types 1–5 | Memory error without a peak-width file. | SPECTRUM-006 |
| `strange glis 3` | Memory error on a downward glissando. | STRANGE-005 |
| `grain noise_extend` | Did not finish on one sound. Another sound worked natively. | NOISE\_EXTEND-001 |
| `blur drunk` | “sndseekEx() failed” on .pvx input, at random. | BLUR-003 |
| `formants getsee -s` | “Invalid formant\_cnt”. | FORMANTS-002 |
| `submix mergemany` | Silent inputs give NaN in float output. | SUBMIX-025 |
| `tapdelay`, mono output | Echoes after the end of the source change level. No change in our one native test. | TAPDELAY-005 |

**Found by reading the source, not yet triggered in a run**

| Location | Report | Ref |
| --- | --- | --- |
| `brownian.c:1093` | The start check uses `phi + plo` where `phi - plo` is meant. | BROWNIAN-001 |
| `brownian.c` | A falling `plo` curve can overrun the event buffer in mode 2. | BROWNIAN-004 |
| `wrappage.c:704` | The loop for the shortest source always reads `insams[1]`. | WRAPPAGE-001 |
| `tklib1.c:5200–5207` | A missing `break` loses the 10 ms grain minimum in `brassage`. | BRASSAGE-003 |
| `brassage` | `-d` is read but never used, and negative `-c` gives stereo. | BRASSAGE-001, -002 |
| `prefix.c:551` | The limit is 23767, probably meant as 32767. | PREFIX-001 |
| `ap_grain.c` | The `-t` window is documented in ms but used as seconds. | GRAIN-001 |
| `envspeak.c:1911`, `1989` | `ratio` is read before the curve is updated. | ENVSPEAK-002 |
| `envspeak.c` | A very small `rand` value can loop forever. | ENVSPEAK-005 |
| `psow.c` | `locate` gives the next grain, not the nearest. A changing timestretch is not accumulated. | PSOW-003, -004 |
| `specanal.c:4021–4035` | The `-d` test reads a time instead of the pitches. | SPECANAL-003 |
| `spectrum.c:2615` | `specvary()` is empty, so `spectrum varying` writes nothing. | SPECTRUM-002 |
| `transit.c` | The two passes with a longer tail can disagree on the array size. | TRANSIT-005 |
| `cascade.c` | The varying shred-count check reads the wrong parameter. | CASCADE-002 |
| `ap_repitch.c` | `invert` checks its mean-pitch curve with the wrong table size. | REPITCH-007 |
| `brktopi.c` | The inserted zero time uses an unset counter. | REPITCH-013 |
| `specpinfo.c` | `see` divides by zero when all ratios are 1. | PITCHINFO-005 |
| `wave.c` | Long, high-rate, multichannel requests overflow a 32-bit sample count. | WAVE-001 |
| `housekeep batchexpand` | Commands over 200 characters overrun a buffer. | HOUSEKEEP-BATCHEXPAND-002 |
| `stack` | The sort of a transposition list is incomplete. | STACK-001 |
| `reverb` | An incomplete delay file is accepted, and so are delays of 0 or less. | REVERB-001 |

## Fixes that already exist in a public fork

The [cdp-wasm-suite/CDP8](https://github.com/cdp-wasm-suite/CDP8) fork, branch `integration` (fc20fa4), contains fixes that are not in CDP8 at 28bc42c:

- `synfilt`: memory overruns, end splice and tail fade. The three SYNFILT faults above remain.
- `specenv`: two memory overruns.
- `specfnu`: overrun in the recolour mode.
- `spin`: endless loop and division by zero at rate 0.
- `grainex`: endless loop when the region holds one grain.
- `frfractal`: wrong channel count in splices.
- `texture5.c`: read past the splice buffer.
- `modify shudder`: damaged output filename on the command line.
- `is_dB()`, `tklib1.c:271`: read before the start of a short word.
- CMake: `-stdlib=libc++` stops release builds with GCC.

## Usage text and manual that do not match the program

These are documentation errors, not program faults. We have more of them; this is a selection where a user following the text gets an error or a different process. Only the first two were rechecked in the native build.

- `synfilt`: the usage lists `dur` and `gain`. The program takes neither.
- `filter variable`, `filter sweeping`: the manual gives high, low, band, notch. The program gives notch, band, low, high, as its own usage says.
- `grain r_extend`: the usage order is `te pr rep get`. The program reads `te get pr rep`.
- `cantor`: the usage puts the mode after the output file. The program reads it before the input file.
- `envcut`: the usage gives `attack envlen exp`. The program reads `envlen` first.
- `psow delete`: the usage says `psow del`. `psow impose`: the usage says `psow synth`.
- `spike`: the usage gives `-m`. The program takes `-u`.
- `texmchan`: the usage gives `-f` for the fixed position. The program takes `-z`.
- `vectors`: the manual gives `-p` for power. The program takes `-P`.
- `newmix`: the usage allows levels from −1 to 1. Negative levels are refused.
- `noisecut`: the manual exchanges the ranges of `maxnoise` and `mintone`.
- `frfractal`: the usage calls the program `fractal`.
