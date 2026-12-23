# CDP Frontend RATOX · parameter and module reference

HOVER is the working reference for the toolbox. This report describes its implemented controls and the modules to extract when building ZIGZAG. Search for “MODULE MAP” near the top of Hover.html to find the maintainers’ index. “MODULE:” comments mark the relevant HTML, JavaScript and worker sections. The numbered curve types describe how an editor interacts with source audio.

## HOVER parameter map

| CLI argument | Module and representation | Link to the source or another control | Main code to inspect |
|---|---|---|---|
| infile | Source file, waveform/spectrogram, source transport | Mono WAV. Both views share source seconds. Playback uses its own scrub strip. A click in the display edits the Type 2 parameter at the output cursor. | parseWave, wave, spectralImage, marker, displayPlayhead |
| outfile | Rendered audio, waveform, player, download | The player and download share the same rendered WAV. Editing marks the previous render as stale. | output, emptyOutput, render and download handlers |
| loc | Type 2 curve · source point | X is output seconds; Y is source seconds. Source clicks and vertical graph edits write the same parameter. The marker shows its value while scrubbing. Replacing a source can scale all location values proportionally. | params, pointParameter, setPoint, marker, resolveSource |
| frq | Type 3 curve · source span | X is output seconds; Y is Hz. HOVER projects frequency onto the waveform as a nominal read width in source seconds. For stationary motion the width is approximately 1/(2 × frq), centred near loc and limited by file edges. Drift, splice overlap and random variation affect the actual traversal. | spanParameter, wave, spliceLimit |
| frqrand, locrand | Type 1 curves · ordinary numeric automation | X is output seconds; Y is a dimensionless amount from 0 to 1. Their editable values use the same curve machinery as Types 2 and 3. The engine applies the random draws. | params, setupAxis, setPoint, enginePoints |
| splice | Fixed numeric field · ms | Allowed interval 0–100 ms, further limited by sample rate, source length and highest active frequency. Show the usable maximum and offer an explicit correction. | spliceLimit, sync |
| dur | Duration field · seconds or beats plus BPM | The output ruler is independent of input length. On duration changes, preserve absolute breakpoint times or rescale all times, including suspended automation. | timing, commitDuration |

### What the three curve types share

A parameter has a stable ID, units, legal bounds, fixed value, mode, ordered time/value points, Y view and optional nonlinear distribution. Curves share grouping, dragging, numeric entry, deletion, time snapping, scale selection, sampling and import/export. **Type 1** needs only this numeric editor. **Type 2** adds a bidirectional source-point binding. **Type 3** adds a process-defined conversion to a displayed source interval. HOVER’s Type 3 binding visualizes the interval; dragging its edges is a possible future interaction.

The registry in the HTML identifies each curve type. The page still contains HOVER-specific source parsing, validation, breakpoint serialization and command assembly. For the second process, extract shared components as their second real caller appears.

### Other parameter and editor modules

| Control | Data contract | Example or planned use |
|---|---|---|
| Fixed number | Number, unit, legal bounds and any dependency on source or sibling values | HOVER splice; ZIGZAG splice and segment limits |
| Integer | Whole number with explicit zero/default semantics | ZIGZAG mode 1 seed |
| Choice | Stable option ID mapped to an enum, mode number or command form | HOVER interpolation; ZIGZAG random versus supplied times |
| Boolean | Explicit on/off state; bind to a CLI flag only if the process defines one | HOVER Snap is editor state. Optional CDP flags belong to process state. |
| Ordered list | Sequence with stable order, duplicate policy, insertion, deletion and reordering | ZIGZAG mode 2 list of source times. Preserve backward moves and revisits. Validate successive distances against splice. |
| File or auxiliary table | Accepted format, units, parser/serializer, virtual path | HOVER WAV and generated breakpoint tables; ZIGZAG timefile |
| Derived readout | Read-only value calculated from other parameters | Current source span, maximum usable splice, render table counts |

## Three different kinds of state

