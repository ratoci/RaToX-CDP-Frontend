# Engines built for this project

Most pages run the side modules that ship in npm `cdp-wasm` 0.7.0, copied as base64 into `cdp-lib/engines/<program>.js`.
Three programs are in the CDP8 source but are not built by CDP8 and not installed with Release 8, so cdp-wasm
does not have them either:

| Program | Source | Why CDP8 does not build it |
|---|---|---|
| `logistic` | `dev/science/logistic.c` | A plain C program with no build line (LOGISTIC-001). |
| `extspeak` | `dev/standnew/extspeak.c` | Its build line in `dev/standnew/CMakeLists.txt` is commented out, “waiting for code fix from TW” (EXTSPEAK-001). |
| `distwarp` | `dev/standnew/distwarp.c` | Its build line in `dev/standnew/CMakeLists.txt` is commented out, marked “OUT?” (DISTORT-020). |

For these the page loads a side module compiled here from the CDP8 source. It loads into the unchanged cdp-wasm
0.7.0 core (`cdp-core.wasm`, built with `MAIN_MODULE=2`), in the same way as the npm side modules.

`synfilt.js` holds `synfilt.wasm` from npm cdp-wasm 0.8.0 unchanged (sha256 `4dc77604cad5133ef2ca373efa91bc921c4350083ff9aaed310ff3e5ba0c5dbb`), built from cdp-wasm-suite/CDP8 fc20fa4 with Oliver Larkin’s SYNFILT fixes. It loads into the 0.7.0 core: the 0.8.0 core differs only by the `is_dB` fix (e032f0f), which changes nothing for numeric data words, and a direct run with the 0.8.0 core gives byte-identical output. See `defs/synfilt-kernel.js`.

## Build

Sources: CDP8 commit `28bc42c` (ratoci/CDP8), and `scripts/cdp_core_stubs.c` from cdp-wasm commit `c2b53a2`
(ratoci/cdp-wasm). Compiler: Emscripten 6.0.2.

```
git clone https://github.com/emscripten-core/emsdk && cd emsdk && ./emsdk install 6.0.2 && ./emsdk activate 6.0.2 && source ./emsdk_env.sh
R=/path/to/CDP8; W=/path/to/cdp-wasm
CF="-Oz -fPIC -Wno-format -Wno-implicit-function-declaration -Dunix -Dlinux -D_X86_ -DENABLE_PVX -DFILE_AMB_SUPPORT -DCDP97 \
    -I $R/dev/include -I $R/dev/newinclude -I $R/include"
mkdir -p inc && ln -sf $R/dev/newinclude/osbind.h inc/Osbind.h      # logistic.c includes <Osbind.h>
emcc $CF -I inc -c $R/dev/science/logistic.c -o logistic.o
emcc $CF -c $R/dev/standnew/extspeak.c -o extspeak.o
emcc $CF -c $R/dev/standnew/distwarp.c -o distwarp.o
emcc $CF -c $W/scripts/cdp_core_stubs.c -o stubs.o
for p in logistic extspeak distwarp; do emcc $p.o stubs.o -Oz -fPIC -s SIDE_MODULE=1 -Wl,--allow-multiple-definition -o $p.wasm; done
```

Then write each file as a page engine script:

```
for p in logistic extspeak distwarp; do
  printf "window.CDP_ENGINE=window.CDP_ENGINE||{};\nCDP_ENGINE['%s.wasm']=\"%s\";\n" $p "$(base64 -w0 $p.wasm)" > library/cdp-lib/engines/$p.js
done
```

## PSOW measurement build (psowcuts)

`psowcuts.js` holds `psowcuts.wasm`, a build of `dev/standalone/psow.c` (CDP8 `28bc42c`) with `library/tools/psowcuts.patch`
applied. The patch adds one loop, compiled only with `-DPSOW_PRINT_CUTS`, that prints the cut list PSOW computes
(`INFO: CUT n`) after `chop_zero_signal_areas_into_compatible_units`, in the PSOW LOCATE path. The FOF map uses it as
the fast grain finder; renders use the unchanged npm `psow.wasm`. sha256 `28f7f1f78d5e2d0624dbedd3071695a7025d31caeefb52dd0de057b7c262079c`.

```
cd $R && patch -p1 < /path/to/library/tools/psowcuts.patch      # keeps the CRLF line endings of psow.c
emcc $CF -DPSOW_PRINT_CUTS -c $R/dev/standalone/psow.c -o psowcuts.o
emcc psowcuts.o stubs.o -Oz -fPIC -s SIDE_MODULE=1 -Wl,--allow-multiple-definition -o psowcuts.wasm
```

The PSOW pages also load `psow.js`, `pvoc.js`, `repitch.js` and `ptobrk.js`, the npm cdp-wasm 0.7.0 side modules unchanged.
Checks: `node library/tests/render.js PsowStretch` (and PsowDupl, PsowDelete, PsowStrtrans) renders in the page and runs
the same command directly. On `vox01.wav` the cut list of psowcuts was identical to the grain starts found by stepping
`psow locate`, and the predicted output lengths matched CDP's renders; the FOF map repeats the first comparison when
both finders have run.

## Checks

- `node library/tests/render.js Logistic`, `… Extspeak` and `… Distwarp` render in the page and run the same
  command directly in a copy of the cdp-wasm package with these engines added (`extraEngines` in the scenario file).
- The CDP core defines `drand48()` as `rand() / RAND_MAX` (`osbind.c`), so `srand(seed)` sets the sequence. A desktop
  build with the system `drand48` would give different random values for the same seed.
- When cdp-wasm adds one of these programs, replace the engine script with the npm side module and run the render tests again.
