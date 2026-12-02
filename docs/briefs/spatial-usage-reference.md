# MULTICHANNEL and M-C TOOLKIT: CDP usage text (reference)

Verbatim usage text printed by each CDP program, extracted from the `usage*()` functions in the CDP Release 8 source (repo ratoci/CDP8, folder `dev/`). This is the ground truth for parameter names, modes and data-file formats. Text is unedited except that C format markers such as `%s` are left as they are.


## MULTICHANNEL

### BROWNIAN

Source: `dev/science/brownian.c`

```text
motion
motionUSAGE:
brownian motion 1 fi fo chans dur att dec plo phi pstart sstart step sstep tick seed
[-aarange] [-mminamp] [-saslope] [-ddslope] [-l]
OR
brownian motion 2 fi fo chans dur plo phi pstart sstart step sstep tick seed
[-aarange] [-mminamp] [-l]

Generate texture of sampled elements following brownian motion in pitch and space.

FI      (Mono) Source to be read at different speeds to generate output events.
        MODE 1: src must start & end at sampval 0.0 : sampled as a waveform.
        MODE 2: src can be anything, whole src is transposed for output events..
                (In mode 2, very int source may take very long time to finish).
FO      Output file.
CHANS   Number of channels in output file.
DUR     (Max) duration of output file.
ATT*    Rise time of events (Mode 1 only).
DEC*    Decay time of events (Mode 1 only).
PLO*    Bottom of pitch range (MIDI).
PHI*    Top of pitch range (MIDI).
PSTART  Initial pitch (MIDI).
SSTART  Initial spatial position (numbering chans 1 - N) (ignored if mono output).
STEP*   Maximum pitch step between events.
SSTEP*  Max spatial step between events (fraction of distance between channels).
TICK*   (Average) Time between events.
SEED    Seed (initialises random vals. Gives reproducible random sequence).
ARANGE* Max loudness step between events, in dB (default = min = 0: max = 96dB).
MINAMP* Min loudness (Range  >0 to 96dB). default = 0 = NO minimum.
        (Only comes into play if "ARANGE" is > 0).
        (If min > 0: if amp falls to -min dB, levels 'bounce' off the min value).
        (If min = 0: no min set, & if level falls to -96dB, sounds stream halts).
(Mode 1 only)
ASLOPE* attack slope: < 1 rise fast then slows  : > 1 rise slow then faster.
DSLOPE* decay slope:  < 1 fall slow then faster : > 1 fall fast then slows.
        Slope ranges are 0.1 to 10.

-l      loudspeakers arrayed in a line. (Default: arrayed in a "circle").

All items marked with "*" can vary though time.
Unknown option '%s'

Insufficient parameters on command line.
```

### CASCADE

Source: `dev/science/cascade.c`

```text
cascade
cascadeUSAGE: cascade cascade 1-5  inf outf clipsize  echos clipmax [-eechosmax] 
OR:    cascade cascade 6-10 inf outf cuts echos [-eechosmax]

AND:   [-rrand] [-sseed] [-Nshredno -Cshredcnt -a] [-l] [-n]

Successive segments of src are repeat-echoed, and echosets superimposed on src.

Modes
1,6:  N-channels in -> N channels out: Every echo in same N-channels.
2,7:  Mono (left in output)  ->stereo: Echosets pan to right.
3,8:  Mono (centre in output)->stereo: Echosets pan alternately to L and R.
4,9:  Mono (ch1 in output) -> 8chan: Every echo steps R, to next channel.
5,10: Mono (ch1 in outout) -> 8chan: Echos of 1st echoset step R,next set step L,etc.

CLIPSIZE (Modes 1-5)  Duration of segments to echo. Time-variable.
or       (Range .005 to 60 secs)
CUTS     (Modes 6-10) Textfile of (successive) src cut-times, creating segs to echo.

ECHOS    Number of echos. Time-variable. (Range 1 to 64)

CLIPMAX  Max duration of clips (time-variable). "CLIPSIZE" now read as minimum.
         Actual clipsize is a random val between "clipsize" and "clipmax".
         If "clipmax" is set to zero, it is ignored.

ECHOSMAX Max number of echos (time-variable). "ECHOS" now read as minimum.
         Actual number of echos is a random val between "echos" and "echosmax".
         If "echosmax" is set to zero, it is ignored.

RAND     Randomise timesteps between echos in echo-set: Range 0-1, time-variable.
SEED     With same non-zero value, randomised vals are exactly same on new pass.

SHREDNO  In each echo-stream, cut previous echo into "shredno" parts,
         and random-shuffle parts to make next echo. Range 2-16,time-variable.
SHREDCNT No of shreds to do, to create next echo element. Range 1-16,time-variable.
         BOTH "shredno" and "shredcnt" must be set for shredding to take place.
-a   Also shred original clip. Only valid if "shredno" & "shredcnt" set.

-l   Echos decay linearly in level (default, log decay - initial decays faster).
-n   If output low, normalise it. (high output is normalised by default).
Unknown option '%s'

Insufficient parameters on command line.
```

### CRUMBLE

Source: `dev/science/crumble.c`

```text
sound
soundUSAGE: crumble sound 1 inf outf stt dur1 dur2      params
OR:    crumble sound 2 inf outf stt dur1 dur2 dur3 params

where PARAMS are
orient size rand iscat oscat ostrch pscat seed [-ssplice] [-ttail]

Project a MONO source on all channels of multichan output, then segment it,
and distribute the segments over smaller and smaller groups of channels.

Mode 1 gives 8-channel output  (ochans = 8)
Mode 2 gives 16-channel output (ochans = 16)

STT     Start time of crumbling.
DUR1    Duration of section where signal split into 2 images.
DUR2    Duration of section where signal split into 4 images.
DUR3    (Mode 2) Duration of section where signal split into 8 images.
ORIENT  Input image first splits onto 2 blocks each of ochans/2 adjacent chans.
        (1) chan "ori" with adjacent clockwise channels,
        (2) remaining channels.
SIZE*   (Average) duration of cut segments.
RAND*   Randomisation of segment size. (Range 0 - 1)
        Max(1) modifies "siz" randomly between siz/2 and (3*siz)/2
ISCAT*  Scattering (in source) of start-time of next segment cut. (Range 0 - 1)
        Cut-time in source always advances.
        With no scatter, step to next cut-time = length of previous segment cut.
        With max "isct"(1) step  by random time between 0 and previous-seglen.
OSCAT*  Scattering (in output) of time-placement of segment used.(Range 0 - 1)
        Time in output always advances.
        With no scatter, step to next output-time = length of last segment cut.
        With max "osct"(1) step by random time between >0 and previous-seglen.
OSTRCH* Stretching of time-placement in output. (Range 1 - 64)
        Step to next sgement-placement in output, is multiplied by ostr.
        ostr > 1 should generate silent gaps in the output.
PSCAT*  Pitch variation of output segments (Semitones).
        for e.g. psct=3, pitch varies at random between +3 and -3 semitones.
SEED    Same seed value gives identical output on successive process runs.
SPLICE  Length of splices which cut the segments (in millseconds).
TAIL*   Length of any exponential tail on segments (in millseconds).

Parameters marked with "*" can vary over time (i.e. time in the outfile).

Unknown option '%s'

Insufficient parameters on command line.
```

### CRYSTAL

Source: `dev/science/crystal.c`

```text
rotate
rotatecrystal rotate 1-10 fi [fi2 fi3..] fo vdat rota rotb twidth tstep dur plo phi
        [-ppass -sstop] [-afatt] [-Pfpresc] [-Ffslope] [-Ssslope]

Generate N snd-events based on position of N vertices of a crystal,
Then rotate crystal in 3-d space, and generate another group of N events, etc.
X coord -> time &, if stereo, space-position; Y -> pitch; Z -> brightness..i.e.
Z-far snds lopass-filtrd mixed to orig; Z-close snds, 8va up, stacked on orig.

FI        One Mono infile, multiply-read (with delay), generating out-events.
          OR N mono infiles, generating different events for N vertices.
FO        Output file.
VDAT      Data file contains
          (1) Triples, being (initial) X,Y,Z, coords of CRYSTAL VERTICES.
                 Range > -1 to <1. Xsquared + Ysqrd + Zsqrd < 1 for all vertices.
          (2) Time-val pairs defining envelope imposed on sound events.
                 Times start at 0 & increase. Final time = duration of events.
                 Value range 0 to 1. First and last values must be zero.
ROTA,ROTB Rotate speed in xy_plane, & xz_plane, revs per sec (Range %.2lf to %.2lf)
TWIDTH    Max time between onsets of 1st and last event in any N-events group.
TSTEP     Time-step between each sampling of all N vertices of rotating-crystal.
DUR       Total duration of output (must be greater than TSTEP and TWIDTH).
PLO,PHI   Minimum and Maximum (MIDI) pitch of any event.
PASS,STOP Pass+stop bands (Hz) for lopass filter.(stopfrq - passfrq >= %.0lf Hz).
FATT      Max attenuation produced by filter-stop (dB) Range 0 to -96.
FPRESC    Gain applied to attenuate source before applying filter (0-1).
FSLOPE    Slope curve mixing filtered to unfilt snd (depth). (Range %.2lf to %.2lf).
SSLOPE    Slope curve mixing transposed snd to orig (close). (Range %.2lf to %.2lf).
          In both cases Linear slope = 1.0
FOG       Generic name for output files.
OUTCNT    Number of rotated-sets to output.
MODES
1  Mono output
2  Stereo output
3  Two chans of 8-chan output, spaced by single channel (here, chans 1 & 3).
4,5,6  Ditto, chan-pair steps clockwise,anticlock or randomly btwn groups-of-events.
7,8,9  Ditto, but pair of chans adjacent (e.g. 1,2 or 5,6).
10     Stereo output: each set-of-vertices output as a separate soundfile.
Unknown option '%s'

Insufficient parameters on command line.
```

