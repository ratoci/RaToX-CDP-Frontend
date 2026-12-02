# Spatial design proposal for MULTICHANNEL and M-C TOOLKIT

Build a shared speaker view, monitor and timepoint editor. Use them first for MCHANPAN. Use the standard table layout for utilities and routing. Design the other spatial processes one at a time, with owner review before each build. MULTICHANNEL and M-C TOOLKIT keep separate indexes.

## A. Process inventory

MULTICHANNEL and M-C TOOLKIT have separate family headings and indexes. TANGENT and TRANSIT are CDP sub-groups under MULTICHANNEL. A repeated command in an inventory separates mode-specific inputs, parameters, routing, or file forms. The two tables cover 31 and 11 commands respectively. **plain** uses the standard table layout. **own design** needs a process-specific view on the shared base.

**V** marks a value explicitly described as time-varying. A time-indexed native data file is identified in the file column. A **?** marks an omission or inconsistency in the usage, tracked in the build-time checks below. Counts denoted by *N* come from a named argument or an input, as indicated. A channel count derived from a named decoder layout is a display count and should be checked against the result header.

### MULTICHANNEL

| Command and usage | Modes | Inputs | Output channels or result | Parameters and options | Data files and format | Page design |
|---|---|---|---|---|---|---|
| [`brownian motion`](../briefs/spatial-usage-reference.md#brownian) | 1 | One mono waveform, first and last sample 0 | `chans` | `chans dur att` **V** `dec` **V** `plo` **V** `phi` **V** `pstart sstart step` **V** `sstep` **V** `tick` **V** `seed`; `-a arange` **V**, `-m minamp` **V**, `-s aslope` **V**, `-d dslope` **V**, `-l` | Time-variable values documented, file grammar and lookup clock ? | own design |
| `brownian motion` | 2 | One mono source, replayed whole at the selected pitch | `chans` | `chans dur plo` **V** `phi` **V** `pstart sstart step` **V** `sstep` **V** `tick` **V** `seed`; `-a arange` **V**, `-m minamp` **V**, `-l` | As mode 1 without attack and decay values | own design |
| [`cascade cascade`](../briefs/spatial-usage-reference.md#cascade) | 1 / 2 / 3 / 4 / 5 | One N-channel input in 1. One mono input in 2–5 | 1: N, same channels. 2–3: stereo. 4–5: 8 | `clipsize` **V**, `echos` **V**, `clipmax` **V**; `-e echosmax` **V**, `-r rand` **V**, `-s seed`, `-N shredno` **V**, `-C shredcnt` **V**, `-a -l -n` | Time-variable values documented, file grammar and clock ? | own design |
| `cascade cascade` | 6 / 7 / 8 / 9 / 10 | One N-channel input in 6. One mono input in 7–10 | 6: N. 7–8: stereo. 9–10: 8 | `cuts` replaces `clipsize clipmax`; `echos` **V** and the same options | `cuts`, successive source cut times. Units, boundaries and separators ? | own design |
| [`crumble sound`](../briefs/spatial-usage-reference.md#crumble) | 1 | One mono | 8 | `stt dur1 dur2 orient size` **V** `rand` **V** `iscat` **V** `oscat` **V** `ostrch` **V** `pscat` **V** `seed`; `-s splice`, `-t tail` **V** | Variable values on output time, file grammar ? | own design |
| `crumble sound` | 2 | One mono | 16 | Adds `dur3` after `dur2` | As mode 1 | own design |
| [`crystal rotate`](../briefs/spatial-usage-reference.md#crystal) | 1 / 2 / 3 / 4–6 / 7–9 | One mono source reused, or one mono source per vertex | 1: mono. 2: stereo. 3–9: 8-channel frame, two active channels per group | `vdat rota rotb twidth tstep dur plo phi`; `-p pass -s stop -a fatt -P fpresc -F fslope -S sslope` | `vdat`: initial `X Y Z` triples and event envelope time–value pairs. Block boundary ? | own design |
| `crystal rotate` | 10 | As above | Separate stereo sound per vertex set | Same signature shown. `FOG` and `OUTCNT` described, their CLI placement ? | Same `vdat`; names and number of soundfiles ? | own design |
| [`flutter flutter`](../briefs/spatial-usage-reference.md#flutter) | Single | One multichannel source | Input channel set. Header count to verify | `chanseq freq` **V** `depth` **V** `gain`; `-r` | `chanseq`: ordered list of channel sets, each a list of input channels. Set delimiters ? | own design |
| [`fracture fracture`](../briefs/spatial-usage-reference.md#fracture) | 1 | One mono | `chns`, 2–16 | `etab chns strms pulse` **V** `edpth` **V** `stkint` **V**; `-h seed -m min -i max -r rrnd -p prnd -d disp -v lrnd -e ernd -s rnd -t trnd -y -l`; numeric options except seed described as **V**, flag spelling and `-z` ? | `etab`: one `TIME` then seven `etime lev` pairs per timepoint. Each envelope starts and ends at level 0 and reaches 1. | own design |
| `fracture fracture` | 2 | One mono | `chns`, 2–16, multiples of four. Stereo dispersal image inside the frame | Same positional values plus `cntre frnt` **V** `depth rolloff`. Retains common options through `-t trnd` and `-y`; adds `-a atten -z zpoint -c contract -l lopnt -f fmix -j ffrq -k up -w dn`; `gain`, `-z`, empty bracket and flag spellings ? | Same `etab`; among added mode 2 position and image controls, only `frnt` is described as variable | own design |
| [`frame shift`](../briefs/spatial-usage-reference.md#frame-shift) | 1 | One multichannel | Input frame | `snake rotation` **V**; `-s smear` | `snake`: positional `0` for standard rotation, or `time chan1 … chanN`, first time 0 and then increasing | own design |
| `frame shift` | 2 | One multichannel, even channel count | Input frame | `snake rotation1` **V** `rotation2` **V**; `-s smear` | Same timepoint form as 1. Odd and even **positions in the list** define independent routes. | own design |
| `frame shift` | 3 | One multichannel | Input frame | `reorient` | All destinations in input-channel order, e.g. `4 1 2 3`; how the list occupies the CLI slot ? | own design |
| `frame shift` | 4 | One multichannel | Input frame | `mirrorplane`, integer channel or halfway position, including `N.5` | — | own design |
| `frame shift` | 5 | One multichannel | Input frame, bilateral by default, ring with `-b` | `-b` | — | own design |
| `frame shift` | 6 | One multichannel | Input frame | `swapA swapB` | — | own design |
| `frame shift` | 7 | One multichannel | Input frame | `chaninfo gain` **V** | `chaninfo`: one channel number or a file with a channel list | own design |
| `frame shift` | 8 | One multichannel; 8-channel example | Input frame, BEAST bilateral by default, ring with `-b` | `-b` | — | own design |
| [`mchanpan mchanpan`](../briefs/spatial-usage-reference.md#mchanpan) | 1 | One mono | `outchans`; PANFILE description calls for at least 3 | `panfile outchans`; `-f focus` | `panfile`: `time pan-position pantype`, types 0 direct, 1 clockwise, −1 anticlockwise | own design |
| `mchanpan mchanpan` | 2 | One mono with silence-separated events | `outchans` | `switchdata outchans`; `-f focus -m minsil` | `switchdata`: cyclic list of output channels | own design |
| `mchanpan mchanpan` | 3 | One mono with silence-separated events | `outchans` | `outchans centre` **V** `spread` **V** `depth rolloff minsil`; `-s` widens stepwise and requires integer spread and depth | Variable-value grammar ?. Minimum spread 1. | own design |
| `mchanpan mchanpan` | 4 | One source, channel count ? | `outchans` | `outchans centre` **V** `spread` **V** `depth rolloff` | Variable-value grammar ?. Minimum spread 0. | own design |
| `mchanpan mchanpan` | 5 | One event-bearing source, channel count ? | `outchans` | `antiphon outchans minsil` | Inline `antiphon` token: two letter strings separated by hyphen, e.g. `abcd-efgh` | own design |
| `mchanpan mchanpan` | 6 | One or more sources, channel counts ? | `outchans` | `antiphon outchans eventdur` **V** `gap` **V** `splice` | Same antiphon token as 5. Variable-value grammar ? | own design |
| `mchanpan mchanpan` | 7 | One N-channel source | N mapped positions, all input channels represented | `pandata rolloff` | `pandata`: `time out1 … outN`, a permutation or N zeros for full spread | own design |
| `mchanpan mchanpan` | 8, GUI composite described in the manual | Usage gives no command operands | No output contract in the supplied usage | Native CLI controls unavailable in the supplied usage | No native file form in the supplied usage | own design |
| `mchanpan mchanpan` | 9. Two help descriptions say 8 | One mono | `outchans` | `outchans startchan speed` **V** `focus`; `-a` reverses rotation according to the descriptive text | Rotation breakpoint syntax and 8/9 discrepancy ? | own design |
| `mchanpan mchanpan` | 10 | One mono with silence-separated events | `outchans` | `outchans`; `-f focus -m minsil -g grouping -a -r` | — | own design |
| [`mchanrev mchanrev`](../briefs/spatial-usage-reference.md#mchanrev) | Single | One source, channel count ? | `outchans` | `gain roll_off size count outchans centre spread` | — | own design |
| [`mchiter iter`](../briefs/spatial-usage-reference.md#mchiter) | 1 / 2 | One source, channel count ? | `outchans` | `outchans outduration` (1) or `outchans repetitions` (2); `-d delay -r rand -p pshift -a ampcut -f fade -g gain -s seed` | — | own design |
| [`mchshred shred`](../briefs/spatial-usage-reference.md#mchshred) | 1 / 2 | 1: one mono. 2: one multichannel | 1: `outchans`. 2: existing frame, verify header | `repeats chunklen scatter`, plus `outchans` in 1 | — | own design |
| [`mchstereo mchstereo`](../briefs/spatial-usage-reference.md#mchstereo) | Single | One or more stereo sources | `ochans`, 2–16 | `ochandata ochans pregain`; `-s` shifts each centre half a channel to the right | `ochandata`: one output channel number per input, e.g. `1 3 6`. Literal or file slot ? | plain |
| [`mchzig zag`](../briefs/spatial-usage-reference.md#mchzig) | 1 | One source, channel count ? | `outchans` | `start end dur minzig outchans`; `-s splicelen -m maxzig -r seed -a` | — | own design |
| `mchzig zag` | 2 | One source, channel count ? | `outchans` | `timefile outchans`; `-s splicelen -a` | `timefile`: ordered source times. Successive steps larger than three splice lengths. Time-file units and separators to confirm. | own design |
| [`mton mton`](../briefs/spatial-usage-reference.md#mton) | Single | One mono | `outchans`, identical signal on each | `outchans`. utility: standard page, no spatial editor | — | plain |
| [`multimix create`](../briefs/spatial-usage-reference.md#multimix-create) | 1 / 2 / 3 | Two or more, any soundfiles | Mixfile. Output count rule ? | 1: all start at 0. 2: successive ends. 3: `timestep` in seconds between entries. | Writes `mixfile`; complete generated grammar ? | plain |
| `multimix create` | 4 / 5 | Two or more mono or stereo, mono treated as dual mono | Mixfile. 4: narrow and wide stereo pairs. 5: 8, front pair layout. | 4: `balance`. 5: `stage wide rearwide rear`. | Writes `mixfile` | plain |
| `multimix create` | 6 | Two or more mono | Mixfile, one output channel per input | Input list order | Writes `mixfile` | plain |
| `multimix create` | 7 | Two or more mono | Mixfile, `ochans` | `ochans startch`; `-s skip -t timestep` | Writes `mixfile` | plain |
| `multimix create` | 8 | Two or more, any soundfiles | Mixfile, `ochans` | `ochans`; entries start at zero, leftmost channel to output 1 | Writes `mixfile` | plain |
| [`newmix multichan`](../briefs/spatial-usage-reference.md#newmix-multichan) | Single | WAV assets referenced by `mixfile`; counts per entry | Count from first mixfile record | `mixfile`; `-s START -e END -g ATTENUATION` | Output count then standard CDP mix records with `inchan:outchan level` pairs, level −1 to 1. Full record prefix ? | plain |
| [`panorama panorama`](../briefs/spatial-usage-reference.md#panorama) | 1 | Two or more mono | Mixfile targeting `lspk_cnt` | `lspk_cnt lspk_aw sounds_aw sounds_ao config`; `-r rand -p -q` | Writes `outmixfile`, grammar ? | own design |
| `panorama panorama` | 2 | Two or more mono | Mixfile targeting 3–16 speaker positions | `lspk_positions sounds_aw sounds_ao config`; `-r rand -p -q` | `lspk_positions`: text list of clockwise angles, 0 at front centre. Writes `outmixfile`. | own design |
| [`spin quad`](../briefs/spatial-usage-reference.md#spin-quad-spin-stereo) | 1 / 2 | Two stereo images from two inputs | `ochns`, image five channels wide | `rate` **V** `ochns cntr dopl xbuf`; `-b boost -a att -k cmn`; signature adds `-c cmx` in 1, prose says 2 | Rate file grammar and `cmx` discrepancy ? | own design |
| [`spin stereo`](../briefs/spatial-usage-reference.md#spin-quad-spin-stereo) | 1 | One stereo image from one input | Stereo | `rate` **V** `dopl xbuf`; `-b boost -a atten -e expbuf` | Rate file grammar ? | own design |
| `spin stereo` | 2 / 3 | One stereo image from one input | `chns`, image three channels wide | `rate` **V** `chns cntr dopl xbuf`; `-b boost -a att -k cmn`; `-c cmx` in 2 | Rate file grammar ? | own design |
| [`strans multi`](../briefs/spatial-usage-reference.md#strans-multi) | 1 / 2 | One multichannel | Same frame expected, usage has no output count argument | 1: `speed` **V**. 2: `semitone-transpos` **V**. `-o` changes the breakpoint clock from input to output. utility: standard page, no spatial editor | Breakpoints documented, representation details ? | plain |
| `strans multi` | 3 / 4 | One multichannel | As above | 3: `accel goaltime`; `-s starttime`. 4: `vibfrq` **V** `vibdepth` **V**. utility: standard page, no spatial editor | Mode 4 variable values, clock and file details ? | plain |
| [`tangent list`](../briefs/spatial-usage-reference.md#tangent-list-onefile-sequence-twofiles) | 1 / 2 | Mono sources listed in `textfile`, minimum count ? | Fixed 8-channel ring, output kind ? | `dur maxangle dec` (1) or `dur skew dec` (2); `-f foc -j jitter` **V**, `-s slow` (1), `-r -l` | `textfile`: ordered mono filenames. File syntax and jitter grammar ? | own design |
| `tangent onefile` | 1 / 2 | One mono, repeated | Fixed 8-channel ring, output kind ? | `dur steps maxangle dec` (1) or `dur steps skew dec` (2); same flags as LIST | Jitter grammar ? | own design |
| `tangent sequence` | 1 / 2 | Two or more mono in argument order | Fixed 8-channel ring, output kind ? | `dur maxangle dec` (1) or `dur skew dec` (2); same flags as LIST | Jitter grammar ? | own design |
| `tangent twofiles` | 1 / 2 | Two synchronised mono | Fixed 8-channel ring, output kind ? | `dur steps maxangle dec bal` (1) or `dur steps skew dec bal` (2); same flags as LIST | Jitter grammar ? | own design |
| [`texmchan texmchan`](../briefs/spatial-usage-reference.md#texmchan) | 1, given harmonic field | One or more sources, channel counts ? | `outchans` | `notedata outdur packing scatter tgrid sndfirst sndlast mingain maxgain mindur maxdur minpich maxpich outchans`; `-a atten -p position -s spread -r seed -w -c -p -f` | `notedata`: input pitches and harmonic field data. Grammar and shared `-p` spelling ? | own design |
| `texmchan texmchan` | 2, changing fields | As mode 1 | `outchans` | Same positional values and flags shown | `notedata`: exact field-change records ? | own design |
| `texmchan texmchan` | 3, given harmonic set | As mode 1 | `outchans` | Same positional values and flags shown | `notedata`: exact set records ? | own design |
| `texmchan texmchan` | 4, changing sets | As mode 1 | `outchans` | Same positional values and flags shown | `notedata`: exact set-change records ? | own design |
| `texmchan texmchan` | 5, no harmonic restriction | As mode 1 | `outchans` | Same positional values and flags shown | Usage retains `notedata`; minimum contents ? | own design |
| [`transit doplfilt`](../briefs/spatial-usage-reference.md#transit-doplfilt-doppler-filtered-list-sequence-simple) | 1–5 | Four or more mono: approach, approach filtered, departure, departure filtered, then optional intermediates | 8-channel mixfile | `focus dur steps max dec fdec`; `-t thres -d lim -e tlim -m maxdur -l`. `max` means angle in 1–4, distance in 5. | Writes mixfile. `fdec` is on the command but omitted in this description. | own design |
| `transit doppler` | 1–5 | Two or more mono: approach, departure, optional intermediates after them | 8-channel mixfile | `focus dur steps max dec`; `-t thres -d lim -e tlim -m maxdur -l` | Writes mixfile | own design |
| `transit filtered` | 1–5 | Two mono: original, filtered | 8-channel mixfile | `focus dur steps max dec fdec`; `-t thres -d lim -e tlim -m maxdur -l` | Writes mixfile | own design |
| `transit list` | 1–5 | Odd number of mono sources, at least three, via `intextfile` | 8-channel mixfile | `focus dur max dec`; `-l` | `intextfile`: ordered mono filenames, grammar ?. Writes mixfile. | own design |
| `transit sequence` | 1–5 | Odd number of mono sources, at least three, directly | 8-channel mixfile | `focus dur max dec`; `-l` | Writes mixfile | own design |
| `transit simple` | 1–5 | One mono, repeated | 8-channel mixfile | `focus dur steps max dec`; `-t thres -d lim -e tlim -m maxdur -l` | Writes mixfile | own design |

### M-C TOOLKIT

| Command and usage | Modes or forms | Inputs | Output channels or result | Parameters and options | Data files and format | Page design |
|---|---|---|---|---|---|---|
| [`abfpan`](../briefs/spatial-usage-reference.md#abfpan) | Fixed or orbiting, by values | One mono | Decoded multichannel by default, 4-channel file default. `-b`: horizontal B-format, `-oN` selects 3 or 4 B-format channels. Decoded relationship to `-oN` ? | `[-b] [-x] [-oN] infile outfile startpos endpos`; `startpos` 0–1, `endpos` signed revolutions and final fraction. | — | own design |
| [`abfpan2`](../briefs/spatial-usage-reference.md#abfpan2) | Horizontal / full periphonic | One mono | 5-channel horizontal B-format by default. `-p[DEG]`: 9-channel periphonic. | `[-gGAIN] [-w] [-p[DEG]] infile outfile startpos endpos`; height is fixed, −180° to +180° when specified. | — | own design |
| [`channelx`](../briefs/spatial-usage-reference.md#channelx) | Explicit channels / all channels implied by alternate usage | One multichannel | Mono output per extracted channel, filenames suffixed `_cN` | `-oBASENAME`, `chan_no` list. utility: standard page, no spatial editor | Writes soundfile set | plain |
| [`chorder`](../briefs/spatial-usage-reference.md#chorder) | Single | One soundfile, at most 26 channels | Order-string length, at most 26 | `orderstring`: lower-case channel letters `a`–`z`, duplicates and `0` for silence. Discards input WAVEX speaker positions. | Inline order string, no auxiliary file | plain |
| [`chxformat`](../briefs/spatial-usage-reference.md#chxformat) | Report / mask list / test / write header | One WAVEX header for file forms; mask list syntax ? | Printed report or same channel data with changed header | `-m` alone for mask list, `-t` test, `-gGUID` 1 PCM or 2 AMB, `-sMASK` decimal or `0x` hex. utility: standard page, no spatial editor | Header operation, native input is modified in write form | plain |
| [`fmdcode`](../briefs/spatial-usage-reference.md#fmdcode) | 12 layout choices | One B-format input, exact accepted orders and containers ? | `layout` 1–12 counts respectively 1, 2, 4, 4, 5, 5, 6, 6, 8, 8, 8, 8, derived from names | `[-x] [-w] infile outfile layout`; `-x` writes compatible WAVEX positions, `-w` plain WAVE | — | plain |
| [`interlx`](../briefs/spatial-usage-reference.md#interlx) | `-tN` format choices 0–9 | Two or more slots. First is mono or stereo, matching subsequent files in rate and channels. Later slots may be literal `0`. | Channels assembled from slots. Header types 2–4 and 6–9 require layout-specific counts. | `[-tN] outfile infile1 infile2 [infile3…]`; repeated file references allowed. | Inline ordered source arguments | plain |
| [`njoin`](../briefs/spatial-usage-reference.md#njoin) | Join / scan | List of files matching sample rate and channel count, compatible channel specs | Shared channel count when joined, printed report when output omitted | `-sSECS` or `-SSECS`, `-cCUEFILE` when writing an output, `-x` strict. utility: standard page, no spatial editor | `filelist.txt`: one ordered filename per record. Optional written cue text, structure ?. | plain |
| [`nmix`](../briefs/spatial-usage-reference.md#nmix) | Single | Two matching multichannel files. WAVEX speaker layouts must match. | Same channel count | `-d` TPDF for 16-bit output, `-f` float output, `-oOFFSET` second entry in seconds. utility: standard page, no spatial editor | — | plain |
| [`rmsinfo`](../briefs/spatial-usage-reference.md#rmsinfo) | Whole file / time interval | One soundfile | Printed RMS, average and DC levels | `-n` includes normalized RMS and average, optional `startpos [endpos]` in seconds. utility: standard page, no spatial editor | — | plain |
| [`sfprops`](../briefs/spatial-usage-reference.md#sfprops) | Full report / one field | One soundfile | Printed properties, including WAVEX speaker positions when present | `-c` channels, `-d` seconds, or `-r` sample rate. utility: standard page, no spatial editor | — | plain |

### Inventory notes for controls and layout

These are documented constraints to carry into page labels and validation. Where a bound or native syntax is missing, display the known part and resolve the question before enabling that control in a build.

#### MULTICHANNEL controls

| Process | Documented controls and display consequence |
|---|---|
| BROWNIAN | `sstart` is 1–N and ignored in mono. `sstep` is a fraction of distance between channels. `-l` selects a straight array, otherwise a circle. |
| BROWNIAN | `arange` 0–96 dB. `minamp` 0 disables the minimum, above 0 up to 96 dB sets a bounce threshold when `arange` is active. `aslope dslope` 0.1–10 in mode 1. |
| CASCADE | `clipsize` 0.005–60 s in modes 1–5, `echos` 1–64. `clipmax` and `echosmax` each use 0 to disable the random ceiling. |
| CASCADE | `rand` 0–1, `shredno` 2–16, `shredcnt` 1–16. Both shred controls must be set for shredding. `-a` adds the original clip, `-l` selects linear level decay, `-n` also normalizes low output. |
| CASCADE | 2/7 place the source left and echo right. 3/8 place it centrally with echoes alternating left/right. 4/9 step right from channel 1, 5/10 alternate the stepping direction by echo set. |
| CRUMBLE | `orient` locates the first of two clockwise half-frame groups. Show the complement and the later splits into four and, in mode 2, eight groups. |
| CRUMBLE | `rand iscat oscat` each 0–1, `ostrch` 1–64, `pscat` semitones, `splice tail` milliseconds. Keep source scatter and output scatter distinct on the output clock. |
| CRYSTAL | Every vertex coordinate is strictly between −1 and 1 and the sum of squares is below 1. Envelope times start at 0 and increase, levels are 0–1 with first and last level 0. Last time gives event duration. |
| CRYSTAL | `rota rotb` revolutions/s, `dur` greater than `tstep` and `twidth`, `plo phi` MIDI, `pass stop` Hz, `fatt` 0 to −96 dB, `fpresc` 0–1, linear `fslope sslope` = 1. Constants hidden behind format markers stay open. |
| CRYSTAL | Mode 3 shows channels 1 and 3. Modes 4–6 step that separated pair clockwise, anticlockwise, or randomly by group. Modes 7–9 use adjacent pairs. Mode 10 uses the result file set. |
| FLUTTER | `freq` Hz, `depth` 0–16, `gain` 0–1. Each set occupies one cycle at the selected frequency. `-r` permutes the list between passes. |
| FRACTURE | `strms` at least 4. In `etab`, each `etime` and `lev` is 0–1. For `edpth` below 1, the usage marks `stkint max rrnd lrnd srnd trnd` inactive. Above 1, display the transition from envelope depth to stacking. |
| FRACTURE | `stkint` 0–12 semitones, fixed 0 means octave, zero forbidden in its breakpoint data. `rrnd prnd` 0–1 span up to half a pulse either side, with the half-pulse scatter also described for `disp` at 1. `lrnd srnd` 0–1. `trnd` 0–1200 cents. |
| FRACTURE | Mode 2 `frnt` uses coordinates tied to the centre and depth, with forward motion only. Mark 1 at the centre speaker, −1 opposite, 0 at the bisector, 2 at forward infinity and `−(2 + 2 × depth)` at reverse infinity. |
| FRACTURE | Mode 2 `rolloff` 0–1, `atten contract fmix` at least 1, distance markers 0 at circle edge and 1 at infinity for `zpoint lopnt`, `gain` described as 0–1 without a clear CLI slot. Confirm conflicts before mapping switches. |
| FRAME SHIFT | Rotation rates −500 to +500 cycles/s, negative anticlockwise. Smear 0–0.5, default 0. Mode 2 uses odd and even positions in the authored list, even when the channel numbers themselves have mixed parity. |
| FRAME SHIFT | Mode 4 selects integer or halfway mirror points, including the wrap from N to 1. For modes 5 and 8, show both input and output labels and which way `-b` changes them. |
| MCHANPAN | In mode 1, positions between 0 and 1 sit on the wrap side of the ring between the last channel and 1. Direct pans require a single speaker at the start and nonzero integer positions. |
| MCHANPAN | `focus` examples are 1 for full signal at the chosen speaker and 0.9 for 0.9 there with the remainder on the two neighbours. The accepted bounds and redistribution law require confirmation. |
| MCHANPAN | `minsil` and `splice` in ms. `spread` minimum 1 in mode 3, 0 in mode 4. `rolloff` 0–1, with 1 dividing level by the number of active channels. |
| MCHANPAN | Mode 7's all-zero list is an explicit full-spread instruction. Mode 10 `-a` disallows adjacent steps and `-r` randomizes grouping size. Mode 9 rotation uses cycles/s in the description labelled mode 8. |
| MCHANREV | `size` scales average echo time, based on 0.1 s. `roll_off` defaults to 1. `centre spread` can be fractional. Below 1 the centre wraps between 1 and N. The gain and count constants are placeholders. |
| MCHITER | `delay` defaults to source duration. `rand ampcut fade gain` 0–1, with 0 gain asking for automatic scaling. Seed 0 varies between runs. `pshift` has an unresolved semitone ceiling. |
| MCHSHRED | `scatter` 0 to source duration divided by `chunklen`, default 1. Zero reorders without shredding. The authored controls do not select the random channel permutation. |
| MCHSTEREO | `ochans` 2–16, `pregain` 0–1. Render the source stereo extent around each assigned centre and show the half-channel shift with `-s`. |
| MCHZIG | `splicelen` default 25 ms. In mode 1 positive seed repeats the sequence, zero varies. `-a` applies only at five or more channels. In mode 2 warn that same-direction successive visits are concatenated. |
| MULTIMIX CREATE | Mode 4 `balance` determines the wider pair's proportion. Mode 5 exposes four independent pair levels. Mode 7 `skip` defaults to 1, negative reverses order, `timestep` defaults to 0 s, and assignments wrap if files outnumber channels. |
| NEWMIX MULTICHAN | Inspect outgoing levels per output channel and flag possible summation overload. `START` and `END` are presented as test-mix boundaries with the command and full asset bindings visible. |
| PANORAMA | `lspk_aw` 190–360°, front centre at 0. `sounds_aw` within speaker width, and `sounds_ao` possible only when the sound span is narrower. Mode 2 uses clockwise angles for 3–16 speakers. |
| PANORAMA | `config` divides the source count. `rand` 0–1. `-p` specifies a front speaker pair at 360° and `-q` applies the same condition to the sound positions. |
| SPIN | Signed `rate` in cycles/s, positive clockwise. `dopl` 0–12 semitones. `cmn cmx` 0–1 where applicable. Show centre crossing with outer or central channels according to the mode. |
| STRANS MULTI | `-o` selects output time in modes 1 and 2. Mode 3 `starttime` defaults to 0. Mode 4 `vibfrq` is Hz, `vibdepth` semitones. The fitted curve is a speed or pitch control. |
| TANGENT | Mode 1 `maxangle` 90–135°, mode 2 `skew` 0–1. `foc` defaults to front centre, `jitter` 0–1 with default 0, mode 1 `slow` default 0.5. `-r` selects receding, `-l` selects the left side. |
| TANGENT | For repetitions, explain that the repeated event nearest the focus is additional to the nominal `steps` count. Show the input order for TWOFILES and the filtered-source suggestion as help text. |
| TEXMCHAN | `tgrid` ms default 0, `sndfirst sndlast` 1 through source count, `mingain maxgain` 1–127 default 64, `minpich maxpich` MIDI. |
| TEXMCHAN | `position` 1–`outchans`. `spread` 1–`outchans` in its normal form, 0–1 randomization with `-f`, larger values truncated by CDP in that form. `-w` takes the whole source, `-c` takes files cyclically, and the switch `-p` permutes each cycle when `-c` is on. |
| TRANSIT | Modes 1–5 are glancing, edgewise, crossing, close, and central. Focus is integer in odd modes, halfway between speakers in even modes. `dur` and `steps` describe one edge-to-centre half. |
| TRANSIT | The argument `max` means angle below 90° in modes 1–4, distance with half-radius = 1 in 5. `dec` strictly between 0 and 1. FILTERED describes `fdec` 0–1. |
| TRANSIT | Where present, `lim` above `dec`, `tlim` below `thres`, `maxdur` at least `dur`. Keep the direction switch `-l` separate from focus. |

#### M-C TOOLKIT controls

| Process | Documented controls and display consequence |
|---|---|
| ABFPAN | `startpos` 0–1, endpoints at centre front. `endpos` sign sets direction, integer part counts revolutions, fractional part is final position. Equal start/end yields fixed pan. `-b` overrides `-x`. |
| ABFPAN2 | Same orbit fields, amplitude `-gGAIN` above 0, height optional with `-p`. At height 0, usage says Z, R, S and T are empty. Height describes elevation, so keep it separate from the orbit plane. |
| CHANNELX | A list of channels selects output soundfiles. Show filenames with their original channel number and the `-oBASENAME` suffix rule. |
| CHORDER | Each output slot contains exactly one input letter or `0`. A duplicate reference creates a duplicate channel. Input speaker masks are discarded. |
| CHXFORMAT | Show the current GUID and mask first, using the report form. Display the proposed mask in the test form before applying it to the browser's working copy. GUID 2 clears speaker positions, and `-s` belongs to WAVEX PCM. |
| FMDCODE | `layout` is a native enumeration. A decoder layout and an optional written speaker mask are separate controls. The decoder uses no shelf filtering or near-field compensation. |
| INTERLX | `-t0` standard, `-t1` generic WAVEX, `-t2` WAVEX mono/stereo/quad, `-t3` quad L/C/R/S, `-t4` 5.1, `-t5` B-format, `-t6` 5.0, `-t7` 7.1, `-t8` cube, `-t9` 6.1. Storage format follows input 1's sample format. |
| INTERLX | For `.amb`, the recognized counts are 3, 4, 5, 6, 7, 8, 9, 11 and 16. The reference says an anomalous count generates a warning. A silent slot appears in the source list and command as literal `0`. |
| NJOIN | `-s` includes silence before the first file, `-S` skips that first gap. `-x` calls for 44100 Hz and at least 4 s per file. Without an output name there is a report. |
| NMIX | `-d` is relevant to 16-bit output, and `-f` requests float. The placement control is a single offset for input 2. |
| RMSINFO | Expose the optional scan interval in source seconds with numeric entry and a Source interval view. Show RMS, average and DC as printed. |
| SFPROPS | Full report is the initial form. Number of channels, duration and sample rate each have an exclusive single-field form. |

### Ownership of the channel count

| Count source | Examples | Interface behavior |
|---|---|---|
| Input header | FRAME SHIFT, FLUTTER, MCHSHRED 2, NMIX | Show the source count and rebuild the view from input metadata. Flag unresolved output constraints where the usage leaves them open. |
| Native parameter | MCHANPAN 1–6, 9–10, BROWNIAN, MCHANREV, MCHSTEREO, SPIN multichannel modes | Place the native count in Common settings and update the view. Preserve authored values on count changes and identify invalid channel references. |
| Native mode | CASCADE, CRUMBLE, CRYSTAL, TANGENT, TRANSIT | Show the mode's count or output target as a readout. A fixed eight-channel ring stays eight even when the monitor is stereo. |
| File content or source list | NEWMIX MULTICHAN, INTERLX, CHORDER, PANORAMA 2 | Derive the target count from the first mixfile record, source slots, order string or list of speaker positions. Confirm the result header when a soundfile is written. |
| Decoder layout | FMDCODE | Show the native layout name, nominal count, speaker order, and WAVEX compatibility together. |
| B-format order and form | ABFPAN, ABFPAN2, INTERLX type 5 | Label components as encoded channels. A B-format channel count alone does not identify a speaker layout. |

### Clock and file distinctions

| Data | Axis shown | Point ownership |
|---|---|---|
| Authored output position timepoints, MCHANPAN 1 and 7 | Proposed output time, units and rounding verified before implementation | Edits target the timed native file. Do not equate this file with a free scalar curve. |
| CRUMBLE marked values | Output time, specified in the usage | One independent lane per native value. |
| MCHZIG 2 and CASCADE 6–10 source visits or cuts | Source player clock | MCHZIG is an ordered visit list. CASCADE makes successive cut boundaries. Preserve the difference when moving points. |
| FRACTURE `etab` | Outer `TIME` and envelope-relative `etime` 0–1 | The selected timepoint opens exactly seven envelope pairs. Distinguish the two clocks on scope changes. |
| CRYSTAL `vdat` | Vertex view plus event-relative envelope | One asset has two kinds of data. Vertex coordinates stay separate from the envelope cursor. |
| FRAME SHIFT and SPIN rates | Native clock pending confirmation | A rate in cycles/s is a derivative. A drawn position at the cursor is illustrative unless a native-verified integration is available. |
| STRANS 1–2 | Source by default, output with `-o` | Change the clock label and binding when the flag changes. Keep the entered times visible. |
| TANGENT or TRANSIT geometry | Path parameter view plus rendered event positions where available | Their native parameters describe a generated path. A timepoint on a generated mixfile describes the result. |
| ABFPAN and ABFPAN2 | Orbit start/end plus result cursor | Native inputs are positions and revolutions, with fixed elevation in ABFPAN2. Any progress display on a time axis needs verification against the render. |

## B. Process design plan

### Shared base

| Shared tool | Contract |
|---|---|
| Speaker layout view | Shows native channel numbering and verified geometry. Select a speaker or a supported native position. Each process decides what a gesture edits and what is read-only. |
| Monitoring | Per-channel meters, solo, and stereo fold-down for listening. The exported file retains the native channel count, channel order and samples. |
| Spatial timepoint editor | One selection shared by a time view, exact numeric values and an optional speaker gesture. A process supplies its own time base, native fields and file format. |

Plain pages use the standard CDP shell, scalar controls, source lists, and tables where needed. They can inspect channels and monitor their result with the shared base. An own-design page chooses views that fit its process. The brief for that process is reviewed on its own before any implementation.

### Ranked queue for own design

The ranking measures how much a dedicated interface adds to authoring and inspection. It does not set the build order. MCHANPAN is the first design submitted for review because it exercises the shared tools on both authored motion and event-based routing. The supplied [usage reference](../briefs/spatial-usage-reference.md) supplies native names and formats. The linked CDP manuals inform the descriptions of the processes.

#### 1. CRYSTAL

- Samples a rotating 3-D arrangement of vertices into groups of sound events. X sets onset offset and stereo position, Y pitch, and Z brightness or octave reinforcement.
- `vdat`, `rota rotb`, `twidth tstep`, `plo phi` and the filter and slope controls shape that conversion.
- Edit vertices in linked XY/XZ views with an event-envelope pane. Scrub a rotation and inspect the resulting onset, pitch and depth for the selected vertex. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#CRYSTAL)

#### 2. FRACTURE

- Cuts mono into pulsed, enveloped fragments and disperses them across streams. Mode 2 adds a spreading image with a moving front.
- `etab`, `strms pulse edpth stkint`, the scatter controls, and mode 2 `cntre frnt depth rolloff` shape when fragments appear, how they stack, and where they go.
- Open each seven-pair envelope at its outer timepoint. Show pulse and stream bands beside the front and maximum extent of the image. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#FRACTURE)

#### 3. CRUMBLE

- Moves from a full 8- or 16-channel image to progressively smaller groups. The channel divisions and the cuts that feed them evolve on different scales.
- `stt dur1 dur2 dur3 orient` define stages and orientation. `size rand iscat oscat ostrch pscat` shape the fragments between stage boundaries.
- Drag stage boundaries and select the starting group. Show the complement and later subdivisions on the speaker map, with source-read and output-placement controls visibly separate. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#CRUMBLE)

#### 4. BROWNIAN

- Builds a texture from successive bounded changes in pitch, spatial position and level. The two modes use a waveform or repeated playback of the full source.
- `plo phi pstart step`, `sstart sstep`, `tick`, level bounds and `seed` set starting conditions and ranges for the sampled events.
- Show pitch bounds beside a ring or linear speaker array. Let the user scrub the bounds and compare verified seeded trajectories with different pitch and spatial step limits. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#BROWNIAN)

#### 5. MCHANPAN

- Moves a source along authored speaker positions, spreads or remaps a channel image, or routes detected or timed events.
- `panfile`, `switchdata`, `antiphon` and `pandata` encode different kinds of spatial work. `focus`, `centre spread depth`, and rotation or event controls shape the other modes.
- Use the same speaker view for each mode, with a timed path, event strip, spread cross-section or mapping table as appropriate. Section F specifies every documented command form. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#MCHANPAN)

#### 6. TEXMCHAN

- Distributes a texture of pitched events over a moving spatial band. It can scatter events within that band or tie positions to source order.
- `notedata`, `packing scatter`, pitch and duration bounds, and `-p position -s spread` shape event content and placement. `-f` changes the meaning of spread.
- Pair a texture band on the timeline with the speaker view and ordered source slots. Show a distinct fixed-position view when `-f` is active. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#TEXMCHAN)

#### 7. TRANSIT SIMPLE

- Places repetitions of one mono source along a generated pass into and across the eight-channel ring.
- `focus dur steps max dec` and the five native shapes set the crossing; the four gain limits can extend the motion.
- Click a valid focus or gap, then inspect the two halves of the pass and the actual event positions and levels in the generated mixfile. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#SIMPLE)

#### 8. TRANSIT DOPLFILT

- Crosses the ring using near and distant versions of the approaching and departing sounds, with a change of source around the centre.
- The four required input roles, optional intermediates, `focus dur steps max dec` and the documented command slot `fdec` shape the pass.
- Show a near/far pair on each side of the crossing and the source slots used around the centre. Inspect emitted mixfile events by role. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#DOPLFILT)

#### 9. TRANSIT DOPPLER

- Uses separately prepared source pitches to suggest the pitch change of a pass. Optional sounds fill the region around the centre.
- The approach and departure source roles and `focus dur steps max dec` set the switch and trajectory. Intermediate slots follow the two principal inputs in command order.
- Show physical approach, centre and departure regions along with actual argument order. Let the user audition each source role and inspect corresponding mixfile events. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#DOPPLER)

#### 10. TRANSIT FILTERED

- Mixes in a supplied filtered version of the source as repetitions move farther from the centre of the crossing.
- `focus dur steps max dec` shape the motion and `fdec` shapes the mix-in of the filtered source.
- Link distance along the crossing to the two sources and the generated mix levels. Let the user inspect or audition the selected event and compare near and far material. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#FILTERED)

#### 11. SPIN STEREO

- Rotates the edges of one stereo image, with optional Doppler pitch change. The multichannel modes use a three-channel-wide image and differ at the centre crossing.
- `rate dopl`, mode-dependent `chns cntr`, and the gain options set speed, pitch motion and emphasis around the crossing.
- Draw the left and right edges over the rate lane. Let the user select the centre channel and compare the two native centre-crossing modes while monitoring. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#SPINSTEREO)

#### 12. SPIN QUAD

- Rotates two stereo images inside a five-channel-wide frame. Its centre-crossing modes use outer channels or the central channel.
- `rate ochns cntr dopl` and the centre level options set the rotation and how the two images pass the centre.
- Show four source edges with stable colours and the five active output positions. Let the user inspect centre assignments without losing the two stereo source roles. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#SPINQUAD)

#### 13. TANGENT ONEFILE

- Repeats one mono sound along a path approaching or receding beside a focal speaker on an eight-channel ring.
- `dur steps`, `maxangle` or `skew`, `dec`, `-f foc`, and direction and jitter controls shape the path and repetitions.
- Draw the tangent to the selected focus and show the closest repeated events separately from the step count. Let the user set the side and approach direction on the diagram. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#ONEFILE)

#### 14. TANGENT TWOFILES

- Repeats two synchronized sources along a tangent, accumulating the second sound as motion progresses.
- `bal` shapes the change between source roles, alongside `dur steps`, the mode's `maxangle` or `skew`, and the focal and directional controls.
- Pair the path with two source contributions. Let the user audition the source pair and see which one enters first when setting up a near/far contrast. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#TWOFILES)

#### 15. FRAME SHIFT

- Moves or rearranges an existing multichannel frame. Rotation can follow an ordered snake or two routes through odd and even list positions.
- `snake rotation rotation1 rotation2 -s smear` shape the dynamic modes. The other modes use explicit assignment, mirror, swap, gain or numbering conversions.
- Edit the route at each timepoint and display the two strands in mode 2. Use a simple before/after mapping for the static modes. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#FRAMESHIFT)

#### 16. CASCADE

- Echoes successive source segments over the original, with mono-to-stereo or eight-channel patterns in the spatial modes.
- `clipsize clipmax` or `cuts` set segment boundaries. `echos`, the random ceilings, interval variation and shredding controls shape the echo sets.
- Show source cuts above one lane per output. Let the user see echo-set direction and compare deterministic routing patterns with the actual result. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#CASCADE)

#### 17. PANORAMA

- Distributes successive mono sources across a selected angular region and writes a multichannel mixfile.
- `lspk_cnt lspk_aw` or `lspk_positions`, plus `sounds_aw sounds_ao config` and randomization, set the loudspeakers and the placement of sounds.
- Edit speaker and sound sectors in the same angular view. Keep the ordered source list beside the sector, and annotate actual route gains from the mixfile. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#PANORAMA)

#### 18. TRANSIT SEQUENCE

- Places an odd number of ordered sources across the eight-channel crossing, with a middle source at the centre of the sequence.
- The source order, `focus dur max dec` and `-l` shape assignment on the pass.
- Reorder source cards against a labelled centre slot. Show the valid focus controls for the selected mode and inspect the generated placements. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#TRANSEQUENCE)

#### 19. TRANSIT LIST

- Places the same kind of odd-length sequence on a crossing, with sources named by a text file.
- `intextfile`, `focus dur max dec` and `-l` set the sequence and path.
- Relink filenames from the list while retaining the middle slot. Inspect their placement in the resulting mixfile using the same crossing view as SEQUENCE. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#TRANLIST)

#### 20. TANGENT SEQUENCE

- Moves an ordered sequence of mono sources along a tangent toward or away from the focal speaker.
- The input order, `dur`, the mode's `maxangle` or `skew`, `dec`, focus and direction options determine the sequence and path.
- Let the user reorder source cards along the path and inspect repeated material near the focus without hiding the native input order. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#TANGSEQUENCE)

#### 21. TANGENT LIST

- Reads the sequence of mono source names from a text file and applies the tangent motion.
- `textfile`, `dur`, `maxangle` or `skew`, `dec` and the focal and movement options shape the result.
- Link a file-list editor to source slots along the tangent. Keep unresolved filename references visible and let the user audition each resolved source. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#TANGLIST)

#### 22. ABFPAN2 · M-C TOOLKIT

- Encodes a fixed position or orbit in second-order B-format, with an optional fixed height in the periphonic form.
- `startpos endpos`, `-gGAIN`, `-p[DEG]` and `-w` determine the orbit, encoding and output form.
- Draw the start and end on an orbit and show a separate elevation guide. Keep encoded components distinct from the speaker positions of a decoded monitor. [CDP manual](https://www.composersdesktop.com/docs/html/cmcrefmn.htm#ABFPAN2)

#### 23. ABFPAN · M-C TOOLKIT

- Applies first-order panning to a mono source, either at one position or along an orbit. It can write horizontal B-format for a separate decode.
- `startpos endpos` determine endpoint, direction and turns. `-b -x -oN` select the native output form.
- Drag the orbital endpoints and type signed revolutions in the inspector. Show whether the result is a speaker file or encoded components. [CDP manual](https://www.composersdesktop.com/docs/html/cmcrefmn.htm#ABFPAN)

#### 24. FLUTTER

- Passes loudness modulation between ordered sets of source channels, one cycle per active set.
- `chanseq`, `freq depth gain` and `-r` control membership, modulation and whether the set order permutes.
- Click speakers to populate the selected set. Show the set order and cycle or read out the actual output levels after a randomized render. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#FLUTTER)

#### 25. MCHZIG

- Reads back and forth in source time while panning toward new channels at successive zigzags.
- `start end dur minzig` or `timefile` govern source visits. `outchans`, splice length and `-a` govern the spatial frame and allowed moves.
- Edit source visits on the waveform and inspect their durations separately from the random speaker assignment in the result. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#MCHZIG)

#### 26. MCHANREV

- Places stadium-style echoes across a spread around a chosen centre. Echo spacing and count can make the result read as discrete repeats or reverberation.
- `centre spread outchans` set the spatial image. `size count roll_off gain` shape timing and level.
- Draw the centre and spread on the ring. Use a read-only time and channel view of the measured echoes rather than an editable tap list. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#MCHANREV)

#### 27. MCHITER

- Places repetitions across the output space in successive randomized channel orders.
- `outduration` or `repetitions`, `-d delay -r rand -p pshift -a ampcut -f fade` shape the event sequence, with `-s seed` for repeated trials.
- Show output visits by channel and align them with the source repetition settings. Compare two rendered takes with the same seed. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#MCHITER)

#### 28. MCHSHRED

- Cuts and reorders segments. It distributes mono fragments or reorients the frame of multichannel fragments.
- `repeats chunklen scatter` set the shredding and `outchans` sets the output frame in mode 1.
- Show the different routing consequences of the two modes and a measured channel timeline of the result. Keep the randomly generated cut and routing order separate from the authored controls. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#MCHSHRED)

### Native speaker layouts

The following matrices describe the supplied numbering examples. Each column across a row corresponds to one physical position. The matrices are readouts of native conversion choices and contain no extra command argument.

| FRAME SHIFT mode | Physical position indices in ring order | Output channels in forward conversion | Reverse command |
|---|---|---|---|
| 5, documented seven-channel example | 1, 2, 3, 4, 5, 6, 7 | 1, 3, 5, 7, 6, 4, 2 | `frame shift 5 in.wav out.wav -b` |
| 8, documented eight-channel example | 1, 2, 3, 4, 5, 6, 7, 8 | 7, 2, 4, 6, 8, 5, 3, 1 | `frame shift 8 in.wav out.wav -b` |

| FMDCODE layout | Target geometry or ordering stated by usage | Compatible WAVEX positions |
|---|---|---|
| 1 | Mono, W only | Yes |
| 2 | Stereo, W ± Y | Yes |
| 3 | Square | — |
| 4 | Quad in FL, FR, RL, RR order | Yes |
| 5 | Pentagon | — |
| 6 | 5.0 in WAVEX order | Yes |
| 7 | 5.1 in WAVEX order with silent LFE | Yes |
| 8 | Hexagon | — |
| 9 | Octagon with front pair, 45° | — |
| 10 | Octagon with front-centre speaker | — |
| 11 | Cube using square order, low/high interleaved | — |
| 12 | Cube using quad order, low quad then high quad | Yes |

For other layouts the usage gives the general rule of anticlockwise order from front centre, with exceptions listed above. Exact angles, orders for exceptions and the assigned speaker mask are verified against the decoder before rendering numerical position labels.

## C. Interface module reuse

| Existing named module | Decision | Where and how |
|---|---|---|
| Process paths, CDP help, Source player, Process preset, Render record | Reuse as-is | Same shared shell used by ZIGZAG and HOVER. Preserve executable and process names and add the documented native command in Render record. |
| Fixed number, Integer, Choice, Boolean | Reuse as-is | Layout enumerations, count arguments, flags, and fixed controls. Display native name, range, units and special values. Use Common settings order for duration, channels, gain, splice and Random seed when present. |
| Type 1 curve · numeric and Output timeline | Reuse as-is where the process reads ordinary breakpoint pairs and the clock is known | Rates, focus or width controls only where the corresponding usage marks them variable. Provide overlay, stacked lanes and groups when there is more than one variable parameter. Do not infer native curve support from a graph control. |
| Type 2 curve · source point and Type 3 curve · source span | Reuse as-is where a parameter genuinely reads a source point or span | A source visit may bind to the source waveform. A channel number or a loudspeaker angle does not bind to source time. MCHZIG 2 is an ordered source visit list. |
| Source interval, Segment boundaries, Marker sequence | Reuse as-is where confirmed | RMSINFO scan interval, CASCADE source cuts, MCHZIG source visits. Reuse the interaction and retain the process's own units and spacing checks. |
| Monophonic roll and pitch snap | Reuse as-is on a native note-pitch timeline | Where a process really accepts held note pitches, retain continuous and numeric entry, optional one-semitone snap independent of time, and validate held values at native lookup times. BROWNIAN pitch bounds and TEXMCHAN harmonic data remain their own kinds of inputs. |
| Ordered list | Reuse where the native sequence fits | FRAME SHIFT snake and reorient, MCHANPAN 7, CHORDER output slots. Confirm repeat and zero policies with each definition. |
| Labelled sources and Ordered source bank | Reuse for direct audio roles | Use Labelled sources in TANGENT TWOFILES, TRANSIT variants and SPIN QUAD. INTERLX needs literal `0` after slot 1 and repeat references to one source. Preserve actual slot order in the command. |
| Named file list | Reuse for staged filenames and relinking | NJOIN and TRANSIT/TANGENT LIST and NEWMIX MULTICHAN. Relative references are tied to the selected asset. The native source list grammar remains process-specific. |
| File or auxiliary table and Data files panel | Reuse as-is | Show data exact to the staged command, with pasted file previews, import and download. Attach a structured editor only when a grammar is confirmed. |
| Speaker sets | Reuse the channel-selection interaction where a page edits sets | MCHANPAN's two letter groups and FLUTTER's ordered channel sets each retain their native data form. |
| Pan lane | Use as a reference for cursor and numeric position editing | The existing stereo Pan lane keeps its own axis and gain law. Use the spatial timepoint editor for MCHANPAN position triples. |
| Delay tap editor | Reuse its interaction model. Defer direct reuse until a matching native tap schema exists | MCHANREV exposes echo parameters, with no tap list in its usage. Use TAPDELAY's linked graph, details and exact file pattern as the model for native spatial timepoints. |
| Event prediction | Reuse for verified schedules | TRANSIT and mixfile-generating processes can show actual emitted events after the render. Before render, a predictive implementation needs a native comparison. For random outcomes use measured data or label the preview as schematic. |
| Result player, Output file list, Text result, Printed result, Result file set | Reuse as-is, with opt-in multichannel monitoring in Result player | Use actual channel count, native file set for CHANNELX and CRYSTAL 10, text outputs for mixfiles, and printed reports for RMSINFO, SFPROPS, CHXFORMAT and NJOIN scan. |
| Engine-fault layer | Reuse as-is | A confirmed fault gets an ID, reproducing inputs and a note in the relevant editor. Present native output and its limitations. |
| Derived readout | Reuse as-is | Output count, selected speaker or route position, active native file, fixed versus rotating orbit, and front/back or left/right orientation. |

### Shared spatial tools

| Module | Contract | Initial users and later candidates |
|---|---|---|
| Speaker layout view | Shows native channel labels, routing and monitored levels against a definition-supplied geometry or an indexed strip. A definition describes which objects can be selected or dragged and binds those gestures to an existing native value. It neither owns a routing file nor decides how CDP distributes gains. | MCHANPAN initially. Other pages can use it for interaction or inspection after their own review. |
| Spatial timepoint editor | Binds one timed native file to a numeric table and a timeline, and lets the speaker view select or edit the same timepoint. Each definition supplies the legal columns, clock, parser, serializer and ordering constraints. Import/export uses that native grammar, with undo covering the gesture or paste as a single action. | MCHANPAN 1 initially. Then MCHANPAN 7 and FRAME SHIFT 1–2. FRACTURE's time-indexed envelope sets are a candidate once the nested envelope editor and flag questions are resolved. |
| Monitoring in Result player | Reads the native channel buffers for meters, solo and stereo fold-down for listening, independently of the downloaded file. | Any page returning multichannel audio. Start with MCHANPAN and use the ABFPAN → FMDCODE chain as an independent layout fixture. |

### Storage and reuse boundaries

- Save native values and ordered data once in the process preset. The selected view, zoom, snap preferences and curve grouping are UI settings.
- Give repeated positions distinct timepoint identities so selection survives deletion and undo. Use those identities in the editor only.
- Save source asset references and slot order. Preserve a list's repetition or channel numbering policy across reopening.
- Mode changes keep inactive values available when the user returns to that mode. Render compiles only the active mode's arguments.
- Store the layout used at the moment of render with the result view. A later layout edit describes the next command.
- Load an existing preset before previewing it or editing it spatially. When a preset format changes in a future implementation, use the existing import converter.
- Keep process-specific parser contracts in definitions. A second page can reuse a presentation module without adopting the first page's grammar, ranges or engine fault.
- Show shared graph and table state with the same native filename used in Render record. The monitor has no staged data file.

## D. Faithful editors and RTX proposals

The faithful editors write native arguments and data files. Their speaker views explain or edit those values and their monitors listen to CDP's rendered channels. The following three RTX directions apply to MCHANPAN. Section F identifies the relevant extension for each mode.

| RTX proposal | Faithful page it extends | What the user sees and does | What it writes | DSP beyond CDP |
|---|---|---|---|---|
| RTXMchanpan · Free path | MCHANPAN 1 and 9 | Draw a path inside a speaker array. Drag position and radius independently, set a speed curve, and preview the path through a chosen speaker arrangement. Keep the native ring path editable in its own tab. | An RTX multichannel WAV for the free path. The native ring tab can still write an unchanged CDP `panfile` using representable native timepoints. | Gain calculation for a nonuniform speaker arrangement, continuous position and radius interpolation, and gain smoothing. |
| RTXMchanpan · Event routing | MCHANPAN 2, 5, 6 and 10 | Inspect event boundaries, assign individual events to a speaker or weighted group, and audition the handoff. A seeded schedule can be inspected before rendering and repeated. | An RTX multichannel WAV. Shared native settings and original `switchdata` or `antiphon` are retained in the preset where applicable. | Event segmentation or timing, deterministic routing, per-event gain envelopes, and overlap crossfades. |
| RTXMchanpan · Image morph | MCHANPAN 3, 4 and 7 | Draw separate envelopes for the moving edges of an image. In a mapping, choose how individual input channels move and whether the transition passes through full spread. | An RTX multichannel WAV. The native image and mapping controls still write their original CDP arguments or `pandata`. | Independent channel gain trajectories, smoothing, and optional energy normalization across a changing image. |

All three remain offline spatial transformations of an input sound or source set. Keep RTX controls and rendering separate from the native command. The faithful page retains its process ID and native preset fields.

### Limits that shape the faithful pages

| Native condition | Page implication |
|---|---|
| TRANSIT is an 8-channel ring and produces a mixfile. | Show eight channels and a mixfile result. A sound audition, if feasible, runs a separate named CDP render using the documented mixfile and its sources. |
| TANGENT is written for an 8-channel front-centred ring. | No channel selector. Left/right and approach/recede select native options, and the two native modes keep their parameter sets. |
| Several processes accept mono input only. | Validate WAV channel count at asset intake where the usage is explicit. Stereo adapters belong on an RTX page or in a separate native preparation step chosen by the user. |
| CDP multichannel pan programs assume ring numbering. | Label ring positions as such. Show FRAME SHIFT conversions separately. Selecting a display or monitor layout does not change ring order. |
| FMDCODE's native order can be anticlockwise, WAVEX-specific or tiered by height. | Decode and display according to the chosen layout. Keep its file order when toggling the display. |
| ABFPAN2 emits encoded B-format with a fixed height form. | A B-format file remains encoded even if a separate decoder or headphone monitor is available. |
| Native motion may be randomized or only partly described by usage. | Show bounds and measured result. Label any prediction by its evidence and keep troubleshooting details in Engine notes. |
| Direct panning uses a restricted position domain. | The UI constrains the gesture to documented positions and keeps the selected native `pantype` visible. |
| Some processes modify metadata or produce a text result. | Use the native command on a staged copy where a file would otherwise be changed. Use the existing text or printed-result controls for utility pages. |

### Fault reporting and presets

- Reproduce suspected faults with the same command and files that appear in the Render record. Flag the affected mode and engine, and distinguish a documentation ambiguity from a confirmed engine problem.
- The faithful page retains the documented edit controls even if a particular engine target is pending or fails. Keep the affected data visible along with any diagnostic emitted by CDP.
- Share the faithful process ID with a later RTX page as for CHORD and RTX CHORD. RTX-only values go in a separate preset section. The shared content stays in native units and can still be opened on the faithful page.
- A plotting or monitoring limitation is reported as a display issue. Any change to exported audio, channel order or panning law belongs to an explicitly chosen native command or a separately named RTX page.

## E. Preview and monitoring

### Two preview moments

| Stage | What is visible | What is audible |
|---|---|---|
| While editing | Native values, selected timepoint, documented geometry, and any verified predicted native path | Source audition and the last native result. Audition draft runs the current native command on request and offers its result for monitoring before the user commits to an output. |
| After render | Rendered channel count, sample rate, per-channel levels, active layout, and warnings for a different result layout or a failed render | Selected speaker or listening-only stereo fold-down from the rendered result. |
| Mixfile result | Ordered events and native route values where parsed. Native text and referenced inputs remain visible. | A separately requested native mix render after source binding and format compatibility are verified. |
| Encoded B-format result | Component labels where the order is verified, and the native output container | Decode with a separately selected FMDCODE layout if supported, then monitor that decoded result. |

Keep a single output transport and playhead when switching monitoring modes. Show an Audition draft result by its own name with the command that produced it. A draft can take the same time as a final render, and a fresh random run can differ. When a user edits a native value after rendering, label the audio and meters as the previous result. Pressing Render replaces the result when CDP returns a new file.

### Listening on stereo hardware

| Result | Speaker meter view | Solo listening | Fold-down target |
|---|---|---|---|
| 4 channels with a known layout | Four named layout positions. For FMDCODE layout 4, show FL, FR, RL and RR in native file order. | Select any individual channel for centred headphone audition. | Use the verified left/right positions. Show the coefficients separately from the CDP output. |
| 8 channels with a known ring or decoded layout | Eight numbered or named positions. Octagons with a front pair and a front-centre speaker have different thumbnails. A cube has two height layers. | Select any channel by file index. Keep its position highlighted on the map. | Group by verified left/right side. If the front or rear channel lies on the centre axis, feed it to both sides under the documented monitor matrix. |
| 16 channels with a known ring | 16 numbered meter positions around the ring, or an indexed strip at narrow widths. | Solo any channel on the stereo monitor. | Apply the same layout-based monitor rule with explicit gain normalization over the monitored contributors. |
| Unknown speaker order | Indexed meters and the result's channel count. | Solo by channel index. | Make the user choose a monitor mapping or confirm a verified native layout before enabling a spatial fold-down. |
| Encoded components | Component or index meters, captioned B-format. | Optional diagnostic solo by component, visibly labelled. | Enable the decoded layout monitor after an explicit decode, with the transform and resulting layout named. |

### Monitor controls

1. **Mode.** Choose Solo or Stereo fold-down. Show the selected channel, the fold-down matrix, and whether the file contains speaker channels or encoded components.
2. **Solo.** One clicked speaker sends only its channel to the stereo monitor, centred.
3. **Meter position.** Place indicators on the verified layout or indexed strip. Meter each raw result channel before monitor gain. Peak values identify clipping in the result independently of a quieter stereo monitor.
4. **Fold-down.** Start with a conservative fixed monitor gain. For known speaker maps, propose an explicit matrix grouped by left and right, centred signals split between both, with a fixed scale based on the number and weight of the contributing channels. Keep a verified silent LFE out of the default monitor sum.
5. **Headroom.** Meter stereo after the matrix and monitor gain as well. Let the user lower monitor gain while preserving relative levels. Show any stereo overload separately from an overloaded native channel.
6. **Export.** Download the original native result with the original number of channels. Save monitor preferences with view state. The Render record has the actual CDP output name, with no monitor parameters in its arguments.
7. **Timing.** The stereo monitor should seek the same point in the native file when switching between an individual channel and the fold-down. Loading another result resets the selection if its channel count has changed.
8. **File validity.** When an output container cannot be read in the browser, show the file and the specific limitation. Keep file download available.

Solo, the level meters and stereo fold-down are monitoring of a native result. Binaural spatialization, headphones rendering for export, and a replacement panning law are RTX ideas. A second native decode or mix render, when supported, is a separate CDP operation with its own recorded command.

### Monitoring fixture · ABFPAN → FMDCODE

Generate a first-order horizontal B-format asset from the same mono WAV used to check the source player. ABFPAN uses `-b` to turn off decoding and `-o4` to request four encoded channels. FMDCODE reads those channels from the intermediate WAV. This test chain checks the shared monitor independently of MCHANPAN and does not specify another editor.

```text
abfpan -b -o4 in.wav encoded.wav 0 1
fmdcode encoded.wav out.wav 2
```

| Layout check | Exact invocation after encoding |
|---|---|
| Stereo, native generic output | `fmdcode encoded.wav out.wav 2` |
| Quad in FL, FR, RL, RR order with speaker positions requested | `fmdcode -x encoded.wav out.wav 4` |
| Front-pair octagon written as plain WAVE | `fmdcode -w encoded.wav out.wav 9` |

The installed desktop binaries ran the chain on the 44.1 kHz mono test WAV. The intermediate was four-channel PCM and the three decoder invocations returned two, four and eight channels respectively. The same desktop decoder could not open the three- or four-channel `.amb` files produced by the installed encoder. Confirm both containers separately in the project runtime.

| Verification | Evidence to collect |
|---|---|
| Handoff | Inspect the intermediate header, then check whether the selected FMDCODE build accepts it directly. Compare with a known-good B-format file so a reader failure can be distinguished from an encoder failure. |
| Layout order | Check stereo and quad channel order with identifiable signals. Compare the two octagon orientations and the two cube orderings. |
| Format flags | Compare output headers for generic, plain WAVE and compatible WAVEX-position runs. |
| Monitor behavior | Solo by decoded output index. Verify identical native WAV bytes when changing monitor gain or mode, and confirm the same playback cursor position after switching. |
| Sixteen channels | Use a verified 16-channel ring output from an applicable MULTICHANNEL process to test the monitor separately. |

Fixture references [ABFPAN usage](../briefs/spatial-usage-reference.md#abfpan) and [FMDCODE usage](../briefs/spatial-usage-reference.md#fmdcode).

## F. Full design · MCHANPAN

Review MCHANPAN as one process. Build mode 1 first to check the native position file, speaker gestures and monitoring. Add the other modes after their individual native checks. The [supplied MCHANPAN usage](../briefs/spatial-usage-reference.md#mchanpan) is the source for all native names, argument forms and data formats below.

### Shared MCHANPAN page

- Use `Mchanpan.html` with the shared header, CDP manual, presets and a mode chooser. The command header displays `mchanpan mchanpan` and the selected mode.
- Show a Source player for `inf`, or Labelled sources in native order for mode 6. Display channel metadata and enforce mono where the reference says so. Other channel constraints are build-time checks.
- Use the common output-name control for `outf`. Show the `outchans` Integer in Common settings wherever the command accepts it. In mode 7 show the mapping width from the input instead.
- Show the mode's native controls with labels containing native names, legal bounds and units. Use bounds stated below. Complete the other bounds from source or a direct run before implementation.
- Use the speaker view, spatial timepoint editor and monitor where the mode needs them. Use existing Type 1 lanes for parameters identified as variable. With multiple lanes, provide stacked, grouped and full overlay views, show the editable trace and keep independent scales and preset recall.
- Import or export a native data file in the mode that uses it. Its timepoints, ordered channel list or assignments have one shared state for graphic and numeric edits. Keep the staged native file and exact command in the Data files and Render record panels.
- Commit a drag, insertion, deletion or accepted import as one undoable edit. Preserve typed values and optional independent time and speaker snapping where applicable.
- With a smaller output count, mark invalid speaker references and keep the entered values available for repair. Changing modes preserves inactive authored data for the return to that mode.
- Distinguish the editable display, a schematic path, and the actual rendered signal. Audition a native draft on request. The Result player shows per-channel levels, solo and stereo fold-down for listening.

### Mode 1 · Timed path

The user inserts timepoints in the timeline and drags the selected position on the ring. At each timepoint a choice distinguishes a direct transfer, a clockwise arc, and an anticlockwise arc. The exact values are editable in the table.

```text
+-------------------------------------------------------------+
| MCHANPAN  [Mode 1: Timed path v]   [Manual] [Presets]       |
| Source inf [Load mono] [Play]          Output [outf]        |
| outchans [8]  -f focus [CDP default]    [Speaker snap]      |
|                 1 FRONT                                     |
|             8           2                                   |
|           7      +        3      Selected timepoint         |
|             6           4        time [1] position [2.5]    |
|                 5                pantype [Clockwise v]      |
| Time  [0]---------o---------[2]  [Add] [Delete] [Undo]      |
| panfile: time  pan-position  pantype   [Import] [Export]    |
| [Render] [Command]    Result: meters | Solo | Fold-down     |
+-------------------------------------------------------------+
```

| Panel, top to bottom | Proposed contents | Module and initial state |
|---|---|---|
| Header | MCHANPAN, `mchanpan mchanpan`, MULTICHANNEL. Mode 1. Manual and preset controls. | Shared shell, Process paths, CDP help, Process preset. |
| Source | Load one mono file. Show source duration, waveform and audition control. | Source player. No source on initial opening. Use a mono fixture of at least 2 s for the proposed initial path. |
| Native parameters | Output channels (`outchans`, documented minimum 3 for this mode, maximum to verify). Focus (`-f focus`, range to verify, with documented values 0.9 and 1). | Integer in Common settings, initial example 8. Optional Fixed number for focus. Initial state uses CDP's default by omitting the flag. |
| Speaker layout | Numbered eight-channel ring with front marked at 1. Selected point, arrow and path type. | Speaker layout view. Speaker snap initially off. Direct always selects a whole nonzero speaker. |
| Motion and selection | The `panfile` columns are `time pan-position pantype`. Direct (0) uses nonzero whole speaker positions. Clockwise (1) and Anticlockwise (−1) accept fractional positions, including between 0 and 1 on the wrap from the last speaker to 1. | Spatial timepoint editor and numeric table. Start at time 0, speaker 1, with the clockwise example below as a proposed template. |
| Data files | Preview staged `panfile.txt`, with import and export. Show selected timepoint in both views after import. | File or auxiliary table and Data files panel. Preserve native numeric values on round trip. |
| Result | Render record, native output, layout metres and Solo / Stereo fold-down. | Result player with multichannel monitor. The record names the exact pan file and audio output. |

**Initial clockwise example**

```text
0 1 1
1 2.5 1
2 5 1
```

The proposed eight-channel starting command sends that file before `outchans`.

```text
mchanpan mchanpan 1 in.wav out.wav panfile.txt 8
```

Entering the documented focus example 0.9 adds the native option.

```text
mchanpan mchanpan 1 in.wav out.wav panfile.txt 8 -f0.9
```

Selecting Direct uses the same invocation with a different staged file. The following example uses whole speaker numbers.

```text
0 1 0
1 4 0
2 5 0
```

| Prototype verification | Evidence to collect |
|---|---|
| Native parsing | Confirm the time unit, time-zero rule, path-type ownership and precision. Run both example files directly with the native command and with the staged browser engine. |
| Mode 1 spatial difference | Use the same input and endpoints for a direct, clockwise and anticlockwise path. Check which channels become active and in what order. Include a fractional wrap position between the last speaker and 1. |
| Focus | Test the documented values 1 and 0.9 and the omitted default. Measure at an integer speaker position and check relative levels with the meters. |
| Numeric and gesture parity | Move a point on the ring, move its time in the timeline, and type the corresponding values. Check that the exported tokens and native output agree for the same numeric input. |
| Import and undo | Import a valid file, make one gesture, then undo. Rendering should again use the imported timepoint values. Report an invalid Direct position without disturbing the current file. |
| Count changes | Change the proposed 8-channel layout after entering a higher-numbered speaker. Keep that timepoint visible with its invalid channel reference. Revalidate it when the channel count is restored. |
| Audio archive | Verify that monitor switching leaves the rendered file and its 8-channel header unchanged. |

**Faithful and RTX.** The faithful ring writes the three native columns in `panfile` and shows the chosen kind of connection. The RTX Free path can add an inside-the-ring path and positions for a nonuniform speaker arrangement. Those additions use the RTX renderer.

### Mode 2 · Switch detected events

The user builds a cyclic speaker order by clicking speakers or typing channel numbers. The event strip shows where the source has silence long enough for a switch once the detection has been verified. Selecting an event highlights its place in the route.

```text
+-------------------------------------------------------------+
| MCHANPAN  [Mode 2: Switch events v]   [Manual] [Presets]    |
| Source inf [Load mono] [Play]          Output [outf]        |
| outchans [8]     -f focus [ ]     -m minsil [ ] ms          |
| Source events     [event 1] [event 2] [event 3]             |
| Speaker ring                      Route position | speaker  |
| [Click speaker to add]                    1      | 1        |
|                                            2      | 4       |
| switchdata [Move] [Delete] [Import] [Export]                |
| [Render] [Command]    Result: meters | Solo | Fold-down     |
+-------------------------------------------------------------+
```

| Native command element | Control and mapping |
|---|---|
| `inf outf outchans` | One mono source, output name and explicit count. |
| `switchdata` | Ordered list of output channels in a text file. Reorder entries or click the speaker view to append one. CDP returns to the first entry at the end. Confirm delimiters and repeat policy before encoding the file. |
| `-f focus` | Optional focus field. The usage illustrates 1 for full signal at the chosen speaker and 0.9 for some signal in its neighbours. |
| `-m minsil` | Optional minimum silence in milliseconds. Use it to update the verified event strip, with a separate indicator for results measured after a render. |

The editor generates `mchanpan mchanpan 2 inf outf switchdata outchans [-ffocus -mminsil]`.

**Faithful and RTX.** The faithful page passes the list and lets CDP detect and switch events. RTX Event routing could let the user override an event boundary or routing entry, and set a per-event crossfade through its own renderer.

### Mode 3 · Spread detected events in steps

Select an event and inspect the centre and the spread of its output. The ring marks the outer edges and the active channels behind them, including a possible gap inside the image. Turn on the native stepwise widening to control expansion from event to event.

```text
+-------------------------------------------------------------+
| MCHANPAN  [Mode 3: Spread events v]  [Manual] [Presets]     |
| Source inf [Load mono] [Play]          Output [outf]        |
| outchans [8]  minsil [ ] ms    [-s Stepwise widening]       |
| Source      [event 1]    [event 2]    [event 3]             |
| Time lanes  centre:  o----------o                           |
|             spread:  o-----o----o     [Stack / Group / All] |
| Ring at selection: centre | active bands | outer edges      |
| depth [ ]     rolloff [ ]     [Exact values]                |
| [Render] [Command]    Result: meters | Solo | Fold-down     |
+-------------------------------------------------------------+
```

| Native command element | Control and mapping |
|---|---|
| `inf outf outchans` | One mono source, output name and explicit count. |
| `centre` | Fixed or varying centre of spreading. Edit a native value in the lane or select it on the ring. |
| `spread` | Fixed or varying total width from the far left to the far right of the centre. Minimum 1 in mode 3. |
| `depth` | Channels utilized on each side behind the leading edges. Show the extent independently of total width. |
| `rolloff` | Fixed number 0–1. At 0 there is no fall. At 1, level is divided by the number of active channels. |
| `minsil` | Minimum silence in milliseconds, used to identify successive events. This form is positional. |
| `-s` | Stepwise widening by one channel on both sides per event up to the specified spread. The usage requires whole-number spread and depth. CDP8 also rejects breakpoint files for centre, spread and depth when this switch is on. Keep their curves available for use when the switch is off. |

The editor generates `mchanpan mchanpan 3 inf outf outchans centre spread depth rolloff minsil [-s]`. The accepted breakpoint operand and clock for `centre` and `spread` are build-time checks.

**Faithful and RTX.** The faithful page changes native centre, width and depth and shows their effect on the event view. RTX Image morph could change how each edge widens or crossfades at each event using independent gain envelopes.

### Mode 4 · Spread an image gradually

The user selects the centre and draws the change in spread, then scrubs the cursor to inspect the image. The ring shows the position of the centre and the span of the two edges. A selected spread point remains editable numerically.

```text
+-------------------------------------------------------------+
| MCHANPAN  [Mode 4: Gradual spread v]  [Manual] [Presets]    |
| Source inf [Load] [Play]               Output [outf]        |
| outchans [8]  centre [ ]  depth [ ]  rolloff [ ]            |
| Time lane   spread:   o------o-------o                      |
| Ring at cursor     [centre] [left edge] [right edge]        |
| Selected timepoint   [time] [value] [Add] [Delete] [Undo]   |
| [Data files] [Render]   Result: meters | Solo | Fold-down   |
+-------------------------------------------------------------+
```

| Native command element | Control and mapping |
|---|---|
| `inf outf outchans` | Source, output name and explicit count. Accepted input channels require verification. |
| `centre` | Choose a whole speaker on the ring or in a numeric field. The usage describes a variable centre, but CDP8 rejects its breakpoint file and fractional centres in this mode. Verify the pinned engine and note the discrepancy in the page. |
| `spread` | Fixed or varying total width. Minimum 0 in mode 4. |
| `depth` | Controls the number of channels used behind each edge. Show its relationship to the total spread at the cursor. |
| `rolloff` | Fixed number 0–1, with the same end states as mode 3. |

The editor generates `mchanpan mchanpan 4 inf outf outchans centre spread depth rolloff`. Confirm the native breakpoint operands and clock for the active lanes before serializing a variable value.

**Faithful and RTX.** The faithful page keeps the native image driven by one centre and one spread. RTX Image morph could support asymmetric left and right extents and its own per-channel gain normalization.

### Mode 5 · Antiphonal detected events

Click speaker labels to assign them to two groups and see the resulting token. Audition either group in the resulting file through the monitor. The event strip can show the detected boundaries after the implementation has verified them.

```text
+-------------------------------------------------------------+
| MCHANPAN  [Mode 5: Antiphonal events v] [Manual] [Presets]  |
| Source inf [Load] [Play]               Output [outf]        |
| outchans [8]          minsil [ ] ms                         |
| Speaker ring       [Edit group A] [Edit group B]            |
| Group A [1 2 3 4]     Group B [5 6 7 8]                     |
| antiphon  abcd-efgh                                         |
| Source events        [A] [B] [A] [B]                        |
| [Render] [Command]    Result: meters | Solo | Fold-down     |
+-------------------------------------------------------------+
```

| Native command element | Control and mapping |
|---|---|
| `inf outf outchans` | One source, output name and explicit count. Check native channel requirements before imposing them. |
| `antiphon` | Two named speaker groups, written as one argument with two letter strings separated by a hyphen. The reference example `abcd-efgh` uses channels 1–4 and 5–8. |
| `minsil` | Minimum silence in milliseconds for the switches between events. Positional in this mode. |

The editor generates `mchanpan mchanpan 5 inf outf antiphon outchans minsil`.

**Faithful and RTX.** The faithful page writes the two-group token and CDP determines switching. RTX Event routing could add event-specific group overrides and proportional speaker weights with its own gain stage.

### Mode 6 · Antiphonal timed sources

Load and reorder one or more sources, select two speaker groups, and edit when to switch groups. The event-duration and gap controls stay distinct. A timing view shows what the controls describe and marks measured events separately.

```text
+--------------------------------------------------------------+
| MCHANPAN  [Mode 6: Antiphonal sources v] [Manual] [Presets]  |
| Sources [inf1] [inf2] [Add] [Reorder]    Output [outf]       |
| outchans [8]      splice [ ] ms                              |
| Speaker ring   Group A [1 2 3 4]  Group B [5 6 7 8]          |
| antiphon abcd-efgh                                           |
| Time lanes  eventdur: o-------------o                        |
|             gap:      o---o---------o  [Stack / Group / All] |
| [Data files] [Render]    Result: meters | Solo | Fold-down   |
+--------------------------------------------------------------+
```

| Native command element | Control and mapping |
|---|---|
| `inf1 [inf2 ..] outf outchans` | Labelled sources in argument order, output name and explicit channel count. The usage allows one or more inputs in this mode. |
| `antiphon` | Group A and B edits produce the same single hyphen-separated letter token as mode 5. |
| `eventdur` | Fixed or varying time before switching to the next output-channel set. |
| `gap` | Fixed or varying time gap between switching events. |
| `splice` | Fixed splice duration in milliseconds, in Common settings. |

The editor generates `mchanpan mchanpan 6 inf1 [inf2 ..] outf antiphon outchans eventdur gap splice`. Check the native clock and breakpoint format for the two varying values before implementation.

**Faithful and RTX.** The faithful page passes the source order, timing and native splice. RTX Event routing could add per-source group weights and an overlapping transition with its own gain and envelope processing.

### Mode 7 · Move between channel configurations

The user enters a timepoint and maps every input channel to a destination. The input and output channel labels stay visible. A Full spread button gives the selected timepoint an all-zero assignment, with a different display from a normal mapping.

```text
+-------------------------------------------------------------+
| MCHANPAN  [Mode 7: Channel mappings v] [Manual] [Presets]   |
| Source inf [Load multichannel] [Play]   Output [outf]       |
| Frame from source: [4 channels]         rolloff [ ]         |
| Time  [mapping 1]---[Full spread]---[mapping 3]             |
| Selected timepoint  [time]   [Full spread] [Add] [Delete]   |
| Input channel          1       2       3       4            |
| Output destinations   [4]     [1]     [2]     [3]           |
| pandata [Import] [Export] [Undo]  [Render] [Command]        |
| Result: mapped channel meters | Solo | Fold-down            |
+-------------------------------------------------------------+
```

| Native command element | Control and mapping |
|---|---|
| `inf outf` | One source with N channels, and an output name. Display N mapped positions. The command has no explicit `outchans` slot. |
| `pandata` | Time plus an ordered destination for every input channel. Read the stored output list left to right against input channels 1 through N. With four inputs, `1 4 1 2 3` means time 1 and destinations 4, 1, 2 and 3. |
| All-zero `pandata` timepoint | The Full spread control writes zero once per input channel, for example `2 0 0 0 0`. The output is distributed equally across the frame at that timepoint. |
| `rolloff` | Fixed number 0–1 for the loss of level when spread across channels. |

The editor generates `mchanpan mchanpan 7 inf outf pandata rolloff`. The usage describes the native transition between mappings as spreading to all channels before contracting. Show that passage as a schematic until its timing has been checked.

**Faithful and RTX.** The faithful page writes the mapping and full-spread forms and lets CDP make the transition. RTX Image morph could provide individual input-channel paths and an adjustable amount of intermediate spread, using its own gain interpolation.

### Mode 8 · GUI composite

The CDP manual describes a process run inside a moving multichannel image in Sound Loom or Soundshaper. The supplied usage gives no standalone command, parameter names or file form for it. In this CLI-based design, mode 8 appears as a reference entry in the mode chooser. It opens an explanation of the composite without rendering. [CDP manual](https://www.composersdesktop.com/docs/html/cgromc.htm#MCPANUNDERSTANDING)

```text
+-------------------------------------------------------------+
| MCHANPAN  [Mode 8: GUI composite v]  [Manual] [Presets]     |
| Composite processing inside a moving multichannel image.    |
| Native command, controls and data file: undocumented.       |
| [Read CDP manual]        [Choose a command-line mode]       |
| Render unavailable in this reference view.                  |
+-------------------------------------------------------------+
```

| Native element | Control and mapping |
|---|---|
| Mode 8 | Reference state with the manual entry. It writes no CLI arguments or data files. |

**Faithful and RTX.** The faithful browser page describes the GUI composite and retains its separate mode number. RTX Free path could audition a rendered sound from an explicitly chosen preceding process as its input, then use its own spatial renderer. That workflow remains separate from the Sound Loom and Soundshaper composite.

### Mode 9 · Rotate a mono sound

Choose the starting speaker and set a fixed or varying rotation speed. Choose the native rotation direction. The speaker view shows the start and direction and the speed lane shows the current rate. It shows a moving cursor only when its agreement with the engine has been measured.

```text
+-------------------------------------------------------------+
| MCHANPAN  [Mode 9: Rotation v]      [Manual] [Presets]      |
| Source inf [Load mono] [Play]          Output [outf]        |
| outchans [8]       startchan [ ]       focus [ ]            |
| Speaker ring [Select start]     [-a Anticlockwise]          |
| speed [Fixed / Curve]  cycles/s                             |
|                  o-------o---o    [Time] [Rate] [Undo]      |
| [Data files] [Render] [Command]                             |
| Result: meters | Solo | Fold-down                           |
+-------------------------------------------------------------+
```

| Native command element | Control and mapping |
|---|---|
| `inf outf outchans` | One mono source, output name and explicit count. |
| `startchan` | A numbered starting speaker, selectable on the ring or numerically. |
| `speed` | Numeric rotation rate in cycles per second or its native time-varying form. Native breakpoint representation and clock require confirmation. |
| `focus` | Positional focus value. Show the reference's 1 and 0.9 examples and verify the accepted range. |
| `-a` | Direction switch. The prose describes off as clockwise and on as anticlockwise for rotation. |

The synopsis gives `mchanpan mchanpan 9 inf outf outchans startchan speed focus [-a]`. Some usage descriptions call rotation mode 8. The CDP8 parser subtracts one from command-line mode numbers and dispatches internal case 8 to rotation, so this is mode 9. Check the pinned engine before enabling the command. [CDP8 dispatch and parser](https://github.com/ratoci/CDP8/blob/main/dev/standalone/mchanpan.c#L369-L425)

**Faithful and RTX.** The faithful page uses the native starting channel, rate, focus and direction. RTX Free path could add radius changes around the orbit and rotation around an off-centre point with its own speaker gain calculation.

### Mode 10 · Switch detected events at random

The user sets the silence threshold, the number of events to group, and restrictions on the random switch. The ring marks which speakers are adjacent to a selected one. After rendering, the event strip can show observed destinations when they can be reliably measured.

```text
+-------------------------------------------------------------+
| MCHANPAN  [Mode 10: Random switch v] [Manual] [Presets]     |
| Source inf [Load mono] [Play]          Output [outf]        |
| outchans [8]   -m minsil [ ] ms    -f focus [ ]             |
| -g grouping [ ]         [-r Randomize group size]           |
| [-a Forbid adjacent steps]   Ring [adjacent speakers]       |
| Events   [event 1] [event 2] [event 3]                      |
| [Render] [Command]    Result: meters | Solo | Fold-down     |
+-------------------------------------------------------------+
```

| Native command element | Control and mapping |
|---|---|
| `inf outf outchans` | One mono source, output name and explicit count. |
| `-f focus` | Optional focus field with the documented 1 and 0.9 examples. |
| `-m minsil` | Optional threshold in milliseconds for separating source events. |
| `-g grouping` | Optional maximum number of events assigned to one output channel before switching. |
| `-a` | Forbid steps between adjacent output channels. Verify valid counts and wrap adjacency. |
| `-r` | Randomize the number of grouped events at each output channel. |

The editor generates `mchanpan mchanpan 10 inf outf outchans [-ffocus -mminsil -ggrouping] [-a] [-r]`.

**Faithful and RTX.** The faithful page leaves the random order to CDP and exposes the two native switches. RTX Event routing could show a reproducible seeded schedule, let the user lock or replace particular destinations, and use that schedule for its own render.

## G. Open questions

### Owner decisions

1. **Monitoring layouts.** Which four-, eight- and sixteen-channel layouts should be offered first?
2. **Stereo fold-down.** Which listening matrix should open by default, and should monitor gain be recalled across processes?
3. **Editing defaults.** Should MCHANPAN start with speaker snap on for rotating paths, and should the numeric timepoint table start open?
4. **Mixfile scope.** Should the first mixfile workflow cover native inspection and handoff, or also offer editing of verified route fields?
5. **RTX scope.** Which of Free path, Event routing and Image morph should be designed further, if any?

### Build-time checks

Answer these from the [CDP8 source in `dev/`](https://github.com/ratoci/CDP8/tree/main/dev) or with a direct test render before building the relevant page. Record the exact command, any fixture files and the outcome. Treat mismatches between the usage, manual and engine as explicit findings.

#### Native MULTICHANNEL contracts

1. **MCHANPAN 1 time.** What are the unit, first-time and ordering rules for `panfile`? How does CDP handle duplicates, out-of-span times, and the interval before the first or after the last point?
2. **MCHANPAN 1 segment.** Does `pantype` govern the outgoing or incoming segment? Which fractional and zero positions can border a change between Direct and rotation, including the wrap at N/1?
3. **MCHANPAN 1 bounds.** What are the complete output-channel and focus ranges, including the focus default? At fractional positions, what distribution does focus apply across the neighbouring outputs?
4. **MCHANPAN modes 8 and 9.** CDP8 dispatches the GUI composite and rotation separately. Confirm mode 9 and its `-a` flag in the pinned engine. A CLI binding for the mode 8 composite requires a separate native contract. [CDP8 source](https://github.com/ratoci/CDP8/blob/main/dev/standalone/mchanpan.c#L369-L425)
5. **MCHANPAN lists.** What are the list delimiters and repeat rules for `switchdata` and `pandata`? Must nonzero `pandata` entries be unique? What forms and input channel counts do modes 4–6 accept, and what are the allowed letters and overlap rules for `antiphon`?
6. **MCHANPAN variable controls.** Confirm the supported breakpoint operands and their clocks for the documented variable values and for `depth` and `rolloff`. CDP8 rejects a `centre` breakpoint file in mode 4 and `centre spread depth` breakpoint files with mode 3 `-s`. Confirm those rules in the pinned engine, along with `grouping` bounds. [CDP8 source](https://github.com/ratoci/CDP8/blob/main/dev/standalone/mchanpan.c#L2193-L2239)
7. **FRACTURE.** Confirm the `-s` spelling for stack randomization, `-y` versus the described `-z` stacking flag, whether `-z` can also carry `zpoint`, the missing `GAIN` slot and the empty optional group in mode 2. Confirm `etab` clocks, bounds and whether a fixed mode 2 `frnt` value outside the ring uses the same rules as a moving one.
8. **CRYSTAL.** How does `vdat` separate vertices from envelope timepoints? What limits replace the placeholders, and how do `FOG OUTCNT` relate to mode 10's arguments and soundfile set?
9. **CASCADE and FLUTTER.** Confirm native cut-list units and delimiters, and how a FLUTTER set ends in `chanseq`. Verify permitted duplicate or overlapping channel assignments. Which clock reads each variable control?
10. **BROWNIAN and CRUMBLE.** Confirm omitted bounds and units, including BROWNIAN pitch steps and channel counts, and CRUMBLE's supported `orient` values and stage lengths. Confirm native event lookup times for variable values.
11. **MCHANREV, MCHITER, MCHSHRED, MCHSTEREO, MCHZIG and MTON.** Confirm input channel rules, maximum channel counts and constants hidden by formatting. Is `ochandata` an inline list or a file? What units, bounds and separators does `timefile` require?
12. **FRAME SHIFT 1–2.** What are the clock, time units and ordering details for changes of snake route and rates? What happens at a route change during rotation? Verify permutation requirements and the minimum channel count in each mode.
13. **FRAME SHIFT 3–8.** How are `reorient` and multi-channel `chaninfo` passed? What input counts support bilateral and BEAST conversions? Verify the two mapping examples, especially on the return conversions.
14. **SPIN.** In QUAD, does `-c cmx` belong to mode 1 as the command shows or mode 2 as the prose says? Confirm channel-count and centre bounds, the rate lookup clock, and the different buffer options.
15. **STRANS MULTI.** Confirm ordinary variable-value files, the bounds of speed and semitone transposition, and the behavior of `-o` when output duration differs from input duration. Which clock applies to vibrato?
16. **MULTIMIX CREATE.** What are the output-count rule in modes 1–3, the exact routing of modes 4–5, and the accepted `stage wide rearwide rear balance skip` values?
17. **Mixfile grammar.** What is the complete NEWMIX MULTICHAN record prefix and filename syntax? Are generated MULTIMIX, PANORAMA and TRANSIT documents accepted without alteration when staged with their source files?
18. **PANORAMA.** What is the complete angle list grammar, including 0 versus 360, duplicate angle positions, ordering, and the permitted `sounds_ao` span for asymmetric arrays?
19. **TANGENT.** Confirm the artifact type and exact bounds for `foc steps dec bal slow`, the filename and jitter file grammars, and the event locations the engine can expose. Resolve the minimum source count in SEQUENCE, where the manual describes three or more but the synopsis lists two required operands.
20. **TRANSIT.** Confirm end-to-end span and step counts from the documented edge-to-centre values, the allowable focus cut at N/1, the bounds of mode 5 distance, and whether DOPLFILT uses the same `fdec` range as FILTERED. Settle `thres` versus THRESH naming and the LIST grammar.
21. **TEXMCHAN.** Resolve the shared `-p` spelling, the full `notedata` grammar for each mode, channel constraints and deferred scatter and pitch limits. Confirm which parameters are eligible for native variable values.

#### Native M-C TOOLKIT contracts

22. **ABFPAN.** Which decoded layout corresponds to the default and how does `-o3/-o4` act with and without `-b`? Confirm the accepted orbit range and output container combinations.
23. **ABFPAN2.** Confirm accepted optional height syntax, supported containers with and without `-w`, and the B-format component order for 5 and 9 channels.
24. **FMDCODE.** Which encoded orders and file headers does it accept? What is each layout's precise speaker order and mask? Can `-w` and `-x` appear together, and what happens on incompatible layouts?
25. **CHANNELX, CHORDER, CHXFORMAT and INTERLX.** Confirm channel list limits and repeated selections, the real mask list and flag precedence, INTERLX's file ceiling hidden behind a placeholder, and how a silent slot expands with a stereo first source.
26. **NJOIN, NMIX, RMSINFO and SFPROPS.** Confirm staged filename syntax, cue-file structure, offset and scan limits, plus the formats in each print mode. Which utility containers can the browser read for an immediate native preview?

#### Runtime and pilot fixture

27. **Engine availability.** Which builds supply MCHITER, MCHSTEREO, MCHZIG, MTON, TEXMCHAN and FRAME? Establish how the existing MCHITER side module relates to the pinned runtime.
28. **Pilot runtime.** Verify MCHANPAN in the project worker. Re-run the ABFPAN → FMDCODE monitor fixture with the pinned engines and confirm how they read and write encoded PCM and `.amb` containers.

## Recommendation

Review the full MCHANPAN design first. Build mode 1 with the speaker view, spatial timepoint editor and monitor. Then add the other native modes after checking their commands and data. Use the standard table layout for utilities and routing. Take the remaining spatial processes through individual design and approval before building them.
