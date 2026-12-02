# Spatial design proposal for MULTICHANNEL and M-C TOOLKIT

Use the shared CDP shell for both families, with a speaker view and time editor that operate on the same native parameters. For authoring a path, start with the speakers and edit the timing beneath them. For permutations, input lists, and mixfile routing, start with the data and keep the speaker view available for inspection. Prototype MCHANPAN mode 1 and FMDCODE to establish the two ends of this design, writing a position file and interpreting a decoded channel layout. The [supplied CDP usage reference](../briefs/spatial-usage-reference.md) is the source for every native parameter, mode, bound, and file form in this proposal.

| Decision | A · Speaker view first | B · Timeline and routing table first |
|---|---|---|
| Speaker layout | Numbered ring or array is the main view. The current native mode determines the layout and what can be selected. | A compact numbered channel map sits beside timepoints, routes, or a layout selector. |
| Path drawing | Place positions or edit a geometric control on the layout. Draw each connection according to its native process rule. | Enter timepoints, channel assignments, and options explicitly. The layout shows the selected interval or mapping. |
| Motion | Scrub the output timeline to inspect a point on the path and its associated values. | Use stacked, grouped, or overlaid lanes with an active lane and separate value scales. |
| Editing | Click to select, drag positions, edit the selected timepoint numerically, optionally snap to speakers. | Add, move, copy, and delete timepoints or reorder channel entries. Drag a chart handle or type the value. |
| Processes served | MCHANPAN 1 and 9, TANGENT, TRANSIT, SPIN, ABFPAN, ABFPAN2 and PANORAMA. | FRAME SHIFT, MCHANPAN 2–7 and 10, FLUTTER, MCHSTEREO, mixfile workflows, CHORDER, INTERLX and FMDCODE. |
| New modules | Speaker layout view and, where a native timepoint has several fields, Spatial timepoint editor. | The same two modules. Fixed controls and Ordered list cover the static cases. |
| Build effort | More work per process to define which gestures are legal and verify native motion. | Less work for documented scalar, list and permutation cases. Full mixfile authoring waits on the file grammar. |

## A. Process inventory

MULTICHANNEL and M-C TOOLKIT have separate family headings and indexes. TANGENT and TRANSIT are CDP sub-groups under MULTICHANNEL. A repeated command in an inventory separates mode-specific inputs, parameters, routing, or file forms. The two tables cover 31 and 11 commands respectively.

**V** marks a value explicitly described as time-varying. A time-indexed native data file is identified in the file column. A **?** marks an omission or inconsistency in the usage, linked to the open questions below. Counts denoted by *N* come from a named argument or an input, as indicated. A channel count derived from a named decoder layout is a display count and should be checked against the result header.

### MULTICHANNEL