1. **Authored process state.** Preserve fixed values, dormant curves and control points beyond the visible duration. Keep the points the composer drew separate from the extra rows generated for CDP.
2. **Editor and rendering settings.** Store view ranges, graph grouping, scale references, ruler units, BPM, grid and sampling mode. Changing the view or moving the playback cursor is independent of the sound. Choosing a nonlinear distribution or changing nonlinear ramp sampling can alter the render.
3. **Audio results.** Preserve the source, rendered bytes, exact arguments, table files and engine messages as distinct objects. For a future patch, a kept take should identify the particular inputs and state that produced it.

## When HOVER reads the controls

HOVER reads the four active breakpoint tables at output time zero, rounds the nominal traversal to samples, then schedules the next lookup. In the loop it reads one traversal ahead. The breakpoint reader linearly interpolates the surrounding table entries at that particular output time. The algorithm reuses those control values while copying the forward and backward sections. A future location can affect the current turn because HOVER computes the forward/backward split using both the current and next start positions.

For sample rate R, actual scheduled traversal length N and splice length S in samples, the next lookup is (N − S)/R seconds later. Away from boundaries, with random variation off, N is approximately round(R/frq). With frequency randomisation on, the engine perturbs traversal length before scheduling. Length limits and source edges can also affect the timing. The number of rows in a text file does not set this clock.

**Verified case.** At 48 kHz, 10 Hz, a fixed source location, zero randomisation and a 2 ms splice, the first lookup after zero occurs at 98 ms. A table rising to 30 Hz at 50 ms and returning to 10 Hz by 90 ms produced the same audio samples as a flat 10 Hz table, separately on native CDP and cdp-wasm 0.7.0. Extending the 30 Hz value through 98 ms changed the audio in both builds.

**Granularity.** Use the grid for deliberate musical timing, or adaptive subdivision to approximate the numerical shape of a nonlinear ramp. Extra rows can improve the value interpolated *at* a lookup. They cannot force an extra lookup. A brief excursion can be missed altogether. For deterministic analysis, computing actual lookup times requires stepping forward from the start with the same rounding, overlap and limits as HOVER. A single fixed update rate would misrepresent the process.

Code references: [HOVER initialization and scheduling](https://github.com/ComposersDesktop/CDP8/blob/28bc42c72c1a7cb0fab933acd1c433be958a787b/dev/standalone/hover.c#L1167-L1259), [look-ahead and forward/backward split](https://github.com/ComposersDesktop/CDP8/blob/28bc42c72c1a7cb0fab933acd1c433be958a787b/dev/standalone/hover.c#L1292-L1332), [breakpoint interpolation](https://github.com/ComposersDesktop/CDP8/blob/28bc42c72c1a7cb0fab933acd1c433be958a787b/dev/cdp2k/tklib3.c#L554-L606), [WASM source fork](https://github.com/cdp-wasm-suite/CDP8/blob/integration/dev/standalone/hover.c). The native and WASM forks inspected had identical Git blob IDs for both source files.

## Theme readiness

The stylesheet has a partial palette in :root and forces a light colour scheme. Several control surfaces, the canvas grid, waveform, markers, spectrogram colours and four parameter traces use literal colours. A dark-mode implementation should centralize these under named colour roles shared by CSS and the canvas renderer. On a theme change, refresh trace colours, invalidate colour-dependent cached spectrogram images and repaint. Keep peak data, control points, presets, audio and the engine intact. Check the active and dimmed curves together in both themes. A theme is an application preference and need not travel with a process preset.

## Next process

For EXTEND ZIGZAG, reuse the file panels, transport, preset envelope and command log. For user-specified mode, prototype the ordered list first: clicking source positions 0.3, 1.8, 0.7 seconds means visiting them in that order. Output time follows from the route and splice behaviour. For random mode, use the source selection, duration, segment limits, splice and seed. See the [CDP ZIGZAG manual](https://www.composersdesktop.com/docs/html/cgroextd.htm#ZIGZAG).