### FLUTTER

Source: `dev/standalone/flutter.c`

```text
flutter
flutterUSAGE: flutter flutter inf outf chanseq freq depth gain [-r]

Distribute a loudness tremulation around a multichannel output
CHANSEQ  is a textfile containing a list of "chansets".
         A "chanset" is a list of any of the channels in the input file.
         Level of every chan in 1st chanset varies for 1 cycle of flutter frq,
                 then level of every chan in 2nd chanset varies for next cycle, etc.
         around the sequence of chansets.
         When end of chansets list is reached, begins again at start.
         (but see '-r' flag).
FREQ     Frequency (in Hz) of the loudness variation (tremulation).
DEPTH    Depth (0-16) of the loudness variation.
         As values approach 1, loudness troughs approach zero.
         Values > 1 produce narrower peaks in the tremulation.
GAIN     Overall gain (0-1) of the loudness variation.

Both Freq and Depth may vary over time.

-r       Randomisation of chanset order.
         Once all the chansets have been used,
         their order is randomly permuted before they are used again,
         and once all have been used a 2nd time,
         their order is permuted again, and so on.

Unknown option '%s'

Insufficient parameters on command line.
```

### FRACTURE

Source: `dev/new/fracture.c`

```text
fracture
fractureUSAGE:fracture fracture 1
infil outfil etab chns strms pulse edpth stkint [-hseed] [-mmin] [-imax] [-rrrnd]
[-pprnd] [-ddisp] [-vlrnd] [-eernd] [-srnd] [-ttrnd] [-y] [-l]

OR

USAGE:fracture fracture 2
infil outfil etab chns strms pulse edpth stkint cntre frnt depth rolloff [-hseed]
[-mmin] [-imax] [-rrrnd] [-pprnd] [-ddisp] [-vlrnd] [-eernd] [-srnd] [-ttrnd]
[-aatten] [-zzpoint] [-ccontract] [] [-llopnt] [-ffmix] [-jffrq] [-kup] [-wdn] [-y]

DISPERSE MONO SIGNAL INTO FRAGMENTS SPREAD OVER N-CHANNEL SPACE.

Mode 1: Output is N-channel dispersal in N-channel space.
Mode 2: Output is stereo dispersal (posibly moving) in surround space.

PRESS ANY KEY TO CONTINUE
ETAB     Textfile: Each line is a TIME followed by 7 PAIRS of envelope-data.
         envelope-data represented in form "etime lev"
         where "etime" is relative time WITHIN envelope (values between 0 & 1)
         and "lev" is level at etime (values 0-1). In each envelope-data set
         "lev" must start and end at zero and rise to a max value of 1.0
CHNS     Number of channels in output file (2-16). (Mode 2, multiples of 4 only).
STRMS    No. of spatial positions (streams) for resulting fragments ( >=4 ).
PULSE    Average gap btwn 1 set-of-frags (each in different strm) & next set.
         Disp = 0: all frags in sync at each (possibly randomised) pulse.
         Disp > 0: frags time-scattered around pulse centre. (see below).
EDPTH    Envelope depth. 1: env cuts down to zero, 0.75: cuts 3/4 way to zero,
(+STACK) 0.1: cuts only 1/10 way to zero,   0: env has no effect on source.
         Once depth exceeds 1, fragments begin to stack (but NOT before)
         (i.e. transposed copies added to fragment, synced at envelope peak).
         Depth 2 -> Stack 1: 1st transposed element added at full level.
         Depth 1.5 -> Stack 06.5: 1st transpd element added at 1/2 (0.5) level.
         Depth 2.5 -> Stack 1.5: 1st added at full level, 2nd at 1/2 level etc
STKINT   Interval of (upward) transposition in stack, in semitones (0-12).
         Default(0) is read as octave(12). NO ZEROS in stack brkpoint files.
SEED     If NOT zero, repeating process with same seed gives identical output.
MIN/MAX  Minimum/maximum duration of fragments. If zero, no minimum/maximum.
RRND     Randomisation of read-time in src. Range 0-1.
PRND     Randomisation of pulse-time in output. Range 0-1.
         In both cases, Max(1) scatters in range +- half-duration of pulse.
DISP     Dispersal (scatter) of output timings between different streams.
         If pulse(+prnd) gives time "P", then for disp 0: all frags are at "P"
         for disp 1: frags scattered within max range (+- half-dur of pulse).
LRND     Randomisation of levels (volume) of fragments. Range  0 - 1.
         0: All frags full level.  1: Frags at random levels between 0 & full.
ERND     Randomisation of envelope used. A time range (trange).
         Event at "now" reads etable at randtime btwn "now" & now-minus-trange.
SRND     Randomisation of stack. Range 0 - 1 (NB stack value (S) = DEPTH-1)
         0: Stack value is S.   1: Stack val selected at random between 0 & S.
TRND     Random tranpose of fragments. Range 0-1200 cents (1 octave upwards).
         Event pitch randomised between pitch+trnd and pitch-trnd.
-z       Permit stacking of very short events. Default = forbid, prevent clipping.
-l       For more than 2 output chans, lspkrs assumed to encircle listeners,
         with a single lspkr at centre front.
         Setting -l flag assumes linear array, with leftmost+rightmost lspkrs.

NB: STKINT, MAX, RRND, LRND, SRND and TRND are INACTIVE if depth < 1.
All these params can timevary EXCEPT "chns", "strms" & "seed".

PRESS KEY "2" TO SEE EXTRA OPTIONS AVAILABLE IN MODE 2
OR ANY OTHER KEY TO FINISH.
MODE 2 ONLY: Additional parameters.

CNTRE    Channel from which stereo-image spreads out.
FRNT     Output leading edge: 1 = in cntr lspkr: -1= in lspkr opposite cntr.
         0 = on bisector of entire sound-surround space.
         2 = infinitely far away in direction of centre,
         -(2+(depth*2)) = infinitely far away in direction opposite to centre.
         If front moves, forward movement only (no reversals of direction)
         and if doesn't go to infinity, event itself fades to 0 from midtime.
DEPTH    maximum fraction of all output chans turned on, behind front.
ROLLOFF  level fall as signal is spread over several chans. Range 0-1.
         0 = no fall in level, 1 = level divided by number of chans in use.
ATTEN    Level Attenuation factor for distance, or sound fade-out.
         (Range >= 1 : 1 = linear).
ZPOINT   Point where image subtends zero angle(mono): 0 circle edge, 1 infinity
CONTRACT Contraction factor narrowing distant image width (>=1 : 1= linear).
LOPNT    Distance where lopas-filtering is total ( 0 circle edge, 1 infinity.
FMIX     Factor for mixing lopas-filtrd signal into orig, with distance (>=1).
FFREQ    Lo-pass filter cut-off frequency.
UP       If NOT zero, proportion of overall dur over which event fades from 0.
         This is independent of any fadeup-with-approach-to-circle.
DN       If NOT zero, proportion of overall dur over which event fades to 0.
         This is independent of any fadeout-with-distance-from-circle.
GAIN     Overall gain (0-1). If "contract" is very much faster than "atten",
         rare possibility of overload, as signal is forced to mono.
-z       Permit stacking of very short events. Default = forbid, prevent clipping.

in MODE 2, of the additional parameters, only "frnt" can vary in time.
Unknown option '%s'

Insufficient parameters on command line.
```

### FRAME SHIFT

Source: `dev/standalone/frame.c`