| Command and usage | Modes | Inputs | Output channels or result | Parameters and options | Data files and format |
|---|---|---|---|---|---|
| [`brownian motion`](../briefs/spatial-usage-reference.md#brownian) | 1 | One mono waveform, first and last sample 0 | `chans` | `chans dur att` **V** `dec` **V** `plo` **V** `phi` **V** `pstart sstart step` **V** `sstep` **V** `tick` **V** `seed`; `-a arange` **V**, `-m minamp` **V**, `-s aslope` **V**, `-d dslope` **V**, `-l` | Time-variable values documented, file grammar and lookup clock ? |
| `brownian motion` | 2 | One mono source, replayed whole at the selected pitch | `chans` | `chans dur plo` **V** `phi` **V** `pstart sstart step` **V** `sstep` **V** `tick` **V** `seed`; `-a arange` **V**, `-m minamp` **V**, `-l` | As mode 1 without attack and decay values |
| [`cascade cascade`](../briefs/spatial-usage-reference.md#cascade) | 1 / 2 / 3 / 4 / 5 | One N-channel input in 1. One mono input in 2–5 | 1: N, same channels. 2–3: stereo. 4–5: 8 | `clipsize` **V**, `echos` **V**, `clipmax` **V**; `-e echosmax` **V**, `-r rand` **V**, `-s seed`, `-N shredno` **V**, `-C shredcnt` **V**, `-a -l -n` | Time-variable values documented, file grammar and clock ? |
| `cascade cascade` | 6 / 7 / 8 / 9 / 10 | One N-channel input in 6. One mono input in 7–10 | 6: N. 7–8: stereo. 9–10: 8 | `cuts` replaces `clipsize clipmax`; `echos` **V** and the same options | `cuts`, successive source cut times. Units, boundaries and separators ? |
| [`crumble sound`](../briefs/spatial-usage-reference.md#crumble) | 1 | One mono | 8 | `stt dur1 dur2 orient size` **V** `rand` **V** `iscat` **V** `oscat` **V** `ostrch` **V** `pscat` **V** `seed`; `-s splice`, `-t tail` **V** | Variable values on output time, file grammar ? |
| `crumble sound` | 2 | One mono | 16 | Adds `dur3` after `dur2` | As mode 1 |
| [`crystal rotate`](../briefs/spatial-usage-reference.md#crystal) | 1 / 2 / 3 / 4–6 / 7–9 | One mono source reused, or one mono source per vertex | 1: mono. 2: stereo. 3–9: 8-channel frame, two active channels per group | `vdat rota rotb twidth tstep dur plo phi`; `-p pass -s stop -a fatt -P fpresc -F fslope -S sslope` | `vdat`: initial `X Y Z` triples and event envelope time–value pairs. Block boundary ? |
| `crystal rotate` | 10 | As above | Separate stereo sound per vertex set | Same signature shown. `FOG` and `OUTCNT` described, their CLI placement ? | Same `vdat`; names and number of soundfiles ? |
| [`flutter flutter`](../briefs/spatial-usage-reference.md#flutter) | Single | One multichannel source | Input channel set. Header count to verify | `chanseq freq` **V** `depth` **V** `gain`; `-r` | `chanseq`: ordered list of channel sets, each a list of input channels. Set delimiters ? |
| [`fracture fracture`](../briefs/spatial-usage-reference.md#fracture) | 1 | One mono | `chns`, 2–16 | `etab chns strms pulse` **V** `edpth` **V** `stkint` **V**; `-h seed -m min -i max -r rrnd -p prnd -d disp -v lrnd -e ernd -s rnd -t trnd -y -l`; numeric options except seed described as **V**, flag spelling and `-z` ? | `etab`: one `TIME` then seven `etime lev` pairs per timepoint. Each envelope starts and ends at level 0 and reaches 1. |
| `fracture fracture` | 2 | One mono | `chns`, 2–16, multiples of four. Stereo dispersal image inside the frame | Same positional values plus `cntre frnt` **V** `depth rolloff`. Retains common options through `-t trnd` and `-y`; adds `-a atten -z zpoint -c contract -l lopnt -f fmix -j ffrq -k up -w dn`; `gain`, `-z`, empty bracket and flag spellings ? | Same `etab`; among added mode 2 position and image controls, only `frnt` is described as variable |
| [`frame shift`](../briefs/spatial-usage-reference.md#frame-shift) | 1 | One multichannel | Input frame | `snake rotation` **V**; `-s smear` | `snake`: positional `0` for standard rotation, or `time chan1 … chanN`, first time 0 and then increasing |
| `frame shift` | 2 | One multichannel, even channel count | Input frame | `snake rotation1` **V** `rotation2` **V**; `-s smear` | Same timepoint form as 1. Odd and even **positions in the list** define independent routes. |
| `frame shift` | 3 | One multichannel | Input frame | `reorient` | All destinations in input-channel order, e.g. `4 1 2 3`; how the list occupies the CLI slot ? |
| `frame shift` | 4 | One multichannel | Input frame | `mirrorplane`, integer channel or halfway position, including `N.5` | — |
| `frame shift` | 5 | One multichannel | Input frame, bilateral by default, ring with `-b` | `-b` | — |
| `frame shift` | 6 | One multichannel | Input frame | `swapA swapB` | — |
| `frame shift` | 7 | One multichannel | Input frame | `chaninfo gain` **V** | `chaninfo`: one channel number or a file with a channel list |
| `frame shift` | 8 | One multichannel; 8-channel example | Input frame, BEAST bilateral by default, ring with `-b` | `-b` | — |
| [`mchanpan mchanpan`](../briefs/spatial-usage-reference.md#mchanpan) | 1 | One mono | `outchans`; PANFILE description calls for at least 3 | `panfile outchans`; `-f focus` | `panfile`: `time pan-position pantype`, types 0 direct, 1 clockwise, −1 anticlockwise |
| `mchanpan mchanpan` | 2 | One mono with silence-separated events | `outchans` | `switchdata outchans`; `-f focus -m minsil` | `switchdata`: cyclic list of output channels |
| `mchanpan mchanpan` | 3 | One mono with silence-separated events | `outchans` | `outchans centre` **V** `spread` **V** `depth rolloff minsil`; `-s` widens stepwise and requires integer spread and depth | Variable-value grammar ?. Minimum spread 1. |
| `mchanpan mchanpan` | 4 | One source, channel count ? | `outchans` | `outchans centre` **V** `spread` **V** `depth rolloff` | Variable-value grammar ?. Minimum spread 0. |
| `mchanpan mchanpan` | 5 | One event-bearing source, channel count ? | `outchans` | `antiphon outchans minsil` | Inline `antiphon` token: two letter strings separated by hyphen, e.g. `abcd-efgh` |
| `mchanpan mchanpan` | 6 | One or more sources, channel counts ? | `outchans` | `antiphon outchans eventdur` **V** `gap` **V** `splice` | Same antiphon token as 5. Variable-value grammar ? |
| `mchanpan mchanpan` | 7 | One N-channel source | N mapped positions, all input channels represented | `pandata rolloff` | `pandata`: `time out1 … outN`, a permutation or N zeros for full spread |
| `mchanpan mchanpan` | 9 in usage, 8 in some descriptions | One mono | `outchans` | `outchans startchan speed` **V** `focus`; `-a` reverses rotation according to the descriptive text | Rotation breakpoint syntax and 8/9 discrepancy ? |
| `mchanpan mchanpan` | 10 | One mono with silence-separated events | `outchans` | `outchans`; `-f focus -m minsil -g grouping -a -r` | — |
| [`mchanrev mchanrev`](../briefs/spatial-usage-reference.md#mchanrev) | Single | One source, channel count ? | `outchans` | `gain roll_off size count outchans centre spread` | — |
| [`mchiter iter`](../briefs/spatial-usage-reference.md#mchiter) | 1 / 2 | One source, channel count ? | `outchans` | `outchans outduration` (1) or `outchans repetitions` (2); `-d delay -r rand -p pshift -a ampcut -f fade -g gain -s seed` | — |
| [`mchshred shred`](../briefs/spatial-usage-reference.md#mchshred) | 1 / 2 | 1: one mono. 2: one multichannel | 1: `outchans`. 2: existing frame, verify header | `repeats chunklen scatter`, plus `outchans` in 1 | — |
| [`mchstereo mchstereo`](../briefs/spatial-usage-reference.md#mchstereo) | Single | One or more stereo sources | `ochans`, 2–16 | `ochandata ochans pregain`; `-s` shifts each centre half a channel to the right | `ochandata`: one output channel number per input, e.g. `1 3 6`. Literal or file slot ? |
| [`mchzig zag`](../briefs/spatial-usage-reference.md#mchzig) | 1 | One source, channel count ? | `outchans` | `start end dur minzig outchans`; `-s splicelen -m maxzig -r seed -a` | — |
| `mchzig zag` | 2 | One source, channel count ? | `outchans` | `timefile outchans`; `-s splicelen -a` | `timefile`: ordered source times. Successive steps larger than three splice lengths. Time-file units and separators to confirm. |
| [`mton mton`](../briefs/spatial-usage-reference.md#mton) | Single | One mono | `outchans`, identical signal on each | `outchans`. utility: standard page, no spatial editor | — |
| [`multimix create`](../briefs/spatial-usage-reference.md#multimix-create) | 1 / 2 / 3 | Two or more, any soundfiles | Mixfile. Output count rule ? | 1: all start at 0. 2: successive ends. 3: `timestep` in seconds between entries. | Writes `mixfile`; complete generated grammar ? |
| `multimix create` | 4 / 5 | Two or more mono or stereo, mono treated as dual mono | Mixfile. 4: narrow and wide stereo pairs. 5: 8, front pair layout. | 4: `balance`. 5: `stage wide rearwide rear`. | Writes `mixfile` |
| `multimix create` | 6 | Two or more mono | Mixfile, one output channel per input | Input list order | Writes `mixfile` |
| `multimix create` | 7 | Two or more mono | Mixfile, `ochans` | `ochans startch`; `-s skip -t timestep` | Writes `mixfile` |
| `multimix create` | 8 | Two or more, any soundfiles | Mixfile, `ochans` | `ochans`; entries start at zero, leftmost channel to output 1 | Writes `mixfile` |
| [`newmix multichan`](../briefs/spatial-usage-reference.md#newmix-multichan) | Single | WAV assets referenced by `mixfile`; counts per entry | Count from first mixfile record | `mixfile`; `-s START -e END -g ATTENUATION` | Output count then standard CDP mix records with `inchan:outchan level` pairs, level −1 to 1. Full record prefix ? |
| [`panorama panorama`](../briefs/spatial-usage-reference.md#panorama) | 1 | Two or more mono | Mixfile targeting `lspk_cnt` | `lspk_cnt lspk_aw sounds_aw sounds_ao config`; `-r rand -p -q` | Writes `outmixfile`, grammar ? |
| `panorama panorama` | 2 | Two or more mono | Mixfile targeting 3–16 speaker positions | `lspk_positions sounds_aw sounds_ao config`; `-r rand -p -q` | `lspk_positions`: text list of clockwise angles, 0 at front centre. Writes `outmixfile`. |
| [`spin quad`](../briefs/spatial-usage-reference.md#spin-quad-spin-stereo) | 1 / 2 | Two stereo images from two inputs | `ochns`, image five channels wide | `rate` **V** `ochns cntr dopl xbuf`; `-b boost -a att -k cmn`; signature adds `-c cmx` in 1, prose says 2 | Rate file grammar and `cmx` discrepancy ? |
| [`spin stereo`](../briefs/spatial-usage-reference.md#spin-quad-spin-stereo) | 1 | One stereo image from one input | Stereo | `rate` **V** `dopl xbuf`; `-b boost -a atten -e expbuf` | Rate file grammar ? |
| `spin stereo` | 2 / 3 | One stereo image from one input | `chns`, image three channels wide | `rate` **V** `chns cntr dopl xbuf`; `-b boost -a att -k cmn`; `-c cmx` in 2 | Rate file grammar ? |
| [`strans multi`](../briefs/spatial-usage-reference.md#strans-multi) | 1 / 2 | One multichannel | Same frame expected, usage has no output count argument | 1: `speed` **V**. 2: `semitone-transpos` **V**. `-o` changes the breakpoint clock from input to output. utility: standard page, no spatial editor | Breakpoints documented, representation details ? |
| `strans multi` | 3 / 4 | One multichannel | As above | 3: `accel goaltime`; `-s starttime`. 4: `vibfrq` **V** `vibdepth` **V**. utility: standard page, no spatial editor | Mode 4 variable values, clock and file details ? |
| [`tangent list`](../briefs/spatial-usage-reference.md#tangent-list-onefile-sequence-twofiles) | 1 / 2 | Mono sources listed in `textfile`, minimum count ? | Fixed 8-channel ring, output kind ? | `dur maxangle dec` (1) or `dur skew dec` (2); `-f foc -j jitter` **V**, `-s slow` (1), `-r -l` | `textfile`: ordered mono filenames. File syntax and jitter grammar ? |
| `tangent onefile` | 1 / 2 | One mono, repeated | Fixed 8-channel ring, output kind ? | `dur steps maxangle dec` (1) or `dur steps skew dec` (2); same flags as LIST | Jitter grammar ? |
| `tangent sequence` | 1 / 2 | Two or more mono in argument order | Fixed 8-channel ring, output kind ? | `dur maxangle dec` (1) or `dur skew dec` (2); same flags as LIST | Jitter grammar ? |
| `tangent twofiles` | 1 / 2 | Two synchronised mono | Fixed 8-channel ring, output kind ? | `dur steps maxangle dec bal` (1) or `dur steps skew dec bal` (2); same flags as LIST | Jitter grammar ? |
| [`texmchan texmchan`](../briefs/spatial-usage-reference.md#texmchan) | 1, given harmonic field | One or more sources, channel counts ? | `outchans` | `notedata outdur packing scatter tgrid sndfirst sndlast mingain maxgain mindur maxdur minpich maxpich outchans`; `-a atten -p position -s spread -r seed -w -c -p -f` | `notedata`: input pitches and harmonic field data. Grammar and shared `-p` spelling ? |
| `texmchan texmchan` | 2, changing fields | As mode 1 | `outchans` | Same positional values and flags shown | `notedata`: exact field-change records ? |
| `texmchan texmchan` | 3, given harmonic set | As mode 1 | `outchans` | Same positional values and flags shown | `notedata`: exact set records ? |
| `texmchan texmchan` | 4, changing sets | As mode 1 | `outchans` | Same positional values and flags shown | `notedata`: exact set-change records ? |
| `texmchan texmchan` | 5, no harmonic restriction | As mode 1 | `outchans` | Same positional values and flags shown | Usage retains `notedata`; minimum contents ? |
| [`transit doplfilt`](../briefs/spatial-usage-reference.md#transit-doplfilt-doppler-filtered-list-sequence-simple) | 1–5 | Four or more mono: approach, approach filtered, departure, departure filtered, then optional intermediates | 8-channel mixfile | `focus dur steps max dec fdec`; `-t thres -d lim -e tlim -m maxdur -l`. `max` means angle in 1–4, distance in 5. | Writes mixfile. `fdec` is on the command but omitted in this description. |
| `transit doppler` | 1–5 | Two or more mono: approach, departure, optional intermediates after them | 8-channel mixfile | `focus dur steps max dec`; `-t thres -d lim -e tlim -m maxdur -l` | Writes mixfile |
| `transit filtered` | 1–5 | Two mono: original, filtered | 8-channel mixfile | `focus dur steps max dec fdec`; `-t thres -d lim -e tlim -m maxdur -l` | Writes mixfile |
| `transit list` | 1–5 | Odd number of mono sources, at least three, via `intextfile` | 8-channel mixfile | `focus dur max dec`; `-l` | `intextfile`: ordered mono filenames, grammar ?. Writes mixfile. |
| `transit sequence` | 1–5 | Odd number of mono sources, at least three, directly | 8-channel mixfile | `focus dur max dec`; `-l` | Writes mixfile |
| `transit simple` | 1–5 | One mono, repeated | 8-channel mixfile | `focus dur steps max dec`; `-t thres -d lim -e tlim -m maxdur -l` | Writes mixfile |

### M-C TOOLKIT

| Command and usage | Modes or forms | Inputs | Output channels or result | Parameters and options | Data files and format |
|---|---|---|---|---|---|
| [`abfpan`](../briefs/spatial-usage-reference.md#abfpan) | Fixed or orbiting, by values | One mono | Decoded multichannel by default, 4-channel file default. `-b`: horizontal B-format, `-oN` selects 3 or 4 B-format channels. Decoded relationship to `-oN` ? | `[-b] [-x] [-oN] infile outfile startpos endpos`; `startpos` 0–1, `endpos` signed revolutions and final fraction. | — |
| [`abfpan2`](../briefs/spatial-usage-reference.md#abfpan2) | Horizontal / full periphonic | One mono | 5-channel horizontal B-format by default. `-p[DEG]`: 9-channel periphonic. | `[-gGAIN] [-w] [-p[DEG]] infile outfile startpos endpos`; height is fixed, −180° to +180° when specified. | — |
| [`channelx`](../briefs/spatial-usage-reference.md#channelx) | Explicit channels / all channels implied by alternate usage | One multichannel | Mono output per extracted channel, filenames suffixed `_cN` | `-oBASENAME`, `chan_no` list. utility: standard page, no spatial editor | Writes soundfile set |
| [`chorder`](../briefs/spatial-usage-reference.md#chorder) | Single | One soundfile, at most 26 channels | Order-string length, at most 26 | `orderstring`: lower-case channel letters `a`–`z`, duplicates and `0` for silence. Discards input WAVEX speaker positions. | Inline order string, no auxiliary file |
| [`chxformat`](../briefs/spatial-usage-reference.md#chxformat) | Report / mask list / test / write header | One WAVEX header for file forms; mask list syntax ? | Printed report or same channel data with changed header | `-m` alone for mask list, `-t` test, `-gGUID` 1 PCM or 2 AMB, `-sMASK` decimal or `0x` hex. utility: standard page, no spatial editor | Header operation, native input is modified in write form |
| [`fmdcode`](../briefs/spatial-usage-reference.md#fmdcode) | 12 layout choices | One B-format input, exact accepted orders and containers ? | `layout` 1–12 counts respectively 1, 2, 4, 4, 5, 5, 6, 6, 8, 8, 8, 8, derived from names | `[-x] [-w] infile outfile layout`; `-x` writes compatible WAVEX positions, `-w` plain WAVE | — |
| [`interlx`](../briefs/spatial-usage-reference.md#interlx) | `-tN` format choices 0–9 | Two or more slots. First is mono or stereo, matching subsequent files in rate and channels. Later slots may be literal `0`. | Channels assembled from slots. Header types 2–4 and 6–9 require layout-specific counts. | `[-tN] outfile infile1 infile2 [infile3…]`; repeated file references allowed. | Inline ordered source arguments |
| [`njoin`](../briefs/spatial-usage-reference.md#njoin) | Join / scan | List of files matching sample rate and channel count, compatible channel specs | Shared channel count when joined, printed report when output omitted | `-sSECS` or `-SSECS`, `-cCUEFILE` when writing an output, `-x` strict. utility: standard page, no spatial editor | `filelist.txt`: one ordered filename per record. Optional written cue text, structure ?. |
| [`nmix`](../briefs/spatial-usage-reference.md#nmix) | Single | Two matching multichannel files. WAVEX speaker layouts must match. | Same channel count | `-d` TPDF for 16-bit output, `-f` float output, `-oOFFSET` second entry in seconds. utility: standard page, no spatial editor | — |
| [`rmsinfo`](../briefs/spatial-usage-reference.md#rmsinfo) | Whole file / time interval | One soundfile | Printed RMS, average and DC levels | `-n` includes normalized RMS and average, optional `startpos [endpos]` in seconds. utility: standard page, no spatial editor | — |
| [`sfprops`](../briefs/spatial-usage-reference.md#sfprops) | Full report / one field | One soundfile | Printed properties, including WAVEX speaker positions when present | `-c` channels, `-d` seconds, or `-r` sample rate. utility: standard page, no spatial editor | — |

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

## B. Two interface approaches

Both approaches edit the same process-specific values and share the same selection. Each page chooses a default view and shows only the controls its native mode can use. The proposal does not add a page to either family index for the views themselves.

### Approach A · Speaker view first

Use this when the first compositional decision is where the sound starts, which speakers it crosses, or where a generated path passes relative to the listener.

#### View sketch

| Panel, top to bottom | On screen |
|---|---|
| Header and source | Executable, process, mode, manual and presets. Labelled source slots with individual audition. |
| Layout and path | Numbered output positions around a listener marker. The selected path segment or geometric control is highlighted. |
| Selection | Exact native position, time and direction, or the scalar parameters that generate the visible path. |
| Motion | Timeline cursor aligned with authored timepoints and variable parameters. |
| Data and render | Native file text, then unmodified Render record and Result player. |

#### Speaker layout

- Place the front marker at the top. In CDP ring views, label clockwise channels starting at 1. When there is no verified angle for an output slot, show its index without a geometric placement.
- A native count field sets the number of visible nodes. Fixed counts are shown beside the process or mode. An array choice appears only when there is a corresponding control, such as BROWNIAN's `-l`.
- On FRAME SHIFT 5 and 8, label each position with its source and destination numbers. Use the documented numbering examples, and verify other applicable channel counts separately.
- On PANORAMA 2, the speaker view edits the angles in `lspk_positions`. Keep typed angles visible beside the markers. In mode 1, the ring sector is driven by `lspk_cnt lspk_aw`.
- On FMDCODE, render the map named by `layout`. Fixed layouts are selectable as complete layouts. Show height levels for the cube and a strip for channels without a spatial position, such as a silent LFE where specified.
- On ABFPAN and ABFPAN2, distinguish front-centre orientation in the position editor from speaker indices in the result. A B-format view labels components by the verified format, with a hemispheric view only for the ABFPAN2 height control.

#### Path drawing

- On MCHANPAN 1, place a point on the circumference at the current output cursor. For Direct, choose a speaker and show a straight connection between speaker markers. For Clockwise or Anticlockwise, allow fractional positions and draw the selected arc through the intervening speakers.
- Clicking a point selects its exact numeric values. A drag edits the native speaker position. Time remains fixed during a ring drag, and time is edited in the timeline or selection fields.
- Draw the wrap segment between N and 1. For a fractional position on that segment, keep its documented native coordinate between 0 and 1 visible.
- On FRAME SHIFT 1–2, the ring shows an ordered route with numbered visits. In mode 2, mark the two sequences according to alternating list positions. Moving a marker selects a numbered route entry, and the explicit list editor changes order.
- On TANGENT and TRANSIT, constrain the handles to the native controls. A focus handle selects a speaker for a documented integer focus, or a gap for TRANSIT's even modes. The side control changes `-l`. TANGENT's approach/recede control changes `-r`.
- Draw the TANGENT mode 1 limit angle, mode 2 skew, and TRANSIT mode 5 distance with different labels and scales. A diagram of the documented geometry remains static until the native trajectory has been verified.
- On SPIN, show the centre channel and the extent of the three- or five-channel image in the relevant modes. A direction readout follows the sign of `rate`. Position during the render comes from measured output or a verified model.
- On ABFPAN and ABFPAN2, drag start and end handles to adjust fractional position. Use a numeric end field to preserve the signed revolution count, including when a handle crosses front centre. Display fixed height as a separate ABFPAN2 control.

#### Motion and editing

1. Select the output clock or the process's verified lookup clock and show it in the lane header. Only CRUMBLE expressly identifies its marked parameters as using output time. Identify source clocks and pending clock verification per process.
2. Scrub the cursor to inspect the selected position with any other active curves. For native rate parameters such as SPIN's `rate`, show cycles per second at the cursor. Show a moving image only where the data or a verified engine model determines it.
3. For several variable controls offer full overlay, individual stacked lanes and musically grouped overlays. The editable lane has a clear label and emphasis. Each trace retains its own scale and the preset recalls the arrangement.
4. Choose groups based on the process. BROWNIAN can group pitch bounds and maximum pitch step, and group spatial step with event timing. CRUMBLE can group temporal scatter and stretch, with pitch variation and tail in their own lanes.
5. Insert at the cursor or type a timepoint. Delete the selected timepoint using Delete or a button. An exact native field remains available beside each gesture.
6. Make speaker snapping and time snapping optional and independent. For Direct in MCHANPAN 1, the integer constraint applies with either snap setting. For a rotation, the user can retain a fractional position.
7. Make one drag one undo action from press to release. Store an import or a multi-point change as one action. If a necessary channel is removed by a count edit, leave the timepoint visible and mark its invalid reference.
8. Import a documented native file into the same state as the graph and numeric fields. Export a file from that state. Files with an unresolved grammar stay visible as native text for inspection until the parser can be specified.
9. Before finalizing a render, show authored positions and direction. An optional Audition draft button runs the active native command and puts its result in a temporary monitor slot. The draft uses the current input and data without truncating them. A view of current edits stays distinct from a previous render.

#### Where this approach fits

| Fit | Processes | Reason |
|---|---|---|
| Strong | MCHANPAN 1, TANGENT, TRANSIT, ABFPAN, ABFPAN2 | The principal control is a place, an arc, an orientation, or a relation to a focus. |
| Strong with fewer controls in the plot | MCHANPAN 9, SPIN, PANORAMA 2, MCHSTEREO | The view shows an origin, centre, extent or static placement. Rate or source assignment remains a separate control. |
| Mostly a readout | CASCADE, CRUMBLE, BROWNIAN, MCHITER, MCHSHRED, TEXMCHAN | The engine generates events and their locations. A readout can show documented bounds or rendered activity while parameters remain the means of authoring. |
| Weak as the main editor | FLUTTER, FRAME SHIFT lists, MCHANPAN 2/5/6/7/10, NEWMIX MULTICHAN, CHORDER, INTERLX | Multiple sources, permutations, and event conditions need visible order and exact values. A path-only view would hide essential data. |
| Layout inspection | FMDCODE | Select one layout in a native list and inspect it spatially. Suitable for this view without path editing. |

#### Native mapping

Examples are native textual forms from the linked usage entries. Example values are proposed working values where the usage provides a bound or example.

| UI element | CDP argument or data file | Exact output example | Usage |
|---|---|---|---|
| MCHANPAN 1 direct speaker selection at a timepoint | `panfile` | `1 4 0` for one timepoint, with integer position 4 | [MCHANPAN](../briefs/spatial-usage-reference.md#mchanpan) |
| MCHANPAN 1 position between speakers on clockwise arc | `panfile` | `1 2.5 1` | [MCHANPAN](../briefs/spatial-usage-reference.md#mchanpan) |
| MCHANPAN 1 position on the wrap side with anticlockwise motion | `panfile` | `1 0.5 -1` | [MCHANPAN](../briefs/spatial-usage-reference.md#mchanpan) |
| Channel count and focus example in MCHANPAN 1 | `outchans`, `-ffocus` | `8 -f0.9` after the `panfile` path | [MCHANPAN](../briefs/spatial-usage-reference.md#mchanpan) |
| Use a straight array in BROWNIAN | `-l` | `-l` with the switch on. Flag omitted for the circle. | [BROWNIAN](../briefs/spatial-usage-reference.md#brownian) |
| TANGENT 1 maximum-angle handle | Positional `maxangle` | `110` in the `maxangle` slot | [TANGENT](../briefs/spatial-usage-reference.md#tangent-list-onefile-sequence-twofiles) |
| TANGENT goes away on the left side | `-r` and `-l` | `-r -l` after the numeric options | [TANGENT](../briefs/spatial-usage-reference.md#tangent-list-onefile-sequence-twofiles) |
| TRANSIT even-mode gap between speakers 1 and 2, direction left | Positional `focus`, `-l` | `1.5` in the `focus` slot, `-l` after parameters | [TRANSIT](../briefs/spatial-usage-reference.md#transit-doplfilt-doppler-filtered-list-sequence-simple) |
| SPIN turns anticlockwise | Positional `rate` | `-0.5` at the `rate` slot, cycles/s | [SPIN](../briefs/spatial-usage-reference.md#spin-quad-spin-stereo) |
| ABFPAN front-centre start and one clockwise revolution | `startpos endpos` | `0 1` after soundfile names | [ABFPAN](../briefs/spatial-usage-reference.md#abfpan) |
| ABFPAN fixed front and horizontal B-format | `-b -oN`, `startpos endpos` | `-b -o3` before file names and `0 0` after them | [ABFPAN](../briefs/spatial-usage-reference.md#abfpan) |
| ABFPAN2 horizontal orbit at specified fixed zenith | `-p[DEG]`, `startpos endpos` | `-p90` before file names, `0 -1` after them for one anticlockwise revolution | [ABFPAN2](../briefs/spatial-usage-reference.md#abfpan2) |
| FMDCODE front-centre octagon | `layout` | `10` after the output file | [FMDCODE](../briefs/spatial-usage-reference.md#fmdcode) |
| PANORAMA mode 1 equally spaced layout covering 270° | `lspk_cnt lspk_aw` | `8 270` after the output mixfile and before the sound angles | [PANORAMA](../briefs/spatial-usage-reference.md#panorama) |

### Approach B · Timeline and routing table first

Use this where the work is temporal, the order of channel or source lists is critical, or the output is a routing document. The layout reflects the selection in the table or timeline and gives context for numeric edits.

#### View sketch

| Panel, top to bottom | On screen |
|---|---|
| Header, sources and output target | Native mode, source slots in command order, and expected channel count or document kind. |
| Time and data | Full-width timeline with a cursor and lanes. Exact timepoints or ordered routes appear beside or beneath it. |
| Channel map and selection | Compact ring, array, or decoder layout with a highlighted map at the cursor. |
| Data files | Native input files and generated text, with import, export, and readout. |
| Render and result | Actual channel levels, file set, text result, or printed report according to the process. |

#### Layout and route editing

- Use two labels when order matters. In FRAME SHIFT, show which source channel maps to which output position. In CHORDER, each output slot instead names the input letter it selects. For a static permutation with four channels, `4 1 2 3` and `bcda` describe the same placement under their respective conventions.
- Present layouts using native choices. FRAME SHIFT 5 shows ring and bilateral before/after cards, mode 8 shows ring and BEAST. FMDCODE has a decoder list and a read-only layout miniature. Changing the monitor arrangement is a separate action.
- In FRAME SHIFT 1–2, give each timepoint a route list of length N, and label the odd/even positions in mode 2. Provide an explicit Standard rotation choice that emits `0`.
- In MCHANPAN mode 7, show a matrix at the selected timepoint. A permutation maps each input to one output. A separate Full spread state writes N zeros. Place explanatory text about the native passage through full spread between successive mappings.
- In MCHANPAN 2, list switches in cyclic order with a current entry highlight. In modes 5 and 6, put the two sets side by side and show their inline token. Distinguish the event-triggered mode from the time-based `eventdur gap` mode.
- In FLUTTER, display ordered groups instead of a time field per group. `freq` provides the cycle rate. The table retains authorship order while `-r` is active, and the render identifies the result as randomized.
- In NEWMIX MULTICHAN, show the output count from the text and a routing matrix for known references. Keep unknown mixfile syntax and unsupported writes behind an explicit open question. The native file can be supplied as an asset with staged input files.
- In MCHSTEREO, each source slot owns its centre. Dragging a slot moves its centre with it. An Ordered list is adequate once the representation of `ochandata` in the native command is settled.
- In INTERLX, provide sound slots and silent slots from the second slot onward. Repeating a file references the same asset in multiple slots. The type choice is a header format and a channel-count condition.
- In PANORAMA, retain the input ordering shown by the usage. Display mode 2 angle positions as an ordered list and highlight the matching speaker when a value is selected. Preserve the file order and leave any engine sorting rule pending verification.

#### Motion and editing

| Task | Interaction |
|---|---|
| Insert | Add a timepoint at the cursor or type an exact time. For a multi-field timepoint, add it with every required column filled or ask for those values before export. |
| Move | Drag in time with optional time snapping. Drag only the active lane vertically, preserving other fields at its timepoint. In integer channel lists, use Move earlier/later or an explicit numeric change. |
| Delete | Show the affected timepoint or list entry before deletion. Preserve native requirements such as FRAME SHIFT's time-zero entry. |
| Inspect | Pin the current selection on the channel map, numeric inspector and native-file preview. In a multiple-lane view keep the other traces visible and each Y scale independent. |
| Enter precisely | Show units, ranges, and discrete states beside every field. Gap, angle, signed revolution, rate, channel number, gain and normalized position remain separate units. |
| Snap | Optional speaker snapping for fractional positions classed as spatial by the process. No snapping of coordinates that are angles, rates or gains unless their own control provides it. |
| Undo and redo | One action per drag, import, route reorder or complete row edit. A rejected paste leaves the previous state available and reports the timepoint and field. |
| Curve shape | Use Step / Linear / Curved for supported curve editing. Offer a shape that can be represented and verified in the native parser, including its endpoint and lookup behavior. Present MCHANPAN direct and rotation as distinct native path types. |
| Import and export | Paste or load the native file, inspect the decoded values and command, and save the exact staged file. Retain the native distinctions among inline arguments, ordered timepoints and returned mixfiles. |
| Before final render | Scrub native values, inspect the current route or set, and audition the result of a deliberate native draft run when available. State when event order or position is engine-generated or randomized. |
| After render | Inspect the actual channel levels with the recorded layout. Compare against the authored geometry on the same axis only when the correspondence is verified. |

#### Where this approach fits

| Fit | Processes | Reason |
|---|---|---|
| Strong | FRAME SHIFT, FLUTTER, MCHANPAN 2/5/6/7/10, CHORDER, INTERLX | Lists, assignments, permutations and switches are central to editing. |
| Strong for preparation and inspection | MULTIMIX CREATE, PANORAMA, NEWMIX MULTICHAN, TRANSIT | Sources and generated routing can be read in order. Mixfile authoring depends on resolving the complete grammar. |
| Strong for complex motion controls | CRUMBLE, FRACTURE, BROWNIAN, SPIN, MCHANPAN 3/4/9 | Several parameter values often need simultaneous inspection, with separate physical units and scales. |
| Suitable for structured data | CRYSTAL, MCHZIG 2, CASCADE 6–10, TEXMCHAN | A vertex table, source-time visits, boundaries or a text asset can be inspected with the appropriate existing modules. |
| Weak as the main editor | MCHANPAN 1, ABFPAN, ABFPAN2, TANGENT | Tables make values precise, but an arc, radial wrap or relation to a focus takes longer to read without a prominent speaker or orbit view. |
| Utility pages | NJOIN, NMIX, RMSINFO, SFPROPS, CHANNELX, CHXFORMAT, MTON, STRANS MULTI | Reuse the standard page and dedicated inputs or reports. Where audio is returned, the Result player can share monitoring. |

#### Native mapping

| UI element | CDP argument or data file | Exact output example | Usage |
|---|---|---|---|
| Standard FRAME SHIFT route | `snake` argument | `0` before the rate argument | [FRAME SHIFT](../briefs/spatial-usage-reference.md#frame-shift) |
| Eight-entry FRAME SHIFT route at zero | `snake` data file | `0.0 8 6 5 2 7 3 4 1` | [FRAME SHIFT](../briefs/spatial-usage-reference.md#frame-shift) |
| Mirror at the halfway position between channels 2 and 3 | `mirrorplane` | `2.5` in mode 4 | [FRAME SHIFT](../briefs/spatial-usage-reference.md#frame-shift) |
| Reverse bilateral or BEAST conversion | `-b` in FRAME SHIFT 5 or 8 | `-b` after the output name | [FRAME SHIFT](../briefs/spatial-usage-reference.md#frame-shift) |
| One target channel gain in FRAME SHIFT 7 | `chaninfo` scalar | `3` before the `gain` slot | [FRAME SHIFT](../briefs/spatial-usage-reference.md#frame-shift) |
| Four-channel mapping at a timepoint | MCHANPAN 7 `pandata` | `1 4 1 2 3` | [MCHANPAN](../briefs/spatial-usage-reference.md#mchanpan) |
| Full spread at the selected MCHANPAN 7 timepoint | `pandata` | `2 0 0 0 0` with a four-channel source | [MCHANPAN](../briefs/spatial-usage-reference.md#mchanpan) |
| Two antiphonal groups across eight channels | MCHANPAN 5/6 `antiphon` | Single token `abcd-efgh` | [MCHANPAN](../briefs/spatial-usage-reference.md#mchanpan) |
| First newmix record | `mixfile` output channel count | `8` as the first record | [NEWMIX MULTICHAN](../briefs/spatial-usage-reference.md#newmix-multichan) |
| Two routes in a newmix entry | `mixfile` route fields | `1:1 1.0 2:4 .5` following the record prefix, which requires confirmation | [NEWMIX MULTICHAN](../briefs/spatial-usage-reference.md#newmix-multichan) |
| MULTIMIX CREATE 7 reverse order with spaced entries | `-sskip -ttimestep` | `-s-1 -t0.5` after `ochans startch` | [MULTIMIX CREATE](../briefs/spatial-usage-reference.md#multimix-create) |
| FRACTURE envelope at outer time zero | `etab` | `0 0 0 0.15 0.3 0.3 0.7 0.5 1 0.7 0.7 0.85 0.3 1 0` | [FRACTURE](../briefs/spatial-usage-reference.md#fracture) |
| Four output slots with a duplicate and silence | CHORDER `orderstring` | `ca0a` with a four-channel input | [CHORDER](../briefs/spatial-usage-reference.md#chorder) |
| Silent second slot, generic WAVEX for mono inputs | INTERLX `-tN`, input arguments | `-t1 out.wav in1.wav 0 in3.wav` after the executable | [INTERLX](../briefs/spatial-usage-reference.md#interlx) |
| Quad layout with WAVEX positions | FMDCODE `-x`, positional `layout` | `-x in.amb out.wav 4` after the executable | [FMDCODE](../briefs/spatial-usage-reference.md#fmdcode) |

### Layout reference for both approaches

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
| Ordered list | Extend with an opt-in fixed-length indexed permutation and stable channel references | FRAME SHIFT snake and reorient, MCHANPAN 7, CHORDER output slots. A schema chooses whether repeats, zero, free length and gaps are legal. The existing list form keeps its behavior. |
| Labelled sources and Ordered source bank | Reuse as-is for direct audio roles. Extend source-slot variants only for native literal silent slots | Use Labelled sources in TANGENT TWOFILES, TRANSIT variants and SPIN QUAD. INTERLX needs literal `0` after slot 1 and repeat references to one source. Preserve actual slot order in the command. |
| Named file list | Extend with explicit staged filenames plus relinking of native filename references | NJOIN and TRANSIT/TANGENT LIST and NEWMIX MULTICHAN. Relative references are tied to the selected asset. The native source list grammar remains process-specific. |
| File or auxiliary table and Data files panel | Reuse as-is | Show data exact to the staged command, with pasted file previews, import and download. Attach a structured editor only when a grammar is confirmed. |
| Speaker sets | Extend through a schema for fixed set count, output frame, overlap rules and output form | MCHANPAN's two letter groups and FLUTTER's ordered channel sets. Keep PULSER's fixed eight-channel convention and spacedata behavior unchanged. Never reuse its text grammar for a different native file. |
| Pan lane | Extend the presentation through a process-supplied position axis and optional path type | Share cursor, guides, selection and snapping behavior with spatial lanes. The existing stereo gain law and pan range remain in the stereo Pan lane. |
| Delay tap editor | Reuse its interaction model. Defer direct reuse until a matching native tap schema exists | MCHANREV exposes echo parameters, with no tap list in its usage. Use TAPDELAY's linked graph, details and exact file pattern as the model for native spatial timepoints. |
| Event prediction | Reuse for verified schedules | TRANSIT and mixfile-generating processes can show actual emitted events after the render. Before render, a predictive implementation needs a native comparison. For random outcomes use measured data or label the preview as schematic. |
| Result player, Output file list, Text result, Printed result, Result file set | Reuse as-is, with opt-in multichannel monitoring in Result player | Use actual channel count, native file set for CHANNELX and CRYSTAL 10, text outputs for mixfiles, and printed reports for RMSINFO, SFPROPS, CHXFORMAT and NJOIN scan. |
| Engine-fault layer | Reuse as-is | A confirmed fault gets an ID, reproducing inputs and a note in the relevant editor. Present native output and its limitations. |
| Derived readout | Reuse as-is | Output count, selected speaker or route position, active native file, fixed versus rotating orbit, and front/back or left/right orientation. |

### Two new shared interface modules

| Module | Contract | Initial users and later candidates |
|---|---|---|
| Speaker layout view | Shows native channel labels, routing and monitored levels against a definition-supplied geometry or an indexed strip. A definition describes which objects can be selected or dragged and binds those gestures to an existing native value. It neither owns a routing file nor decides how CDP distributes gains. | MCHANPAN 1 and FMDCODE initially. Then FRAME SHIFT, TANGENT, TRANSIT, SPIN, PANORAMA, ABFPAN/2 and other spatial output pages. |
| Spatial timepoint editor | Binds one timed native file to a numeric table and a timeline, and lets the speaker view select or edit the same timepoint. Each definition supplies the legal columns, clock, parser, serializer and ordering constraints. Import/export uses that native grammar, with undo covering the gesture or paste as a single action. | MCHANPAN 1 initially. Then MCHANPAN 7 and FRAME SHIFT 1–2. FRACTURE's time-indexed envelope sets are a candidate once the nested envelope editor and flag questions are resolved. |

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

| Approach | Faithful page | Separate RTX idea |
|---|---|---|
| A · Speaker view first | The ring and orbit views write documented native scalars, flags or timepoints. TANGENT and TRANSIT display their 8-channel paths and their existing controls. The view can audition a native render through monitoring. | Free 2-D motion with a panning law that can address positions CDP cannot represent, radial distance as musical automation, or a binaural interpretation of the native output. |
| B · Timeline and routing table first | Numeric edits, route reordering, native file import/export and graphical validation. A mode with one rate or a fixed permutation retains that command, even when multiple visual projections are available. | A general routing and motion editor with independent sources, arbitrary gain automation per output and editable trajectories outside native mixfile or breakpoint capabilities. It would have its own renderer and a separate RTX page. |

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
| After render | Rendered channel count, sample rate, per-channel levels, active layout, and warnings for a different result layout or a failed render | Selected speaker, channel pair, or listening-only stereo fold-down from the rendered result. |
| Mixfile result | Ordered events and native route values where parsed. Native text and referenced inputs remain visible. | A separately requested native mix render after source binding and format compatibility are verified. |
| Encoded B-format result | Component labels where the order is verified, and the native output container | Decode with a separately selected FMDCODE layout if supported, then monitor that decoded result. |

Keep a single output transport and playhead when switching monitoring modes. Show an Audition draft result by its own name with the command that produced it. A draft can take the same time as a final render, and a fresh random run can differ. When a user edits a native value after rendering, label the audio and meters as the previous result. Pressing Render replaces the result when CDP returns a new file.

### Listening on stereo hardware

| Result | Speaker meter view | Solo and pair listening | Fold-down target |
|---|---|---|---|
| 4 channels with a known layout | Four named layout positions. For FMDCODE layout 4, show FL, FR, RL and RR in native file order. | Select any individual channel for centred headphone audition. A selected pair can be sent independently to left and right. | Use the verified left/right positions. Show the coefficients separately from the CDP output. |
| 8 channels with a known ring or decoded layout | Eight numbered or named positions. Octagons with a front pair and a front-centre speaker have different thumbnails. A cube has two height layers. | Select any channel or two slots by file index. Keep the selected positions highlighted on the map. | Group by verified left/right side. If the front or rear channel lies on the centre axis, feed it to both sides under the documented monitor matrix. |
| 16 channels with a known ring | 16 numbered meter positions around the ring, or an indexed strip at narrow widths. | Same solo and pair behavior without requiring physical hardware for every slot. | Apply the same layout-based monitor rule with explicit gain normalization over the monitored contributors. |
| Unknown speaker order | Indexed meters and the result's channel count. | Solo and pair audition based on indices. | Make the user choose a monitor mapping or confirm a verified native layout before enabling a spatial fold-down. |
| Encoded components | Component or index meters, captioned B-format. | Optional diagnostic solo by component, visibly labelled. | Enable the decoded layout monitor after an explicit decode, with the transform and resulting layout named. |

### Monitor controls

1. **Mode.** Choose Solo, Pair, or Stereo fold-down. Show selected indices, left/right assignments, and whether the record is a native speaker file or encoded components.
2. **Solo.** One clicked speaker sends only its channel to the stereo monitor, centred. Shift-select a second slot or use the Pair controls to choose exact left and right indices.
3. **Meter position.** Place indicators on the verified layout or indexed strip. Meter each raw result channel before monitor gain. Peak values identify clipping in the result independently of a quieter stereo monitor.
4. **Fold-down.** Start with a conservative fixed monitor gain. For known speaker maps, propose an explicit matrix grouped by left and right, centred signals split between both, with a fixed scale based on the number and weight of the contributing channels. Keep a verified silent LFE out of the default monitor sum.
5. **Headroom.** Meter stereo after the matrix and monitor gain as well. Let the user lower monitor gain while preserving relative levels. Show any stereo overload separately from an overloaded native channel.
6. **Export.** Download the original native result with the original number of channels. Save monitor preferences with view state. The Render record has the actual CDP output name, with no monitor parameters in its arguments.
7. **Timing.** The stereo monitor should seek the same point in the native file when switching from an individual channel to a pair or the fold-down. Loading another result resets the selection if its channel count has changed.
8. **File validity.** When an output container cannot be read in the browser, show the file and the specific limitation. Keep file download available.

Solo, pair, the level meters and stereo fold-down are monitoring of a native result. Binaural spatialization, headphones rendering for export, and a replacement panning law are RTX ideas. A second native decode or mix render, when supported, is a separate CDP operation with its own recorded command.

## F. First prototypes

Build MCHANPAN mode 1 first to test the relationship between the ring, the timeline, and a real CDP position file. Build FMDCODE second to test the named output layout and multichannel monitor against decoded native output. Confirm both exact engines and their data/container support in the project runtime before committing to any build. They do not appear in the brief's preliminary list of missing engines, which is not an availability check.

The commands below are the proposed native invocations for the shown states. Example filenames identify staged assets. Starting values below are **editor defaults proposed here** except where the usage explicitly names a native default. Resolve questions about the native parser and accepted bounds before treating examples as verified.

### Prototype 1 · MCHANPAN mode 1

| Panel, top to bottom | Proposed contents | Module and initial state |
|---|---|---|
| Header | MCHANPAN, `mchanpan mchanpan`, MULTICHANNEL. Mode 1. Manual and preset controls. | Shared shell, Process paths, CDP help, Process preset. |
| Source | Load one mono file. Show source duration, waveform and audition control. | Source player. No source on initial opening. Use a mono fixture of at least 2 s for the proposed initial path. |
| Native parameters | Output channels (`outchans`, documented minimum 3 for this mode, maximum to verify). Focus (`-f focus`, range to verify, with documented values 0.9 and 1). | Integer in Common settings, initial example 8. Optional Fixed number for focus. Initial state uses CDP's default by omitting the flag. |
| Speaker layout | Numbered eight-channel ring with front marked at 1. Selected point, arrow and path type. | Speaker layout view. Speaker snap initially off. Direct always selects a whole nonzero speaker. |
| Motion and selection | Output cursor, position view and required native timepoint fields. Label position domain including wrap. Path type choices Direct (0), Clockwise (1), Anticlockwise (−1). | Spatial timepoint editor, Output timeline and a numeric selection. Start at time 0, speaker 1, with the clockwise example below loaded as the proposed template. |
| Data files | Preview staged `panfile.txt`, with import and export. Show selected timepoint in both views after import. | File or auxiliary table and Data files panel. Preserve native numeric values on round trip. |
| Result | Render record, native output, layout metres and Solo / Pair / Stereo fold-down. | Result player with multichannel monitor. The record names the exact pan file and audio output. |

**Initial clockwise example**

```text
0 1 1
1 2.5 1
2 5 1
```

With those points and the proposed eight-channel setting, the renderer uses the following invocation.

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

### Prototype 2 · FMDCODE

| Panel, top to bottom | Proposed contents | Module and initial state |
|---|---|---|
| Header | FMDCODE, `fmdcode`, M-C TOOLKIT. Manual and presets. | Shared shell. |
| Encoded input | Upload one B-format file. Show file name, reported format and channel count. | Source player or native audio asset input, depending on container support. No file on initial opening. |
| Native parameters | Decoder layout (`layout`, choices 1–12), Write WAVEX speaker positions (`-x`, compatible layouts only) and Plain WAVE (`-w`, on/off). | Choice initially 2, Stereo. Flags omitted for the initial generic output. Keep unsupported combinations pending verification. |
| Layout | Thumbnail and explicit channel order, including exceptional cases. | Speaker layout view, read-only geometry, with select-to-solo after render. Layout 2 shows the two stereo outputs. |
| Output | WAV name, decoded output count, and speaker-position marking state. | Shared output control. Proposed filename `out.wav`. |
| Render and listen | Native render and actual header inspection. For a known layout, enable Solo, Pair and stereo fold-down. | Result player and Render record. Monitor gain is independent of output. |

The prototype exercises three layout and format states.

| State | Exact invocation |
|---|---|
| Initial stereo, native generic output | `fmdcode in.amb out.wav 2` |
| Quad in FL, FR, RL, RR order with speaker positions requested | `fmdcode -x in.amb out.wav 4` |
| Front-pair octagon written as plain WAVE | `fmdcode -w in.amb out.wav 9` |

| Prototype verification | Evidence to collect |
|---|---|
| Accepted asset | Verify a first-order horizontal fixture and identify the formats and channel encodings the bundled engine reads. Keep asset validation limited to the verified forms. |
| Decoder choices | Check the stereo and quad channel counts and order with component-isolating inputs. Confirm the eight outputs of the two octagon layouts and their different orientations. |
| File flags | Compare the output headers for generic, plain WAVE and compatible WAVEX-position runs. Confirm the handling of combinations and unsupported layouts before exposing them as available. |
| Monitor behavior | Solo inputs to the monitor by decoded output index. Verify identical native WAV bytes when changing monitor gain or mode, and confirm the same playback cursor position after switching. |
| Higher counts | Include the two cube orderings and verify any position labels derived from them. Use a verified 16-channel ring result from an applicable MULTICHANNEL process to test the shared monitoring path separately. |

### Engine dependencies and order of work

1. Confirm availability of MCHANPAN and FMDCODE in the exact cdp-wasm target and how the project's workers stage the input formats. A dependency can block a prototype render without changing the native design.
2. Keep the six provisional engine questions from the brief open. MCHITER may be absent from cdp-wasm 0.7.0 even though the frontend has `library/cdp-lib/engines/mchiter.js`. MCHSTEREO, MCHZIG, MTON, TEXMCHAN and FRAME also need confirmation. Engine resolution is a separate task.
3. Build the first motion prototype against confirmed mode 1 data. Extend to the other MCHANPAN modes only after resolving their distinct grammars and native switches.
4. Use FMDCODE to verify monitor mapping independently of the position editor. The two prototypes should share the speaker view and monitor without sharing a native file schema.
5. The next group can be FRAME SHIFT 1–2 and 5/8 as the table-first exercise, followed by one 8-channel TANGENT or TRANSIT variant. Keep mixfile authoring dependent on an agreed grammar and stage format.

## G. Open questions

### Native MULTICHANNEL contracts

1. **MCHANPAN 1 time.** What are the unit, first-time and ordering rules for `panfile`? How does CDP handle duplicates, out-of-span times, and the interval before the first or after the last point?
2. **MCHANPAN 1 segment.** Does `pantype` govern the outgoing or incoming segment? Which fractional and zero positions can border a change between Direct and rotation, including the wrap at N/1?
3. **MCHANPAN 1 bounds.** What are the complete output-channel and focus ranges, including the focus default? At fractional positions, what distribution does focus apply across the neighbouring outputs?
4. **MCHANPAN rotation mode.** The usage lists mode 9, while the labels for `startchan speed -a` refer to mode 8. Which modes and flags are accepted by the selected engine?
5. **MCHANPAN lists.** What are the list delimiters and repeat rules for `switchdata` and `pandata`? Must nonzero `pandata` entries be unique? What forms and input channel counts do modes 4–6 accept, and what are the allowed letters and overlap rules for `antiphon`?
6. **MCHANPAN variable controls.** Which breakpoint formats and clocks apply to `centre spread eventdur gap speed`? Is `depth` variable in any mode, and what are the actual values accepted for `grouping`?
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
19. **TANGENT.** What artifact type does each command write? What are the exact bounds for `foc steps dec bal slow` and the filename and jitter file grammars? Which event locations can the engine expose or verify?
20. **TRANSIT.** Confirm end-to-end span and step counts from the documented edge-to-centre values, the allowable focus cut at N/1, the bounds of mode 5 distance, and whether DOPLFILT uses the same `fdec` range as FILTERED. Settle `thres` versus THRESH naming and the LIST grammar.
21. **TEXMCHAN.** Resolve the shared `-p` spelling, the full `notedata` grammar for each mode, channel constraints and deferred scatter and pitch limits. Confirm which parameters are eligible for native variable values.

### Native M-C TOOLKIT contracts

22. **ABFPAN.** Which decoded layout corresponds to the default and how does `-o3/-o4` act with and without `-b`? Confirm the accepted orbit range and output container combinations.
23. **ABFPAN2.** Confirm accepted optional height syntax, supported containers with and without `-w`, and the B-format component order for 5 and 9 channels.
24. **FMDCODE.** Which encoded orders and file headers does it accept? What is each layout's precise speaker order and mask? Can `-w` and `-x` appear together, and what happens on incompatible layouts?
25. **CHANNELX, CHORDER, CHXFORMAT and INTERLX.** Confirm channel list limits and repeated selections, the real mask list and flag precedence, INTERLX's file ceiling hidden behind a placeholder, and how a silent slot expands with a stereo first source.
26. **NJOIN, NMIX, RMSINFO and SFPROPS.** Confirm staged filename syntax, cue-file structure, offset and scan limits, plus the formats in each print mode. Which utility containers can the browser read for an immediate native preview?

### Dependencies and review choices

27. **Engine availability.** Which builds supply MCHITER, MCHSTEREO, MCHZIG, MTON, TEXMCHAN and FRAME? Establish how the existing MCHITER side module relates to the pinned runtime.
28. **Pilot runtime.** Are MCHANPAN and FMDCODE usable from the same worker as the other pages? Which fixture inputs can represent native B-format reliably for comparing outputs?
29. **Monitoring.** Which 4-, 8- and 16-channel layouts does the owner use first, which fold-down matrix should be the initial listening choice, and should monitor gain be recalled across processes?
30. **Editing.** For MCHANPAN, should speaker snap default on for rotation, and should the compact numeric timepoint table default open? Which gestures from the two views should be tried first in a studio session?
31. **Authoring scope.** Should the first mixfile workflow stop at native inspection and handoff, or add route editing as soon as the full record grammar is established? Which advanced motion ideas merit a separate RTX proposal?

## Recommendation

Use Approach A as the default on path-based pages and Approach B wherever the native data is principally a set, a permutation, a timeline of several values, or a routing document. Prototype MCHANPAN mode 1 to prove native timepoint authoring and FMDCODE to prove decoded layout and listening. Share the speaker view, numeric values and monitor between the two prototypes, and verify their distinct native contracts before extending the interface to the rest of either family.
