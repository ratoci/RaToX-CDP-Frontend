# Passing files between pages: one common package (design draft)

Status: draft for the owner, 2026-12-22. Nothing here is built. Code facts were read on main `47c1e8a` and on the SUBMIX MIX fix (`11fe117`, branch `claude/project-thread-i0x5ak`).

## 1. The problem

Every page was built to work alone. The "Open in …" buttons were added later, one at a time, and there are now two separate mechanisms:

| Mechanism | Used by | Carries | Limits |
|---|---|---|---|
| `CDP.handoff` (`cdp-lib.js`), localStorage | 14 buttons on 9 definitions, listed in section 6 | one text; optionally one sound, as base64 | about 5 MB per site in the browser, and base64 makes a sound a third larger. One slot: a second hand-over overwrites the first |
| `handoverSend` / `receive` (`maquette.js`), IndexedDB | SUBMIX mixfile pages → SUBMIX MIX; MULTIMIX CREATE → NEWMIX MULTICHAN | one mixfile and its sounds, with their names | mixfiles only. Read once, so reloading the new page loses it |

The SUBMIX button failed because it used the first mechanism for a job that needed the second. Three other buttons still have the same fault today: the first page holds the sound, but the next page asks for it again.

- GRAIN FIND → GRAIN REPOSITION
- GRAIN GREV mode 6 → mode 7
- FTURANAL ANAL → FTURANAL SYNTH

The two GRAIN links also drop the grain-detection settings. If they differ on the next page, CDP finds different grains and the onset list no longer matches them.

**Rule this design enforces:** a page never asks again for something the previous page already had.

## 2. The package

One package is one hand-over. It is a plain JavaScript object:

```js
{
  format: 'cdp-package', version: 1,
  id: '1797897548000-k3f9x2ab', made: 1797897548000,
  from: {key: 'submixtimewarp', title: 'SUBMIX TIMEWARP', mode: 13},
  to:   {page: 'SubmixMix.html', key: 'submixmix', mode: null},

  files: [
    {id: 'f1', name: 'timewarp.mix',  type: 'mixfile', bytes: Uint8Array,
     refs: {'bell_low.wav': 'f2', 'voice.wav': 'f3'}},
    {id: 'f2', name: 'bell low.wav',  type: 'sound',   bytes: Uint8Array},
    {id: 'f3', name: 'voice.wav',     type: 'sound',   bytes: Uint8Array}
  ],
  inputs:   [{slot: 'mixfile', file: 'f1'}],
  settings: {},
  missing:  []
}
```

**`files`**: every file, once. `name` is the real file name the user knows. `bytes` is the exact file, never re-encoded. Text files are bytes too, so there is one rule for everything.

**`refs`**: which file refers to which. Some CDP files name other files inside their text (mixfiles, sound lists). `refs` maps each name *as written in the text* to a file in the package. This is needed because the two can differ: CDP refuses mixfile names with spaces, so `bell low.wav` is written `bell_low.wav`. The text is never changed on the way.

**`inputs`**: which file goes where on the next page. Slots are named by their role:

| Slot | Goes to |
|---|---|
| `source` | the Source player |
| `source2`, `source3` … | the further labelled sources, or the next places in a sound list |
| `/times.txt`, `/fofinf.txt` … | the editor that writes this datafile (the names the pages already use) |
| `mixfile` | the maquette; its sounds follow through `refs` |

**`settings`**: parameter values both pages must share, by parameter id, for example the grain-detection settings. Used only where a link declares it.

**`missing`**: names the first page did not have either, for example a mixfile sound that was never loaded. The next page lists only these.

**`type`**, a fixed list: `sound`, `ambisonic`, `analysis` (.ana, .pvx), `pitch` (.frq), `transposition` (.trn), `formants` (.for), `mixfile`, `mixfile-multichannel`, `breakpoints`, `times`, `soundlist`, `text` (any other datafile).

## 3. Sending and receiving

**Sending.** A page calls `CDP.package.send(page, package)`.

1. The new tab opens at once, inside the click, with the package id in its address: `GrainReposition.html?package=<id>`. Safari can block a tab that is opened after waiting for storage.
2. The package is written to IndexedDB under that id. Two hand-overs never overwrite each other.
3. If either step fails, the first page says so and offers the same files as a ZIP.

This is the method the SUBMIX MIX fix already uses, so its transport can be moved over rather than replaced.

**Receiving.** The shared page shell does this for every page, in a fixed order: mode, sounds, datafiles, settings. Sounds come first because several editors check their data against the source. Files pass through the same checks as files loaded by hand (mono only, matching sample rates, WAV analysed on spectral pages that support it).

The status line then says what arrived and from where: `From GRAIN FIND: voice.wav, grain-onsets.txt. Ready to render.` If something could not be used, it names the file and the reason. It never drops a file silently.