```text
shift
shiftUSAGE:
frame shift 1 infile outfile snake rotation [-ssmear]
frame shift 2 infile outfile snake rotation1 rotation2 [-ssmear]
frame shift 3 infile outfile reorient
frame shift 4 infile outfile mirrorplane
frame shift 5 infile outfile [-b]
frame shift 6 infile outfile swapA swapB
frame shift 7 infile outfile chaninfo gain
frame shift 8 infile outfile [-b]

Modes 1 & 2 Rotate the entire frame of a multichannel file.
Mode 3 Changes the channel assignment of a multichannel file.
Mode 4 Mirrors the channel output around specified mirrorplane.
Mode 5 Converts between ring-numbered & bilaterally numbered outchans.
Mode 6 Swaps any pair of channels (swapA and swapB).
Mode 7 Allows any channel, or set of channels, to be enveloped,
       independently of the other channels.
Mode 8 Converts between ring-numbered & BEAST bilateral numbering.

ROTATION    rotation-rate in cycles (complete frame-rotations) per sec.
            Mode 2 (only with files with even number of input channels)
            rotates odd & even chans independently; has 2 rotation vals.
            Negative values produce anticlockwise rotation.
            Rotation rate can vary through time. Range -500 to +500.
SMEAR       Extent to which channel-signals bleed onto adjacent chans.
            (range 0 to 0.5 : default 0)
SNAKE       In clockwise rotation,in (e.g.) 8 chans, input chan-1 follows
            the route 1->2->3->4->5->6->7->8->1 etc. around lspkrs.
            Other input chans form a "snake" following chan-1 round.
            To produce rotation (default) set '"snake" to ZERO.
            HOWEVER, channels might snake along a different route,
            & route (which could vary over time) can be specified
            in a data file of "time : snake-list" values
            e.g. might specify route at time zero ,for 8-chan file
            "0.0 8 6 5 2 7 3 4 1" & change route at a later time
            e.g. "1.378245 4 1 5 2 6 7 8 3"
            1st time-val in data must be zero. Times must increase.
            IN MODE 2, odd & even chans rotate independently.
            1->3->5->7->1 etc and 2->4->6->8->2 etc
            Snake data directs motion round a different route.
            e.g.  the snake "8 6 5 2 7 3 4 1" above
            produces one snake around the odd entries
            i.e. 8 -> 5 -> 7 -> 4 -> 8 etc
            and a 2nd snake around the even entries
            i.e. 6 -> 2 -> 3 -> 1 -> 6 etc
REORIENT    List of ALL input chans, in new positions they will have.
            e.g. for 4-chans: Data 4 1 2 3
            sends Ch1 to 4, Ch2 -> 1, Ch3 -> 2 and Ch4 -> 3
MIRRORPLANE Line around which frame is (symmetrically) mirrored.
            Values can be any (integer) outchannel number OR
            any half-way position between outchans e.g. 1.5, 2.5
            With N chans, 'N.5' lies between Nth & 1st chan.
-b (Mode 5) Convert bilateral to ring (Default, ring to bilateral).
            Numbering of outchans can be ring, or bilateral.
            e.g. for 7 outchans ...
                 RING                   BILATERAL
                   1                        1
                7     2                  2     3
               6       3                4       5
                5     4                  6     7
            All multichan pan programs assume RING numbering.
            Use this mode to convert out of and into bilateral format.
-b (Mode 8) Convert BEAST bilateral to ring (Default, ring to BEAST).
            BEAST bilateral numbering for 8 outchans ...
                 RING                     BEAST
                   1                        7
                8     2                  1     2
               7       3                3       4
                6     4                  5     6
                   5                        8
SWAPA,SWAPB The 2 channels that are to be swapped.
CHANINFO    A single channel number, or a list of channels in a file.
GAIN        Gain to apply to enveloped channels (can vary over time).
Unknown option '%s'

Insufficient parameters on command line.
```

### MCHANPAN

Source: `dev/standalone/mchanpan.c`

```text
mchanpan
mchanpanUSAGE: mchanpan mchanpan 1 inf outf panfile outchans [-ffocus]
USAGE: mchanpan mchanpan 2 inf outf switchdata outchans [-ffocus -mminsil]
USAGE: mchanpan mchanpan 3 inf outf outchans centre spread depth rolloff minsil [-s]
USAGE: mchanpan mchanpan 4 inf outf outchans centre spread depth rolloff
USAGE: mchanpan mchanpan 5 inf outf antiphon outchans minsil
USAGE: mchanpan mchanpan 6 inf1 [inf2 ..] outf antiphon outchans eventdur gap splice
USAGE: mchanpan mchanpan 7 inf outf pandata rolloff
USAGE: mchanpan mchanpan 9 inf outf outchans startchan speed focus [-a]
USAGE: mchanpan mchanpan 10 inf outf outchans [-ffocus -mminsil -ggrouping] [-a] [-r]

Mode 1: Move a mono sound file around a multichannel space.
Mode 2: Switch (silence-separated) mono events in file from one chan to another.
Mode 3: Spread (s-s) mono events stepwise from one set of chans, to another set.
Mode 4: Spread source gradually from a centre, across several channels.
Mode 5: Switch events antiphonally between 2 specified sets of channels.
Mode 6: Switch sounds antiphonally between 2 specified sets of channels.
                  Mode 6 can take 1 or more inputfiles.
Mode 7: Pan from one channel configuration to another, passing through centre.
Mode 9: Rotate a mono sound file around a multichannel space.
Mode 10: Switch (silence-separated) mono events randomly from one chan to another.

PANFILE  Output pan-data in triples: time  pan-position  pantype
         Pan-position vals lie between (channel) 1 and a max no-of-channels >= 3.
         positions between 0 and 1 are also possible (see below).

         Pantype values can be
         0  = direct pan: pan from 1 to 4 goes directly between lspkrs 1->4
         1  = clockwise rotation: pan 1 to 4 goes around lspkrs 1->2->3->4
         -1 = anticlock rotation: pan 1 to 4 (with 8 chans) goes 1->8->7->6->5->4

         Direct pans must start at single lspkr:
         and position vals must be non-zero integers.

         Rotations can start/stop anywhere, so position values can be fractional.
         Vals between 0 & 1 are positions between max lspkr (e.g. 8) and lspkr 1

SWITCHDATA list of outchans, in a textfile. Sound switches from one outchan to next.
         If end of list reached, it starts again from its beginning.

PANDATA  Output pan-data in lines, each having: time  pan-positions
         Pan-positions is a list of ALL the input channels, in any order.
         Each input channel in turn is mapped to each numbered channel in the list.
         Passing from one mapping to next, sound in all chans spreads out until it's
         output equally from all chans, then contracts to its next outchan position.
         To force this maximal spread elsewehere,
         enter time & list of zeros (1 for each chan).

ANTIPHON two strings of letters, with separator ('-') represents antiphonal chans.
         e.g. abcd-efgh = antiphon between chans 1,2,3,4 and chans 5,6,7,8.

OUTCHANS number of channels in the output file.

STARTCHAN mode 8: Channel from which rotation begins.

SPEED    mode 8: Speed of rotation (cycles per sec): can vary through time.

FOCUS    If focus = 1.0, position (e.g.) '2' puts all signal in lspkr 2
         If focus = 0.9, position '2' puts 0.9 of signal in lspkr 2
         and the remainder in the 2 adjacent lspkrs (1 and 3).

MINSIL   min duration (mS) of zero-value samps to count as silence between peaks.
CENTRE   centre of spreading. Time-variable.
SPREAD   Chan-spread of output (far left to far right of centre). Time-variable.
         Minimum is 1 in Mode 3 and 0 in Mode 4.
DEPTH    max no of chans (to left, and to right) utilised, behind leading edges.
         Signal always reaches maximum spread, but may have hole in middle. 
ROLLOFF  level fall as signal spread over several chans. Range 0-1.
         0 = no fall in level, 1 = level divided by number of chans in use.
EVENTDUR Time before switching to next outchannel set(can timevary).
GAP      Time gap between switching events (can timevary).
SPLICE   Duration (in mS) of splices cutting events.
GROUPING (Max) number of events at outchan, before switch to next outchan.
-s       Output steps wider by 1 channel (to both L & R) on every event,
         as far as the spread value given (must be integer).
         Depth value must also be integer.
-a       Mode 8: ANTICLOCKWISE rotation (default clockwise).
         Mode 10: no steps allowed between ADJACENT output channels.
-r       Mode 10: Randomise number of grouped events at each outchan.
Unknown option '%s'

Insufficient parameters on command line.
```

### MCHANREV

Source: `dev/standalone/mchanrev.c`

```text
mchanrev
mchanrevCREATE MULTICHANNEL ECHOS OR REVERB

USAGE: mchanrev mchanrev infile outfile gain roll_off size count
             outchans centre spread

GAIN      to apply to input signal: Default is %lf
SIZE      multiplies average time between echoes: (Default time 0.1 secs).
ROLL_OFF  rate of loss of level across stadium (default 1)
COUNT     number of stadium echoes: Default (max) is %d
OUTCHANS  number of output channels
CENTRE    centre position of reverbd image, amongst outchans.
          With N-chan output, range is 1-N. Can be a fractional value. 
          Values below 1 lie between outchan 1 and outchan N.
SPREAD    Number of output channels over which echoes are spread,
          (Can be a fractional value).
Unknown option '%s'

Insufficient parameters on command line.
```

### MCHITER

Source: `dev/standalone/mchiter.c`

```text
iter
iterITERATE INPUT SOUND IN A FLUID MANNER, SCATTERING TO MULTICHANNEL SPACE

USAGE: mchiter iter 1 infil outfil outchans outduration
     [-ddelay] [-rrand] [-ppshift] [-aampcut] [-ffade] [-ggain] [-sseed]
OR:    mchiter iter 2 infil outfil outchans repetitions
     [-ddelay] [-rrand] [-ppshift] [-aampcut] [-ffade] [-ggain] [-sseed]

outduration  duration of output file.
repetitions  number of iterations of the source.
delay   (average) delay between iterations. Default: infile duration.
rand    delaytime-randomisation: Range 0 - 1: Default 0
pshift  max of random pitchshift of each iter: Range 0 - %.0lf semitones
        e.g.  2.5 =  2.5 semitones up or down.
ampcut  max of random amp-reduction on each iter: Range 0-1: default 0
fade    (average) amplitude fade beween iters (Range 0 - 1: default 0)
gain    Overall Gain: Range 0 - 1:
        special val 0 (default), gives best guess for no distortion.
seed    the same seed-number will produce identical output on rerun,
        (Default: (0) random sequence is different every time).
Unknown option '%s'

Insufficient parameters on command line.
```

