# TEXTURE (and TEXMCHAN): design draft

Status: APPROVED by the owner 2026-12-21 (yes to all 4 questions in section 7). Nothing built yet. Thread "Design the TEXTURE interface".
Sources read: CDP8 `dev/texture/*.c` (usage texts in `ap_texture.c`, data reading in `texprepro.c`, scheduling in `texture2-5.c`), `dev/standalone/texmchan.c`, `newsfsys/osbind.c`. Engines `texture.wasm` and `texmchan.wasm` are in npm cdp-wasm 0.7.0.

## 0. Decisions so far (owner, 2026-12-21)

1. One shared editor for all textures, but it must give a good interaction for **every** texture type.
2. Pitch input: **MIDI roll only** in this phase. No read-only staff.
   Possible later: a chord staff with draggable noteheads in a vertical stack, no semitone snap, quarter-tone accidentals, other deviations as +/− cents beside the notehead.
3. A **rule diagram** is the main view for designing a texture. An "actual result" view is wanted if it is not too much work (see 5).
4. Stay on CDP. CDP has no process that chains several textures: CDP's way is one texture changing over time (curves, changing fields), or several renders combined in SUBMIX MIX (our maquette).

## 1. The 8 pages and what each one needs

| Page | CDP programs (variant switch on the page) | Onsets from | You write | Random |
|---|---|---|---|---|
| Simple | simple | density (packing + scatter) | nothing | pitch, level, length, sound |
| Grouped | grouped | density | nothing | groups |
| Motifs | motifs, motifsin | density | motifs | motif choice, pitch |
| Decorated | decorated, predecor, postdecor | a line, repeated every skiptime | the line | decorations |
| Ornate | ornate, preornate, postornate | a line, repeated | line + ornaments | ornament choice |
| Timed | timed | a rhythm, repeated every skiptime | the rhythm | pitch, level, length |
| Tgrouped | tgrouped | a rhythm, repeated | the rhythm | groups |
| Tmotifs | tmotifs, tmotifsin | a rhythm, repeated | rhythm + motifs | motif choice |

TEXMCHAN stays its own page in MULTICHANNEL (CDP family rule) but uses the same editor (section 4).

Shared by all: the 5 modes (none / one field / changing fields / one set / changing sets; motifsin and tmotifsin have no "none"), the input sounds with their assumed pitches, level / length / pitch ranges, atten, position, spread, seed, `-w`. Every parameter except outdur may be a curve.

Verified facts that shape the interface:
- One text data file ("notedata"): line 1 = assumed MIDI pitch of each input sound, then note lists `#N` + N lines `time sound pitch level length`, in this order: line or rhythm, then harmony chords, then motifs/ornaments.
- For Simple and Timed, CDP keeps only the **times** of the written rhythm; level, sound and length are chosen again from the ranges (`do_amp_instr_dur` overwrites them).
- With several motifs or ornaments, CDP picks them in a **random permutation** (each used once per cycle, then reshuffled; `doperm`).
- Pitches are read and kept as decimals (`float`), so quarter tones should work. To confirm by render.
- Seed: CDP's `drand48` is `rand()/RAND_MAX`; `-r` seed calls `srand(seed)`, no seed = clock. The same random generator was already ported for BROWNIAN (exact).

## 2. The page layout (same on all 8 pages)

```
+----------------------------------------------------------------------+
| Texture type variant: [Decorated | before | after]   Mode: [Field v] |
+----------------------------------------------------------------------+
| GEOMETRY DIAGRAM  (time across, pitch up; resizable, like the maquette)|
|  harmony guide lines . . . . . . . . . . . . . . . . . . . . . . . .  |
|  pitch band (min/max)  ==========\_______/=====================       |
|  line notes  [==]    [====]  [==]      repeat |->  [==]    [====]     |
|  decorations  :.:     .:.     :..              :.:      .:.          |
|  density strip  | | |  | | | |  |  | | |                             |
+----------------------------------------------------------------------+
| [Notes] [Harmony] [Sounds] [Curves]     <- editor tabs               |
|  Notes: polyphonic roll for line / rhythm / motifs / ornaments        |
|  Harmony: chord columns on a timeline, keyboard to toggle pitches    |
|  Sounds: input sounds, assumed pitch, play                           |
|  Curves: range bands and single curves (shared timepoint editor)     |
+----------------------------------------------------------------------+
| Data file text (view + paste) | Command line | Render | Result player |
+----------------------------------------------------------------------+
```

The diagram and every editor share one time axis (output seconds, 0 to outdur). The result player's cursor runs over the diagram.

## 3. The shared pieces

### 3.1 Geometry diagram (rule view)

Shows the rules, not guessed events. Layers, each switchable:
- **Harmony**: the field or set pitches as horizontal guide lines. A field repeats in every octave (fainter). Changing harmony shows each chord's lines from its time to the next chord.
- **Pitch band**: minpitch–maxpitch as a band over time. Its two edges can be dragged directly in the diagram (they are the same curves as in the Curves tab).
- **Density**: a strip of evenly spaced ticks at the packing interval, with a shaded jitter width showing scatter. Omit (Simple) thins the ticks.
- **Written material**: line or rhythm notes, drawn where they really fall, repeated every skiptime (the repeats drawn paler, the repeat period marked).
- **Group / decoration glyph**: at each onset (or line note) a small bracket shows the possible group: width = size × spacing range, height = group pitch range, a small wedge = loudness contour. Before / on / after placement is visible because the bracket sits left of, centred on or right of the note.
- **Motif stamps**: the outline of each motif at its possible pitch positions, ghost lengths for the stretch range (multlo–multhi).
- **Level**: optional thin lane below for mingain–maxgain as a band.