**Reloading.** The package stays in storage after it is read, so reloading the new page brings the files back as they were sent. Edits made after opening are lost, as they are today. Packages older than 24 hours are deleted at the next hand-over, and only the newest 10 are kept.

## 4. What was checked

In Chromium, one page stored a block of data and a second page read it, both from `localhost` and from a double-clicked file (the home edition):

| Check | Result |
|---|---|
| Blocks of 20, 100, 200 and 400 MB through IndexedDB | all arrived at full size; writing 400 MB took 0.8 s |
| Text through localStorage | 4 MB fits, 5 MB is refused |

Safari's published limit is about 60% of the disk per site ([WebKit](https://webkit.org/?p=14403)). With tracking prevention on, Safari may also delete a site's stored data after seven days without use ([MDN](https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). Neither matters for a hand-over lasting minutes, but the package store is not a place to keep work.

**Not checked:** Safari and Firefox, in particular the home edition opened by double-click. This has to be tested on the Mac during the build. If a browser refuses, the ZIP is the fallback.

## 5. Room for the later steps

The workflow frontend and declared inputs/outputs are not part of this work. The package leaves room for them in three ways:

- **Declared inputs and outputs** can use the same `type` and `slot` names, so "gives `times`, takes `sound` + `times`" is enough to know that two pages connect.
- **Recomputing a chain** needs to know how a file was made. A file may carry `madeBy: {key, mode, preset, inputs: ['f2']}`. The pages fill it in from the start; nothing reads it yet.
- **A shared place for files** can store the same file records and refer to them by id.

A page ignores fields it does not know. A change that older pages could not read raises `version`, and the page then says that it cannot open the package.

## 6. Links to move to the package

| From | To | Gains |
|---|---|---|
| GRAIN FIND | GRAIN REPOSITION | **the sound, the detection settings** |
| GRAIN GREV mode 6 | GRAIN GREV mode 7 | **the sound, the detection settings** |
| FTURANAL ANAL | FTURANAL SYNTH | **the sound** |
| FOFEX EXTRACT mode 1 | FOFEX CONSTRUCT | no 5 MB limit on the fofbank |
| SUBMIX mixfile pages | SUBMIX MIX | survives a reload |
| MULTIMIX CREATE | NEWMIX MULTICHAN | survives a reload |
| VFILTERS (2), FILTRAGE | VARIBANK | same content, common mechanism |
| SPACE mode 3 (3), SPACEFORM (3) | SPACE mode 1, SCALEDPAN, DSHIFT | same content, common mechanism |
| DSHIFT | SPEED mode 2 | same content, common mechanism |

VFILTERS, FILTRAGE, SPACEFORM and DSHIFT take no sound, so the next page still needs one: there it is a first load, not a repeated one. SPACE mode 3 works on a pan file; if a sound happens to be loaded there, it goes along.

## 7. Links that do not exist yet

In these cases a page writes a file that another page needs, and the user has to save it and load it by hand:

| From | To | Carries |
|---|---|---|
| TANGENT, TRANSIT pages that write a mixfile | NEWMIX MULTICHAN | multichannel mixfile + sounds under their real names |
| REPITCH GETPITCH | the REPITCH, PITCHINFO and PITCH pages that take a pitch file | pitch file, and the analysis file where it is needed |
| FORMANTS GET | FORMANTS PUT, FORMANTS SEE | formant file |
| ONEFORM GET | ONEFORM PUT, ONEFORM COMBINE | formant file |
| ABFPAN, ABFPAN2 | FMDCODE | ambisonic file |

GETPITCH has many possible targets, so it would get one "Open in …" menu instead of a row of buttons. This table comes from reading the page definitions; each pair must be confirmed when it is built.

## 8. Build order and tests

1. Add `CDP.package` (make, send, receive) to `cdp-lib.js`. `CDP.handoff.send` stays and builds a package internally, so no button breaks in between.
2. Move the links of section 6, starting with the three that lose the sound. The maquette uses `CDP.package` instead of its own store.
3. Test on the Mac in Safari, with the local server and with the home edition.
4. If approved, add the links of section 7.

`cdp-lib.js` is shared by the pages, so this needs a full test run. No command or rendered sound may change.

**One test for every link:** press the button, wait for the new tab, compare every file byte for byte, check that the page reports nothing missing, and render. Links whose first page has no sound load one before rendering. A link without this test is not merged. This test would have caught the SUBMIX MIX fault.

When built, the rule goes into `AGENTS.md`: every link between pages uses `CDP.package`, and a brief for a new link lists exactly which files it carries.

## 9. Decision for the owner

Build section 6 only, or sections 6 and 7 together? Recommended: **both, in two pull requests**, section 6 first. The links in section 7 remove the same kind of repeated loading, and the workflow frontend will need them.