### MCHSHRED

Source: `dev/standalone/mchshred.c`

```text
shred
shredUSAGE:
mchshred shred 1 infile outfile repeats chunklen scatter outchans 
mchshred shred 2 infile outfile repeats chunklen scatter

Sound is cut into random segments, which are then reassembled
in random order, within the original duration.
Further shreds, shred the previously shredded output.

The shredding process distributes the output segments over
 a randopm permutation of the output channels.

REPEATS   no. of repeats of shredding process.
CHUNKLEN  average length of chunks to cut & permute.
SCATTER   randomisation of cuts (0 to K): default 1.
          where K = total no. of chunks (snd-duration/chunklen).
          If scatter = 0, reorders without shredding.
OUTCHAN   Mode 1 shreds a mono input to a multichannel output.
          with 'outchan' channels.
          Mode 2 shreds an already multichannel file.

Unknown option '%s'

Insufficient parameters on command line.
```

### MCHSTEREO

Source: `dev/standalone/mchstereo.c`

```text
mchstereo
mchstereoUSAGE:
mchstereo mchstereo infil1 [infil2 ..] outfile ochandata ochans pregain [-s]

Place several stereo files in a multichannel output space.

OCHANDATA Position of each stereo input in the outchannel frame.
          This is a list of output channel-numbers.
          There must be one number for each input file.
          e.g. with 3 input stereo sounds to an 8-channel output,
          '1 3 6' means the 3 input stereo sounds
          are centred at output channels 1, 3 and 6 respectively.
          BUT
-s        Shifts stereo images half-a-channel to right
          so, in our example
          1st stereo image is centred BETWEEN channels 1 and 2.
          2nd stereo image is centred BETWEEN channels 3 and 4.
          3rd stereo image is centred BETWEEN channels 6 and 7.

OCHANS    Number of channels in the output file (Range 2-16).
PREGAIN   Gain applied to input sounds. (Range 0-1)
Unknown option '%s'

Insufficient parameters on command line.
```

### MCHZIG

Source: `dev/standalone/mchzig.c`

```text
zag
zagUSAGE: mchzig zag 1 infile outfile start end dur minzig outchans
     [-ssplicelen] [-mmaxzig] [-rseed] [-a]
OR:    mchzig zag 2 infile outfile timefile outchans [-ssplicelen] [-a]

READ SOUNDFILE BACK AND FORTH, PANNING RANDOMLY BETWEEN OUTPUT CHANS

MODES
1: random zigzags: starts at file start, ends at file end.
2: zigzagging follows times supplied by user.

PARAMETERS
start:     together with...
end:       define interval in which times zigzag.
dur:       is total duration of output sound required.
minzig:    is min acceptable time between successive zigzag timepoints.
outchans:  number of channels in output file.
splicelen: in MILLIsecs (Default 25ms).
maxzig:    is max acceptable time between successive zigzag timepoints
seed:      number to generate a replicable random sequence. (>0)
           entering same number on next program run, generates same sequence.
           (Default: (0) random sequence is different every time).
timefile:  text file containing sequence of times to zigzag between.
           Each step-between-times must be > (3 * splicelen).
           zigsteps moving in the same (time-)direction will be concatenated.
-a         Avoid zigs between adjacent channels (5 or more outchans only).
Unknown option '%s'

Insufficient parameters on command line.
```

### MTON

Source: `dev/standalone/mton.c`

```text
mton
mtonUSAGE:
mton mton infile outfile outchans

Convert mono snd to multichan snd with identical signal in all chans.

OUTCHANS   number of output channels.

Unknown option '%s'

Insufficient parameters on command line.
```

### MULTIMIX CREATE

Source: `dev/standalone/multimix.c`

```text
create
createCONVERT LIST OF SNDFILES TO A MULTICHANNEL MIXFILE

USAGE:
multimix create 1-2 infile1 infile2 [infile3..] mixfile
multimix create 3 infile1 infile2 [infile3..] mixfile timestep
multimix create 4 infile1 infile2 [infile3..] mixfile balance
multimix create 5 infile1 infile2 [infile3..] mixfile stage wide rearwide rear
multimix create 6 infile1 infile2 [infile3..] mixfile
multimix create 7 infile1 infile2 [infile3..] mixfile ochans startch [-sskip -ttimestep]
multimix create 8 infile1 infile2 [infile3..] mixfile ochans

ANY SOUNDFILES

mode 1 - all files start at time zero.
mode 2 - each file starts where previous file ends.
mode 3 - each file starts 'timestep' after previous file-start.
mode 8 - each file starts at zero, leftmost chan to outchan 1: specify outchan count.

TIMESTEP    time in seconds between entry of each file in mix.

MONO OR STEREO FILES ONLY

mode 4 - Distributes stereo over narrow and wide stereo pairs.
mode 5 - Distributes stereo over 8 loudspeakers (pair-at-front format).

Mono is treated as two identical channels of stereo

BALANCE     proportion of stereo signal assigned to wider stereo pair.

STAGE       level of signal assigned to front loudspeaker pair.
WIDE        level of signal assigned to front-wide loudspeaker pair.
REARWIDE    level of signal assigned to rear-wide loudspeaker pair.
REAR        level of signal assigned to rear loudspeaker pair.

MONO FILES ONLY

mode 6 - Distributes N mono files, in order, to N successive output channels.
mode 7 - Distributes mono files, in order, to successive chans of outfile.
         If more files than ochans, restart again where it began.

OCHANS     Number of channels in output file.
STARTCH    Output channel to which first input channel is assigned.
SKIP       Files can be distributed to each channel in turn (skip 1).
           to alternate channels (skip 2), etc
           in reverse chan order (skip -1), etc : Defaults to 1.
TIMESTEP   Timestep between successive entries (default 0).
Unknown option '%s'

Insufficient parameters on command line.
```

### NEWMIX MULTICHAN

Source: `dev/standalone/newmix.c`

```text
USAGE:     newmix multichan mixfile outsndfile [-sSTART] [-eEND] [-gATTENUATION]

START       gives starttime START (to start mixing later than zero).
END         gives output endtime END (to stop mix before its true end).
Note that the START and END params are intended for mix TESTING purposes only.
If you want to keep output from such a testmix, you should TOPNTAIL it.

Mixfile for multichannel work is same as standard CDP mixfiles BUT...
1) There is an extra initial line that states no. of output chans.
2) On ensuing lines, input and output channels are numbered 1,2,3 etc
3) Routing of input to output is indicated by inchan, colon, outchan
   e.g. 1:4 sends input channel 1 to ouptut channel 4
5) The levels on these channels are in the range -1 to 1
6) An input channel must be routed to an output channel, with a level
     e.g. 1:1 1.0 2:4 .5 (input 1 to output 1, input 2 to output 4)
7) You can route an input to many outs e,g  1:1 .5 1:2 .3 1:4 .7 etc.
8) You must take care with levels, where more than 1 input goes to same output.


Insufficient parameters on command line.
```

### PANORAMA

Source: `dev/new/panorama.c`

```text
panorama
panoramaUSAGE: panorama panorama 1 infile infile2 [infile3.....] outmixfile
           lspk_cnt lspk_aw sounds_aw sounds_ao config [-rrand] [-p] [-q]
OR:    panorama panorama 2 infile infile2 [infile3.....] outmixfile
           lspk_positions   sounds_aw sounds_ao config [-rrand] [-p] [-q]

Distribute (>1) mono files in spatial panorama, in multichannel mixfile.
Lspkrs assumed to surround listening area from front outwards.
Input sounds distributed in order from leftmost to rightmost position.

LSPK_CNT  Number of lspkrs (mode 1 equally spaced: not ness so in mode 2).
LSPK_AW   Angular width of loudspeaker array (190 - 360), front centre at 0.
          Loudspeaker array assumed symmetrical around a centre-line
          running through front-centre of lspkr array and centre of auditorium.
          Thus, if front centre is at 0 then 
          190 spread is from -95 to (+)95; 360 spread is from -180 to (+)180.

SOUNDS_AW angular width of output sounds (equal to or less than LSPK_AW).

SOUNDS_AO angular offset of output snds. (Only possible if SOUNDS_AW < LSPK_AW)
          (angle between centre-line of snds and centre-line of lspkrs)

CONFIG   Distribution of output sounds within output angle
         config = 1: sounds equally spaced
         config = 2: 2 sounds equally spaced, followed by gap, etc.
         config = 3: 3 sounds equally spaced, followed by gap
         and so on. CONFIG must be a divisor of the number of input sounds.

RAND     Randomisation of sound positions (0-1).

LSPK_POSITIONS (Mode 2) Textfile list of angular positions of (3-16) lspkrs.
          Positions specified by +ve values from 0 (front centre) clockwise, so
          vals to right of centre lie between 0 (front)and 180 (rear)
          vals to left of centre lie between >180 (rear) and 360(=0) (front)

-p       If angular width of lspkrs (LSPK_AW) < 360 :
         Odd number of lspkrs gives 1 lspkr at centre front.
         Even number of lspkrs gives pair of lspkrs centred on front.
         If LSP_AW = 360, speaker orientation is ambiguous.
         Default is 1 lspkr at centre front.
         "-p" flag give PAIR of lspkrs at front (IGNORED if LSP_AW < 360 )
-q       Same logic for SOUND positions ( ignored if SOUNDS_AW < 360 )

Unknown option '%s'

Insufficient parameters on command line.
```

