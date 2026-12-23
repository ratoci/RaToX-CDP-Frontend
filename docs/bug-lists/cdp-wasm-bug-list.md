# cdp-wasm bug list for Oliver Larkin

Dec 23, 2026

We found one confirmed fault that belongs to cdp-wasm itself, and three SYNFILT faults that remain after the fork’s fix. Tested with npm cdp-wasm 0.7.0 and 0.8.1, against a native Linux build of ComposersDesktop/CDP8 at 28bc42c. SYNFILT was compared in 0.8.1 only, because 0.7.0 does not contain it.

“Ref” numbers are our own fault numbers.

## Confirmed: some text output files come out empty

Programs that leave their output file open rely on process exit to write the last buffer. In cdp-wasm the file is read before that happens, so it has 0 bytes. The exit code is still 0.

| Command | Native result | cdp-wasm 0.7.0 and 0.8.1 |
| --- | --- | --- |
| `getcol in.txt out.txt 1` | 3 lines | 0 bytes |
| `columns in.txt out.txt -a2` | 3 lines | 0 bytes |
| `vectors a.txt b.txt out.txt -a` | full result | 0 bytes |
| `housekeep sort 1 list.txt` | `list.mot` with the file names | `list.mot`, 0 bytes |

- **Cause:** `scripts/build-wasm.sh` links with `EXIT_RUNTIME=0`. `_exec` in `src/index.js` calls `Module.callMain(argv)` and then `Module.FS.readFile(path)`, with no flush in between.
- **Proposed fix (not tested):** call `fflush(NULL)` after `callMain` and before the outputs are read, or build with `EXIT_RUNTIME=1`. This would cover every program that leaves a file open.
- **Ref:** SYSUTILS-001, HOUSEKEEP-SORT-002.

## Confirmed: three SYNFILT faults remain after the fix

These come from the original CDP code, not from the fork’s changes. They are present in native CDP8 and in cdp-wasm 0.8.1. Line numbers refer to `dev/science/synfilt.c` in the fork at fc20fa4.

| Ref | What happens | Cause | Proposed fix (not tested) |
| --- | --- | --- | --- |
| SYNFILT-002 | “EXPLODING TAIL” is printed whenever the program reaches tail handling, also when the tail is normal. | The message at line 1632 is printed without testing the tail level. | Print it only when the measured tail exceeds the limit. |
| SYNFILT-003 | A Q breakpoint file has no audible curve: the whole output uses the last Q value. | The Q table is read during the level passes (lines 1850–1863) and not rewound before the final pass. | Reset `brkptr`, `lastind` and `lastval` for Q before each pass, as at lines 1275–1277. |
| SYNFILT-004 | The rolloff setting does almost nothing. | dB is converted to gain twice, at lines 1067 and 1220. | Remove one of the two conversions. |

**Test for SYNFILT-003.** `synfilt synfilt 1 o.wav p.txt 44100 1 q.txt 1 0 1`, with `0 60 / 8 60` in p.txt and `0 2 / 4 2 / 8 200` in q.txt. Q should be 2 for the first 4 s. After level matching, that part differs from a render with fixed Q 200 by only −68 dB. It differs from fixed Q 2 by −0.2 dB, so it is a different signal.

**Test for SYNFILT-004.** `synfilt synfilt 1 o.wav p.txt 44100 1 100 4 -96 1`, with `0 48 / 5 48` in p.txt. The four harmonics measure 27.2, 27.4, 27.8 and 26.4 dB (relative values). With −96 dB per harmonic, only the first should be audible.

## Request: a way to set CDP\_MEMORY\_BBSIZE

`filter iterated` fails on longer sources with “Failed to read all of source file”. A 3 s mono file at 44.1 kHz is enough. The fault is in CDP and also occurs natively.

Natively, the environment variable `CDP_MEMORY_BBSIZE=20480` avoids it. In cdp-wasm the variable cannot be set through the public API: `run()` has no option for it and the Emscripten `ENV` object is not exported. An `env` option on `run()` would solve this. Ref: ITERATED-001.

## CDP faults that show differently in WebAssembly

The cause of each is in the CDP source. They are listed here because the symptom in cdp-wasm can mislead. All were run natively and in 0.8.1.

| Command | Native | cdp-wasm 0.8.1 | Ref |
| --- | --- | --- | --- |
| `specfnu` modes 21 and 22 | Aborts with “double free” | Traps with “null function or function signature mismatch”. The text file is complete. | SPECFNU-001 |
| `pvoc extract` to default 16-bit output | Division by zero | “attempted to write unknown sample format” | PVOC-002 |
| `fturanal anal 2` | Segmentation fault | Trap | FTURANAL-001 |
| `pulser synth 1` with a fixed spectrum | Segmentation fault | Divide by zero | PULSERSYNTH-001 |
| `spin stereo 1` with rate 0 | Never ends | Finishes: the fork’s fix works | (none) |
| `submix merge`, mono first and 3 channels second | Error message | Writes a wrong 2-channel file | SUBMIX-001 |
| `psow` and `tweet` cases that read outside memory | Crash or different length | Finishes with a different length | PSOW-011, PSOW-024 |

The other faults we found also give the same or an equivalent result natively. They are in a separate list for the CDP project.

## Not confirmed

These were seen in cdp-wasm 0.7.0 and have not been repeated natively or in 0.8.1. They are probably CDP faults.

- `spectrum` types 1–5 without a peak-width file stop with “memory access out of bounds”. The table that is read was never loaded (`spectrum.c`, lines 2788–2797). Ref: SPECTRUM-006.
- `strange glis 3` can trap during a downward glissando. Ref: STRANGE-005.
- `blur drunk` can stop with “sndseekEx() failed” on .pvx input. It depends on the random walk and we could not repeat it on demand. Ref: BLUR-003.