### 3.2 Notes editor (polyphonic roll)

One roll for every written list. Roll v5 gestures: click-drag draws a note, drag the head moves time and pitch, drag the end changes length. Added:
- **Chords**: Shift-click adds a note at the same time. Chords matter for lines (`-h` top note / `-e` all notes) and for harmony.
- **Snap**: semitone / quarter tone / off. Off-grid notes show "+23 c" beside them.
- **Harmony shown in the roll**: the field or set rows are highlighted, so motifs and lines are written against the harmony.
- **Level** as a bar under each note (velocity style). **Sound number** as note colour, set from a small palette.
- **Keyboard** on the left plays a reference tone on click.
- Each written list is a named item: "Line", "Rhythm", "Motif 1", "Motif 2", "Ornament 1"... chosen from a list beside the roll; add, duplicate, delete.
- Only the fields CDP uses are shown for each role. On Timed and Tgrouped the rhythm roll shows times and lengths only, on a single row (pitch is not used). Exact per-role fields to be checked per page when building.
- **MIDI file import** (.mid): pick a track, choose which list it fills.

### 3.3 Harmony editor

- Mode "one field / one set": one chord. A vertical piano keyboard aligned with the roll pitch axis: click keys to toggle. Field: the octave copies light up faded. Text entry also accepted: `60 64 67` or `C4 E4 G4 Bb4`.
- Mode "changing fields / sets": chord columns along the time axis. Click a column to edit it with the keyboard; drag it to move its time; duplicate it. The geometry diagram shows the result at once.

### 3.4 Sounds

Input bank (several sounds). For each: player, waveform, **assumed pitch** (MIDI, decimal allowed), played back at that pitch against the reference keyboard for checking. Sound range sndfirst–sndlast as a band over the list. Simple only: `-c` cyclic, `-p` permute. Detecting the pitch from the file (GETPITCH) is a later option.

### 3.5 Curves

The shared timepoint editor. Each min/max pair is **one range-band lane** (two curves forming a band): pitch, level, length, group size, group spacing, group pitch range, stretch. Single curves for packing, scatter, tgrid, phgrid, amprise, gpsprange, position, spread. GPSPACE, CONTOUR and CENTRING are choices with small pictograms.

## 4. Per page: the main interaction

- **Simple**: nothing to write. You shape the cloud in the diagram: drag the pitch band edges, set density and scatter, see harmony lines. Sounds tab for the bank and `-c`/`-p`.
- **Grouped**: Simple + the group glyph. Drag the glyph's handles to set group size, spacing and pitch range; pick the contour pictogram; `-d` fixed spacing, `-i` sounds vary inside groups.
- **Motifs**: write one or more motifs in the roll; the diagram stamps them across the pitch band. Variant switch: "first note on harmony" (motifs) / "every note on harmony" (motifsin).
- **Timed**: write a rhythm on one row (or tap it in on a key while a click plays, later option). It repeats every skiptime in the diagram; random pitch / level / length as in Simple.
- **Tgrouped**: Timed + group glyph.
- **Tmotifs**: rhythm + motifs. Variant switch tmotifs / tmotifsin.
- **Decorated**: write the line (chords allowed) in the roll. The group glyph hangs on every line note; variant switch on / before / after; CENTRING pictogram (centred, above, below...); `-h`, `-e`, `-k` (drop the line after decorating).
- **Ornate**: line + ornaments in the roll; each line note shows the ornament outline in the diagram; variant on / before / after; `-d`, `-i`, `-h`, `-e`.
- **TEXMCHAN**: Simple + output channel count + the shared speaker ring for position and spread (1..outchans); `-f` fixes one position per sound in file order, spread then randomises around them.

## 5. Actual-result view (later step)

Because the random generator is known and already ported (BROWNIAN), a JS copy of CDP's scheduling can draw the exact events for a given seed, as dots and bars on the same diagram. The texture code is about 8,000 lines of C in total; Simple and Timed use a small part of it. Plan: build the rule diagram first; then the exact view for Simple, checked against real renders; then the others one by one. Without a seed (seed 0 = clock) the exact view is off.

## 6. To verify when building

- Fractional MIDI pitches (quarter tones) accepted everywhere in notedata.
- Which note fields CDP uses for each role (line, rhythm, motif, ornament, harmony).
- Exact meaning of pre/post placement and of centring values 1-6 with harmony.
- Whether the seed gives identical output in cdp-wasm (true for BROWNIAN).

## 7. Questions for the owner

1. Layout: geometry diagram on top, editors in tabs below (Notes / Harmony / Sounds / Curves)?
2. Edit ranges directly in the diagram (drag band edges, glyph handles) as well as in the Curves tab?
3. Motifs, ornaments, lines and harmony as named items that can be saved and loaded across texture pages (a motif written on Motifs reused on Ornate)?
4. Build order: pilot **Simple + Decorated** (covers cloud, line roll, group glyph, harmony), then the other 6 and TEXMCHAN?

## 8. Owner decisions (2026-12-21)

Yes to all four: diagram on top with editor tabs below; ranges draggable in the diagram as well as in Curves; named motifs, ornaments, lines and harmony reusable across texture pages; pilot Simple + Decorated, then the other 6 and TEXMCHAN.