### SPIN QUAD, SPIN STEREO

Source: `dev/science/spin.c`

```text
USAGE: spin NAME mode infile outfile (parameters)

where NAME can be any one of

stereo  quad

Type 'spin stereo'  for more info on spin stereo option... ETC.

stereoUSAGE:  spin stereo
1 inf outf rate dopl xbuf [-bboost] [-aatten] [-eexpbuf]
2 inf outf rate chns cntr dopl xbuf [-bboost] [-aatt] [-kcmn] [-ccmx]
3 inf outf rate chns cntr dopl xbuf [-bboost] [-aatt] [-kcmn]

Spin a wide stereo-image across the stereo space.
(with possible doppler-shift on the moving edges).

MODES 2 & 3 create 3-chan-wide output, centred on channel "centre",
       in an "ochans"-channel outfile.

When the spinning image crosses the centre ....
MODE 2 uses outer channels to project stereo-at-centre image.
MODE 3 uses ONLY central channel to project stereo-at-centre image.

RATE  spin speed in cycles per second (can vary over time).
      Positive values spin clockwise (as viewed from above).
      Negative values spin anticlockwise (as viewed from above).
BOOST Multiplicative level changes, as edges pass through centre.
      gradually increase (*boost) as edge passes "FRONT" centre
      and decreases (*1/boost) as edge passes "REAR" centre.
      The two edges pass through centre simultaneously
      so one edge gets louder and the other quieter.
ATT   overall level attenuation (*att) as BOTH edges pass thro centre.
DOPL  Max doppler pitchshift, in semitones (Range 0-12).
XBUF  Expand buffers by this factor (may be ness for large doppler shift)

Mode 2 & 3 only...
CHNS  Number of channels in output file.
CNTR  Output channel which carries the central channel of the output.
CMN   Min level on centre lspkr (0-1).
Mode 2 only...
CMX   Max level on centre lspkr (0-1).


quadUSAGE: spin quad 1 inf1 inf2 outf
rate ochns cntr dopl xbuf [-bboost] [-aatt] [-kcmn] [-ccmx]
OR:    spin quad 2 inf1 inf2 outf
rate ochns cntr dopl xbuf [-bboost] [-aatt] [-kcmn]

Spin two wide stereo-image across a 5-channel-wide sound image
(with possible doppler pitch-shift of the moving edges).

When the spinning image crosses the centre ....
MODE 1 uses outer channels to project stereo-at-centre image.
MODE 2 uses ONLY central channel to project stereo-at-centre image.

RATE  spin speed in cycles per second (can vary over time).
      Positive values spin clockwise (as viewed from above).
      Negative values spin anticlockwise (as viewed from above).
OCHNS Number of channels in output file.
CNTR  Output channel which carries the central channel of the 5 outputs.
DOPL  Max doppler pitchshift, in semitones (Range 0-12).
XBUF  Expand buffers used by process (may be nesss for large doppler shift)
BOOST Multiplicative level changes, as edges pass through centre.
      gradually increase (*boost) as edge passes "FRONT" centre
      and decreases (*1/boost) as edge passes "REAR" centre.
      The two edges pass through centre simultaneously
      so one edge gets louder and the other quieter.
ATT   overall level decrease (*atten) as BOTH edges pass thro centre.
CMN   Min level on centre lspkr (0-1).
Mode 2 only...
CMX   Max level on centre lspkr (0-1).

Unknown option '%s'

Insufficient parameters on command line.
```

### STRANS MULTI

Source: `dev/standalone/strans_multi.c`

```text
multi
multiCHANGE SPEED & PITCH OF (MULTICHANNEL) SRC SOUND, OR ADD VIBRATO.

USAGE: strans multi 1 infile outfile     speed             [-o]
OR:    strans multi 2 infile outfile     semitone-transpos [-o]
OR:    strans multi 3 infile outfile accel goaltime [-sstarttime]
OR:    strans multi 4 infile outfile vibfrq vibdepth

SPEED             is a speed-multiplier
SEMITONE-TRANSPOS is transposition in semitones
    -o  brkpnt times read as outfile times (default: as infile times).

ACCEL     (a speed multiplier) is the speed reached at the goaltime.
GOALTIME  is the time at which the full acceleration is achieved.
STARTTIME is the time at which acceleration begins (default 0.0).

VIBFRQ    is the vibrato frequency in Hz (can vary over time).
VIBDEPTH  is pitch-depth of vibrato (in semitones) (can vary over time).
Unknown option '%s'

Insufficient parameters on command line.
```

### TANGENT LIST, ONEFILE, SEQUENCE, TWOFILES

Source: `dev/new/tangent.c`

```text
CREATE TANGENT MOTION TO OR FROM 8-CHANNEL RING

USAGE: tangent NAME mode infile(s) outfile parameters: 

where NAME can be any one of

onefile    twofiles    sequence    list

Type 'tangent onefile' for more info on tangent onefile..ETC.

onefileUSAGE: tangent onefile
 1 infile    outf dur steps maxangle dec     [-ffoc] [-jjitter] [-sslow] [-r] [-l]
 2 infile    outf dur steps skew     dec     [-ffoc] [-jjitter]          [-r] [-l]

Play repets of mono sound on tangent path to (or from) 8-channel, front-centred
loudspeaker array. Lspkrs numbered clockwise, starting with "1" at front-centre.

MODE 1  For focus at 1, tangent starts along line at right-angles to lspkr 2.
MODE 2  For focus at 1 tangent starts along line formed by lspkrs 2 and 3.

DUR        Duration of output file.
STEPS      Count of events in tangent stream (Modes 1-4 only).
           Note that in ALL modes, in the part of the stream closest to the focus
           SAME initial (receding) or final (approaching) event is repeated,
           and these repeated events are ADDITIONAL to this step-count.
MAXANGLE  (Mode 1) Motion between 3 lspkr pairs (e.g. 1-2, 2-3, 3-4)
           Max angle of rotation of motion lies between 3rd pair (  90 to 135 ).
          (lsprks 3-4 in the example)
SKEW      (Mode 2) Motion between 3 lspkr pairs (e.g. 1-2, 2-3, 3-4)
           Skew is ratio (0-1) of time spent between last pair & penultimate pair
          (lspkr pairs 3-4 and 2-3, in the example)
DEC        Loudness decimation on passing from one event to the next.
FOC        Focal lpskr to or from which motion takes place (default, front centre).
JITTER     Randomisation of event timings (0-1, default 0) Can vary over time.
SLOW       Slow (or speed up) the pan-motion acceleration (default 0.5).
           Smaller values make stream arrive more slowly at goal.
           For approaching motion, 0.5 makes arrival not too fast.
           For receding motion, 1.0, makes initial motion rapid.
-r         Sounds RECEDE (default, sound approaches)
-l         Motion to or from LEFT of focal lspkr (default: to or from right).
twofilesUSAGE: tangent twofiles
 1 inf1 inf2 outf dur steps maxangle dec bal [-ffoc] [-jjitter] [-sslow] [-r] [-l]
 2 inf1 inf2 outf dur steps skew     dec bal [-ffoc] [-jjitter]          [-r] [-l]

Play two syncd mono sounds on tangent path to (or from) 8-channel, front-centred
loudspeaker array. Lspkrs numbered clockwise, starting with "1" at front-centre.
Output begins with 1st input sound, then gradually mixes in second input sound.
If one sound is a filtered version of the other, suggesting greater distance,
For an approaching sequence, put filtered sound as sound 1
but for a receding sequence, put filtered sound as sound 2.

MODE 1  For focus at 1, tangent starts along line at right-angles to lspkr 2.
MODE 2  For focus at 1 tangent starts along line formed by lspkrs 2 and 3.

DUR        Duration of output file.
STEPS      Count of events in tangent stream (Modes 1-4 only).
           Note that in ALL modes, in the part of the stream closest to the focus
           SAME initial (receding) or final (approaching) event is repeated,
           and these repeated events are ADDITIONAL to this step-count.
MAXANGLE  (Mode 1) Motion between 3 lspkr pairs (e.g. 1-2, 2-3, 3-4)
           Max angle of rotation of motion lies between 3rd pair (  90 to 135 ).
          (lsprks 3-4 in the example)
SKEW      (Mode 2) Motion between 3 lspkr pairs (e.g. 1-2, 2-3, 3-4)
           Skew is ratio (0-1) of time spent between last pair & penultimate pair
          (lspkr pairs 3-4 and 2-3, in the example)
DEC        Loudness decimation on passing from one event to the next.
BAL        Progressive accumulation of 2nd sound in mix.
FOC        Focal lpskr to or from which motion takes place (default, front centre).
JITTER     Randomisation of event timings (0-1, default 0) Can vary over time.
SLOW       Slow (or speed up) the pan-motion acceleration (default 0.5).
           Smaller values make stream arrive more slowly at goal.
           For approaching motion, 0.5 makes arrival not too fast.
           For receding motion, 1.0, makes initial motion rapid.
-r         Sounds RECEDE (default, sound approaches)
-l         Motion to or from LEFT of focal lspkr (default: to or from right).
sequenceUSAGE: tangent sequence
 1 file1 file2 [file3..] outf dur maxangle dec [-ffoc] [-jjitter] [-sslow] [-r] [-l]
 2 file1 file2 [file3..] outf dur skew     dec [-ffoc] [-jjitter]          [-r] [-l]

Play sequence of mono sounds on tangent path to (or from) 8-channel, front-centred
loudspeaker array. Lspkrs numbered clockwise, starting with "1" at front-centre.

MODE 1  For focus at 1, tangent starts along line at right-angles to lspkr 2.
MODE 2  For focus at 1 tangent starts along line formed by lspkrs 2 and 3.

DUR        Duration of output file.
MAXANGLE  (Mode 1) Motion between 3 lspkr pairs (e.g. 1-2, 2-3, 3-4)
           Max angle of rotation of motion lies between 3rd pair (  90 to 135 ).
          (lsprks 3-4 in the example)
SKEW      (Mode 2) Motion between 3 lspkr pairs (e.g. 1-2, 2-3, 3-4)
           Skew is ratio (0-1) of time spent between last pair & penultimate pair
          (lspkr pairs 3-4 and 2-3, in the example)
DEC        Loudness decimation on passing from one event to the next.
FOC        Focal lpskr to or from which motion takes place (default, front centre).
JITTER     Randomisation of event timings (0-1, default 0) Can vary over time.
SLOW       Slow (or speed up) the pan-motion acceleration (default 0.5).
           Smaller values make stream arrive more slowly at goal.
           For approaching motion, 0.5 makes arrival not too fast.
           For receding motion, 1.0, makes initial motion rapid.
-r         Sounds RECEDE (default, sound approaches)
-l         Motion to or from LEFT of focal lspkr (default: to or from right).
listUSAGE: tangent list
 1 textfile  outf dur maxangle dec [-ffoc] [-jjitter] [-sslow] [-r] [-l]
 2 textfile  outf dur skew     dec [-ffoc] [-jjitter]          [-r] [-l]

Play sequence of mono sounds (listed in the textfile) on tangent path to (or from)
8-channel front-centred lspkr array, numbered clockwise, from "1" at front-centre.

MODE 1  For focus at 1, tangent starts along line at right-angles to lspkr 2.
MODE 2  For focus at 1 tangent starts along line formed by lspkrs 2 and 3.

DUR        Duration of output file.
MAXANGLE  (Mode 1) Motion between 3 lspkr pairs (e.g. 1-2, 2-3, 3-4)
           Max angle of rotation of motion lies between 3rd pair (  90 to 135 ).
          (lsprks 3-4 in the example)
SKEW      (Mode 2) Motion between 3 lspkr pairs (e.g. 1-2, 2-3, 3-4)
           Skew is ratio (0-1) of time spent between last pair & penultimate pair
          (lspkr pairs 3-4 and 2-3, in the example)
DEC        Loudness decimation on passing from one event to the next.
FOC        Focal lpskr to or from which motion takes place (default, front centre).
JITTER     Randomisation of event timings (0-1, default 0) Can vary over time.
SLOW       Slow (or speed up) the pan-motion acceleration (default 0.5).
           Smaller values make stream arrive more slowly at goal.
           For approaching motion, 0.5 makes arrival not too fast.
           For receding motion, 1.0, makes initial motion rapid.
-r         Sounds RECEDE (default, sound approaches)
-l         Motion to or from LEFT of focal lspkr (default: to or from right).
Unknown option '%s'

Insufficient parameters on command line.
```

### TEXMCHAN

Source: `dev/standalone/texmchan.c`

```text
texmchan
texmchanUSAGE:
texmchan texmchan mode infile [infile2...] outfile notedata outdur packing scatter
  tgrid sndfirst sndlast  mingain maxgain  mindur maxdur  minpich maxpich outchans
 [-aatten] [-pposition] [-sspread] [-rseed] [-w -c -p -f]
MODES:-
1)  ON A GIVEN HARMONIC-FIELD        3)  ON A GIVEN HARMONIC-SET
2)  ON CHANGING HARMONIC-FIELDS      4)  ON CHANGING HARMONIC-SETS
5)  NONE
notedata: infofile, insnd 'pitches',harmonic fields pitches etc.
outdur:           (min) duration of outfile
packing:          (average) time between event onsets.
scatter:          randomisation of event-onsets (0 - %.0lf)
tgrid:            minstep(MS) quantised timegrid(for grp starttimes)(default 0)
sndfirst,sndlast: 1st,last snd to use,from list of insnds(range:1 - no.of snds)
mingain,maxgain:  minimum & maximum level of input events (1-127:default 64,64)
mindur,maxdur:    minimum & maximum duration of events in texture
minpich,maxpich:  minimum & maximum pitch (MIDI VALUE):
outchans:         number of output channels
atten:            overall attenuation of the output
position:         centre of output sound-image (from 1 to outchans)
spread:           spatial-spread of texture events (1 - outchans)
seed:             same seed-no: same output on rerun(dflt 0: differs each time)
-w:               always play whole input-sound (ignoring duration values).
-c:               Choose files cyclically in listed order (ignore 'sndfirst','last').
-p:               Random permute each cycle (only when -c flag set).
-f:               Fixes positions around space in order of files in command list.
                  in this case, "spread" is degree of randomisation of these positions
                  and values can range from 0 to 1 (values above 1 will be truncated)
Unknown option '%s'

Insufficient parameters on command line.
```

### TRANSIT DOPLFILT, DOPPLER, FILTERED, LIST, SEQUENCE, SIMPLE

Source: `dev/new/transit.c`

```text
CREATE MOTION CROSSING AN 8-CHANNEL RING

USAGE: transit NAME mode infile(s) outfile parameters: 

where NAME can be any one of

simple    filtered    doppler    doplfilt    sequence    list

Type 'transit simple' for more info on transit simple..ETC.

simpleUSAGE: transit simple 1-5 infile outfile
       focus dur steps max dec [-tthres -dlim -etlim -mmaxdur] [-l]

Place repetitions of a mono sound on tangent path to & from 8-channel array.
Lspkrs equidistant in a ring, numbered clockwise, Output is a mixfile.

MODES:
      1                2                3               4               5
   (glancing)      (edgewise)      (crossing)         (close)        (central)
->>---O->>      ->>--O---O->>           O             O   O             O
  O       O                    ->>--O-------O->>                    O       O
                  O         O                  ->>-O---------O->>
 O         O                       O         O                 ->>-O---------O->>
                  O         O                      O         O
  O       O                         O       O                       O       O
      O              O   O              O             O   O             O

FOCUS  Centre of motion. Integer for odd modes, 1.5 ; 2.5 etc for even modes.
DUR    Duration of motion from edge to centre (ONLY).
STEPS  Count of events from edge to centre (ONLY).
MAXA   (Modes 1-4) Maxangle from centreline reached( < 90).
MAXD   (Mode 5) Max distance from centre reached, where halfradius = 1.
DEC    Gain decrement (>0 <1) on passing from one event to the next.

To extend motion further (increasing duration and total number of events)....
gain decrement can be modofied with these 4 parameters ... 

THRESH Threshold (overall) gain at which gain decrement starts to increase.
LIM    Maximum level of gain decrement after this point (> DEC).
TLIM   Minimum (overall) gain at which event ends ( < THRESH).
MAXDUR Max duration motion edge-to-centre (in case TLIM never reached) ( >= DUR).

-l     Motion towards left of focal position (Default: motion towards right).
filteredUSAGE: transit filtered 1-5 infile1 infile2 outfile
       focus dur steps max dec fdec [-tthres -dlim -etlim -mmaxdur] [-l]

Place repetitions of a mono sound on tangent path to & from 8-channel array.
Lspkrs equidistant in a ring, numbered clockwise, Output is a mixfile.

Second sound is filtered version of first, suggesting greater distance.
Gradually mix in more of 2nd input sound, with greater distance from centre.

MODES:
      1                2                3               4               5
   (glancing)      (edgewise)      (crossing)         (close)        (central)
->>---O->>      ->>--O---O->>           O             O   O             O
  O       O                    ->>--O-------O->>                    O       O
                  O         O                  ->>-O---------O->>
 O         O                       O         O                 ->>-O---------O->>
                  O         O                      O         O
  O       O                         O       O                       O       O
      O              O   O              O             O   O             O

FOCUS  Centre of motion. Integer for odd modes, 1.5 ; 2.5 etc for even modes.
DUR    Duration of motion from edge to centre (ONLY).
STEPS  Count of events from edge to centre (ONLY).
MAXA   (Modes 1-4) Maxangle from centreline reached( < 90).
MAXD   (Mode 5) Max distance from centre reached, where halfradius = 1.
DEC    Gain decrement (>0 <1) on passing from one event to the next.
FDEC   Progressive mix-in of infile2 (range 0-1).

To extend motion further (increasing duration and total number of events)....
gain decrement can be modofied with these 4 parameters ... 

THRESH Threshold (overall) gain at which gain decrement starts to increase.
LIM    Maximum level of gain decrement after this point (> DEC).
TLIM   Minimum (overall) gain at which event ends ( < THRESH).
MAXDUR Max duration motion edge-to-centre (in case TLIM never reached) ( >= DUR).

-l     Motion towards left of focal position (Default: motion towards right).
dopplerUSAGE: transit doppler 1-5 infile1 infile2 [infile3 ....] outfile
       focus dur steps max dec [-tthres -dlim -etlim -mmaxdur] [-l]

Place repetitions of a mono sound on tangent path to & from 8-channel array.
Lspkrs equidistant in a ring, numbered clockwise, Output is a mixfile.

Second sound is pitch-shifted version of first, suggesting doppler shift.
Change to sound 2 after centre is passed.
(Possibly insert more sounds around motioncentre: suggest gradual doppler change
 NB order of sounds is aprroaching-sound, final-sound, intermediate-sounds.)

MODES:
      1                2                3               4               5
   (glancing)      (edgewise)      (crossing)         (close)        (central)
->>---O->>      ->>--O---O->>           O             O   O             O
  O       O                    ->>--O-------O->>                    O       O
                  O         O                  ->>-O---------O->>
 O         O                       O         O                 ->>-O---------O->>
                  O         O                      O         O
  O       O                         O       O                       O       O
      O              O   O              O             O   O             O

FOCUS  Centre of motion. Integer for odd modes, 1.5 ; 2.5 etc for even modes.
DUR    Duration of motion from edge to centre (ONLY).
STEPS  Count of events from edge to centre (ONLY).
MAXA   (Modes 1-4) Maxangle from centreline reached( < 90).
MAXD   (Mode 5) Max distance from centre reached, where halfradius = 1.
DEC    Gain decrement (>0 <1) on passing from one event to the next.

To extend motion further (increasing duration and total number of events)....
gain decrement can be modofied with these 4 parameters ... 

THRESH Threshold (overall) gain at which gain decrement starts to increase.
LIM    Maximum level of gain decrement after this point (> DEC).
TLIM   Minimum (overall) gain at which event ends ( < THRESH).
MAXDUR Max duration motion edge-to-centre (in case TLIM never reached) ( >= DUR).

-l     Motion towards left of focal position (Default: motion towards right).
doplfiltUSAGE: transit doplfilt 1-5 infil1 infil2 infil3 infil4 [infil5...] outfil
       focus dur steps max dec fdec [-tthres -dlim -etlim -mmaxdur] [-l]

Place repetitions of a mono sound on tangent path to & from 8-channel array.
Lspkrs equidistant in a ring, numbered clockwise, Output is a mixfile.

Second sound is filtered version of infile1, suggesting greater distance.
Gradually mix in more of 2nd input sound, with greater distance from centre.
Third sound is pitch-shifted version of first, suggesting doppler shift.
Switch to sound3 after centre is passed.
Fourth sound is filtered version of third, suggesting greater distance.
(Possibly insert more sounds around motioncentre: suggest gradual doppler change
 NB order of sounds is
 aprroaching-snd, same_snd filtered, final-sound, final-sound filtered,
 followed by any intermediate sounds at the doppler-shift centre.)

MODES:1                2                3               4               5
   (glancing)      (edgewise)      (crossing)         (close)        (central)
->>---O->>      ->>--O---O->>           O             O   O             O
  O       O                    ->>--O-------O->>                    O       O
                  O         O                  ->>-O---------O->>
 O         O                       O         O                 ->>-O---------O->>
                  O         O                      O         O
  O       O                         O       O                       O       O
      O              O   O              O             O   O             O

FOCUS  Centre of motion. Integer for odd modes, 1.5 ; 2.5 etc for even modes.
DUR    Duration of motion from edge to centre (ONLY).
STEPS  Count of events from edge to centre (ONLY).
MAXA   (Modes 1-4) Maxangle from centreline reached( < 90).
MAXD   (Mode 5) Max distance from centre reached, where halfradius = 1.
DEC    Gain decrement (>0 <1) on passing from one event to the next.

To extend motion further (increasing duration and total number of events)....
gain decrement can be modofied with these 4 parameters ... 

THRESH Threshold (overall) gain at which gain decrement starts to increase.
LIM    Maximum level of gain decrement after this point (> DEC).
TLIM   Minimum (overall) gain at which event ends ( < THRESH).
MAXDUR Max duration motion edge-to-centre (in case TLIM never reached) ( >= DUR).

-l     Motion towards left of focal position (Default: motion towards right).
sequenceUSAGE: transit sequence 1-5 infile infile2 infile3 [infile4 ....] outfile focus dur max dec [-l]

Position a sequence of (at least 3) mono sounds (an odd number of sounds)
on tangent path to & from 8-channel array.
Lspkrs equidistant in a ring, numbered clockwise, Output is a mixfile.

MODES:
      1                2                3               4               5
   (glancing)      (edgewise)      (crossing)         (close)        (central)
->>---O->>      ->>--O---O->>           O             O   O             O
  O       O                    ->>--O-------O->>                    O       O
                  O         O                  ->>-O---------O->>
 O         O                       O         O                 ->>-O---------O->>
                  O         O                      O         O
  O       O                         O       O                       O       O
      O              O   O              O             O   O             O

FOCUS  Centre of motion. Integer for odd modes, 1.5 ; 2.5 etc for even modes.
DUR    Duration of motion from edge to centre (ONLY).
MAXA   (Modes 1-4) Maxangle from centreline reached( < 90).
MAXD   (Mode 5) Max distance from centre reached, where halfradius = 1.
DEC    Gain decrement (>0 <1) on passing from one event to the next.

-l     Motion towards left of focal position (Default: motion towards right).
listUSAGE: transit list 1-5 intextfile outfile focus dur max dec [-l]

Position a sequence of (at least 3) mono sounds, listed in a textfile,
(there must be an odd number of sounds)
on tangent path to & from 8-channel array.
Lspkrs equidistant in a ring, numbered clockwise, Output is a mixfile.

MODES:
      1                2                3               4               5
   (glancing)      (edgewise)      (crossing)         (close)        (central)
->>---O->>      ->>--O---O->>           O             O   O             O
  O       O                    ->>--O-------O->>                    O       O
                  O         O                  ->>-O---------O->>
 O         O                       O         O                 ->>-O---------O->>
                  O         O                      O         O
  O       O                         O       O                       O       O
      O              O   O              O             O   O             O

FOCUS  Centre of motion. Integer for odd modes, 1.5 ; 2.5 etc for even modes.
DUR    Duration of motion from edge to centre (ONLY).
MAXA   (Modes 1-4) Maxangle from centreline reached( < 90).
MAXD   (Mode 5) Max distance from centre reached, where halfradius = 1.
DEC    Gain decrement (>0 <1) on passing from one event to the next.

-l     Motion towards left of focal position (Default: motion towards right).
Unknown option '%s'

Insufficient parameters on command line.
```


## M-C TOOLKIT

### ABFPAN

Source: `dev/externals/mctools/abfpan.cpp`

```text
CDP MCTOOLS V1.5.3 (c) RWD,CDP 2009,2010,2013
ABFPAN:  apply fixed or orbiting 1st-order B-Format pan to infile
usage : abfpan [-b][-x][-oN] infile outfile startpos endpos
    infile:   input soundfile, must be mono
    startpos: 0.0 <= startpos <= 1.0 (0.0 and 1.0 = Centre Front)
    endpos:   endpos < 0.0 gives anticlockwise rotation,
                endpos > 0.0 gives clockwise rotation.
                Units give number of revolutions, fraction gives final position
                Set endpos = startpos for fixed pan
    -b:       write output as horizontal Ambisonic B-format (.amb),
                (i.e. bypass B-Format decoding).
    -x:       write (WAVE_EX) format file (.wav). 
                Default: write standard m/c soundfile (WAVE,AIFF).
                NB: -b overrides -x - no meaning in using both.
    -oN:      number of B-Format output channels: N = 3 or 4 only.
                Default: write 4-ch file.
    See also ABFPAN2 for 2nd order version with fixed height.
```

### ABFPAN2

Source: `dev/externals/mctools/abfpan2.cpp`

```text
CDP MCTOOLS V1.0.1 beta (c) RWD,CDP 2010

ABFPAN2:  apply fixed or orbiting 2nd-order B-Format pan to infile
usage : abfpan2 [-gGAIN][-w] [-p[DEG]] infile outfile startpos endpos
    infile : mono source.
    outfile: 2nd order B-format output.
        0.0 <= startpos <= 1.0 (0.0 and 1.0 = Centre Front).
    endpos : endpos < 0.0 gives anticlockwise rotation,
            endpos > 0.0 gives clockwise rotation.
            Units give number of revolutions, fraction gives final position
            Set endpos = startpos for fixed pan
    -gGAIN : scale infile amplitude by GAIN (GAIN > 0).
    -w     : Write standard soundfile (wave, aiff)
            Default: WAVEX B-Format; use .amb extension.
    -p[DEG]: write full 9-channel (periphonic) B-Format file.
        Default: write 5-channel (2nd-order horizontal) file.
        DEG:  optional fixed height argument (degrees).
             Range = -180  to +180,
             where  -90 = nadir, +90 = zenith (directly above).
             Default: DEG=0;  height channels (Z,R,S,T)  will be empty.
    NB: this program does not create a decoded output.
    Use FMDCODE to decode to choice of speaker layouts.
```

### CHANNELX

Source: `dev/externals/mctools/channel.c`

```text
CDP MCTOOLS: CHANNELX V1.6 (c) RWD, CDP 2010
Extract all channels from m/c file
usage: channelx [-oBASENAME] infile chan_no [chan_no...]

usage:  channelx [-oBASENAME] infile  -oBASENAME = base name (with extension) of outfiles (appended *_cN for ch N)
(NB: Channels of WAVE-EX files are written as standard soundfiles)
```

### CHORDER

Source: `dev/externals/mctools/chorder.c`

```text
CDP MCTOOLS: CHORDER V1.2 (c) RWD,CDP 2009,2010
Reorder soundfile channels.
Usage:  chorder infile outfile orderstring
  orderstring = any combination of characters a-z inclusive.
  Infile channels are mapped in order as a=1,b=2...z=26
  (For example: channels in a 4-channel file are represented by the
    characters abcd; any other character is an error).
  Characters must be lower case, and may be used more than once.
  Duplicate characters duplicate the corresponding input channel.
  The zero character (0) may be used to set a silent channel.
  A maximum of 26 channels is supported for both input and output.
  NB: infile (WAVEX) speaker positions are discarded.
  The .amb extension is supported for the outfile.
```

### CHXFORMAT

Source: `dev/externals/mctools/chxformat.c`

```text
CDP MCTOOLS: CHXFORMAT v1.0.1beta (c) RWD,CDP 2009
change GUID and/or speaker mask in WAVEX header of infile.
usage: chxformat [-m | [[-t] [-gGUID] [-sMASK]] filename
 -gGUID : change GUID type between PCM and AMB.
          Plain WAVEX: GUID = 1
          AMB:         GUID = 2
 -sMASK : change speaker position mask.
          MASK = 0:  unset channel mask
             else set to MASK
          MASK may be given in decimal or hex (prefix '0x').
 -m     : (not in combination with other options)
 NOTE: speaker positions are only supported for WAVEX PCM files.
       If GUID is set to 2, the -s option should not be used. Any existing
       speaker positions will be set to zero.
 Type chxformat -m to see list of WAVEX mask values.
 -t     : Test only: do not modify file.
  If only infile given, program prints current GUID type and speaker mask.
  In test mode, program checks file, prints current channel mask as binary,
   and new mask in binary, if -s option set.
  Otherwise: program modifies infile ("destructively") - use with care!
```

### FMDCODE

Source: `dev/externals/mctools/fmdcode.c`

```text
usage: fmdcode [-x][-w] infile outfile layout
       -w    :   write plain WAVE outfile format
                (.wav default - use generic wavex format).
       -x    : write std WAVEX speaker positions to header
               (applies to compatible layouts only; requires .wav extension).
   layout    : one of the choices below.
       Output channel order is anticlockwise from centre front
            except where indicated.
   Layouts indicated with * are compatible with WAVEX speaker position order. 
   Available speaker layouts:
   1    :  *  mono (= W signal only)
   2    :  *  stereo (quasi mid/side, = W +- Y)
   3    :     square
   4    :  *  quad FL,FR,RL,RR order
   5    :     pentagon
   6    :  *  5.0 surround (WAVEX order)
   7    :  *  5.1 surround (WAVEX order, silent LFE)
   8    :     hexagon
   9    :     octagon 1 (front pair, 45deg)
   10   :     octagon 2 (front centre speaker)
   11   :     cube (as 3, low-high interleaved. Csound-compatible.)
   12   :  *  cube (as 4, low quad followed by high quad).
 NOTE: no shelf filters or NF compensation used.
```

### INTERLX

Source: `dev/externals/mctools/interlx.c`

```text
CDP MCTOOLS: INTERLX v2.1.0 (c) RWD,CDP 2009,2013
Interleave mono or stereo files into a multi-channel file
Usage: interlx [-tN] outfile infile1 infile2 [infile3...]
       Up to %d files may be interleaved.
       Output format is taken from infile1.
       Files must match sample rate and number of channels,
          but can have different sample types.
       To create a silent channel, for infile2 onwards,
          use 0 (zero) as filename. Infile1 must be a soundfile.
       NB: Speaker-positions in WAVE_EX infiles are ignored
       Note that the same infile can be listed multiple times,
          for example, to write a mono file as stereo, quad, etc.
       The .amb B-Format extension is supported: 
          the program warns if channel count is anomalous.
       recognised Bformat channel counts: 3,4,5,6,7,8,9,11,16.
   -tN  : write outfile format as type N
    Available formats:
    0   : (default) standard soundfile (.wav, .aif, .afc, .aifc)
    1   : generic WAVE_EX (no speaker assignments)
    2   : WAVE_EX mono/stereo/quad(LF,RF,LR,RR)   - total chans must match.
    3   : WAVE_EX quad surround (L,C,R,S)         - total chans must be 4.
    4   : WAVE_EX 5.1 format surround             - total chans must be 6.
    5   : WAVE_EX Ambisonic B-format (W,X,Y,Z...) - extension .amb recommended.
    6   : WAVE_EX 5.0 surround                    - total chans must be 5.
    7   : WAVE_EX 7.1 Surround                    - total chans must be 8.
    8   : WAVE_EX Cube Surround                   - total chans must be 8.
    9   : WAVE_EX 6.1 surround (new in v 2.1.0)   - total chans must be 7.
          in all cases: outfile has sample format of infile1
          NB: types 1 to %d are for WAV format only
```

### NJOIN

Source: `dev/externals/mctools/njoin.c`

```text
CDP MCTOOLS: NJOIN v1.1.1 (c) RWD,CDP 2006,2010,2013,2021
concatenate multiple files into a single file
Usage: njoin [-sSECS | -SSECS][-cCUEFILE][-x] filelist.txt [outfile] 
       filelist.txt: text file containing list of sfiles
                     in order. One file per line. 
                     Channel spec (if present) must be the same,
                     but files with no spec assumed compatible.
       -cCUEFILE   : if outfile used, generate cue textfile as CUEFILE.
       -sSECS      : separate files with silence of SECS seconds
       -SSECS      : as above, but no silence before first file.
                     Default: files are joined with no gap.
      -x           : strict: allow only CD-compatible files:
                     Must use sr=44100, minimum duration 4 secs.
       NB: Files must match sample rate and number of channels,
        but can have different sample types.
       Output sample format taken from file with highest precision.
       If no outfile given: program scans files and prints report.
       Unix systems:  ~/ notation for home dir supported for file paths.
```

### NMIX

Source: `dev/externals/mctools/nmix.c`

```text
CDP MCTOOLS: NMIX V2.0.1 (c) RWD,CDP 1999,2009
mix two multi-channel files
usage:
nmix [-d][-f][-oOFFSET] infile1 infile2 outfile
     -d      : apply TPDF dither (16bit format output only).
     -f      : set output sample type to floats.
                Default: outfile type is that of infile 1
     -oOFFSET:  start infile2 at OFFSET seconds.
Files must have the same channel count.
WAVE-EX files must have the same speaker layout
```

### RMSINFO

Source: `dev/externals/mctools/rmsinfo.cpp`

```text
CDP MCTOOLS: RMSINFO v1.0.1 (c) RWD, CDP 2009
Scans infile and reports rms and average loudness (power) of infile,
 relative to digital peak (0dBFS)
Usage: rmsinfo [-n] infile [startpos [endpos]]
Standard output shows:
     RMS level
     Average level
     DC level (bipolar average)
-n : Include equivalent 0dBFS-normalised RMS and AVG levels.
Optional arguments:
startpos  :  start file scan from <startpos> seconds.
endpos    :  finish file scan at <endpos> seconds.
To stop a scan early, use CTRL-C.
Program will report levels up to that point.
```

### SFPROPS

Source: `dev/externals/mctools/sfprops.c`

```text
CDP MCTOOLS: SFPROPS v2.2.1 (c) RWD,CDP,1999,2009,2010,2013,2023
Display soundfile details, with WAVE-EX speaker positions

	usage: sfprops [-c | -d | -r] infile
	flag options for single data report
	-c: print number of channels in file
	-d: print duration (secs) of file
	-r: print sample rate of file
```

