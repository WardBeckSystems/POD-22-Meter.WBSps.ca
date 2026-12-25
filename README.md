# POD-22-Meter.WBSps.ca

<!-- made:top -->
| Module | What it does | Live module | Archive document | Core code |
|---|---|---|---|---|
| **POD-22 Stereo Loudness Bar** | LEFT AND RIGHT ON A ROW OF LAMPS | [#loudness](https://xtm.wbsps.ca/#loudness) | [POD22](https://github.com/WardBeckSystems/PRODUCTS.PODS/tree/main/POD22) | [web/pod22](https://github.com/WardBeckSystems/POD-22-Meter.WBSps.ca/tree/main/web/pod22) |
| **AMS-81 5.1 Strip** | SIX CHANNELS IN THREE PAIRS | [#loudness](https://xtm.wbsps.ca/#loudness) | new; from [AMS8-1](https://github.com/WardBeckSystems/PRODUCTS.AMS/tree/main/AMS8-1) | [web](https://github.com/WardBeckSystems/POD-22-Meter.WBSps.ca/tree/main/web) |
<!-- /made:top -->

The **POD-22** of the Ward-Beck XTM: the long LED meter under the dials, both channels, every segment a lamp from
INFINITE SILENCE through the VU RANGE and PEAK RANGE to the DISTORTION RANGE (PK), its peak hold and decay; and its
small form, the **micro POD-22** (the AMS-81's vertical VU, the transmitters' and receivers' bars, the 5.1 pods).

## Front

<!-- made:front -->
<img src="docs/front.png" alt="The front of the POD-22 Stereo Loudness Bar" width="560">
<img src="docs/front-ams-81-5-1-strip.png" alt="The front of the AMS-81 5.1 Strip" width="560">
<!-- /made:front -->

## In its bucket

<!-- made:bucket -->
<img src="docs/bucket.png" alt="The meters of the XTM, above its buckets" width="100%">
<!-- /made:bucket -->

## Its board

<!-- made:board -->
Hold the end of the scale, at PK, for 0.6 s: the board opens.

<img src="docs/pcb.png" alt="The board: IN, GUIDE, CIRCUIT, SETTINGS, OUT" width="100%">
<!-- /made:board -->

## How to use

<!-- made:use -->
Open the XTM at [#loudness](https://xtm.wbsps.ca/#loudness).

**POD-22 Stereo Loudness Bar**

1. HOLD input key 1 to open the list.
2. PICK a source with music.
3. WATCH VU RANGE light at a normal level.
4. WATCH PEAK RANGE light on loud parts.
5. WATCH DISTORTION RANGE. Light there means too loud.

**AMS-81 5.1 Strip**

1. HOLD input key 1 to open the list.
2. PICK a 5.1 flow in the list.
3. WATCH L and R on the first pair.
4. WATCH C and LFE on the second pair.
5. WATCH Ls and Rs on the last pair.
<!-- /made:use -->

The steps are in [module.json](module.json). The POD-22 has no module of its own: it is the row
of lamps below the dials. Read it from left to right:

| Words below the lamps | Meaning |
|---|---|
| INFINITE SILENCE | No sound, or almost none |
| VU RANGE | The normal level of speech and music |
| PEAK RANGE | Loud parts |
| DISTORTION RANGE, PK | Too loud: turn the source down |

Its settings are in SETTINGS → METERS → BAR: the scale, the colours, the peak hold (BS1) and the fall (BS0).

## Ins and outs

<!-- made:io -->
In: audio; out: nothing.

It runs in the page of the XTM: no engine in the Audio Tap, so no MXL flow of its own.
<!-- /made:io -->

## API

The POD-22 has no Tap code of its own. The levels come from the browser's meter engine or from the Tap's
`/api/mxl/rings` (through the XTM's meter telemetry).

## Hooks and handles

<!-- made:hooks -->
### Face

<details>
<summary>34 exports</summary>

| Export | File | What it is |
|---|---|---|
| `pairFrame(levels, left, right)` | [web/pair-frame.ts](web/pair-frame.ts) | Gives the frame of one stereo pair (channels `left` and `right`): the RMS sets the bar (0 VU (Volume Unit) = −18 decibels full scale), the peak sets the hold … |
| `emptyLitMap(lowestPosition, highestPosition)` | [web/pod22/ballistics.ts](web/pod22/ballistics.ts) | Gives a map with all segments off. |
| `frameSeconds(now, lastTime)` | [web/pod22/ballistics.ts](web/pod22/ballistics.ts) | Gives the seconds since lastTime, kept in 1 … 100 milliseconds. |
| `const DECAY_DECIBELS_PER_SECOND` | [web/pod22/ballistics.ts](web/pod22/ballistics.ts) | The release rate of each decay type, in decibels a second. |
| `computeLit(state, levels, powered, seconds)` | [web/pod22/ballistics.ts](web/pod22/ballistics.ts) | Gives the segments that are lit in this frame, and moves the runtime state forward. |
| `const LED_OFF_FILL` | [web/pod22/colors.ts](web/pod22/colors.ts) | The fill of an unlit segment. |
| `const colorTheme` | [web/pod22/colors.ts](web/pod22/colors.ts) | Gives 'mxl' or '': the colour set that segmentColor and scaleNumberColor give now. |
| `segmentColor(position, highestPosition)` | [web/pod22/colors.ts](web/pod22/colors.ts) | Gives the lit colour of segment `position` in the active theme. |
| `scaleNumberColor(position, highestPosition)` | [web/pod22/colors.ts](web/pod22/colors.ts) | Gives the colour of the scale numeral at `position` in the active theme. |
| `bindPod22Dom(container, cache, lowestPosition, highestPosition)` | [web/pod22/dom.ts](web/pod22/dom.ts) | Finds the LED and core elements of each segment in the container, and clears the last lit state. |
| `applyLit(cache, lit, lowestPosition, highestPosition, colorOf)` | [web/pod22/dom.ts](web/pod22/dom.ts) | Changes the attributes of only the segments whose lit state changed (no teardown). |
| `const POD22_WIDTH` | [web/pod22/positions.ts](web/pod22/positions.ts) | The width of the SVG canvas. |
| `const POD22_HEIGHT` | [web/pod22/positions.ts](web/pod22/positions.ts) | The height of the SVG canvas. |
| `const SEGMENT_WIDTH` | [web/pod22/positions.ts](web/pod22/positions.ts) | The size of a vertical bargraph slot: 32 wide × 54 high, with a 46 pixel pitch. |
| `const SEGMENT_HEIGHT` | [web/pod22/positions.ts](web/pod22/positions.ts) | The slot height. |
| `const SEGMENT_PITCH` | [web/pod22/positions.ts](web/pod22/positions.ts) | The segment pitch. |
| `const ROW_CENTRES` | [web/pod22/positions.ts](web/pod22/positions.ts) | The vertical centre of each LED row: 0 = left channel, 1 = right channel. |
| `segmentCentre(position)` | [web/pod22/positions.ts](web/pod22/positions.ts) | Gives the centre of segment `position` across the canvas (position 25 is 0 VU (Volume Unit) at the canvas centre). |
| `const EXTENDED_RANGE_HEADERS` | [web/pod22/range-headers.ts](web/pod22/range-headers.ts) | The legends of the extended range: INFINITE SILENCE / the VU (Volume Unit) RANGE / PEAK RANGE / DISTORTION RANGE. |
| `const STANDARD_RANGE_HEADERS` | [web/pod22/range-headers.ts](web/pod22/range-headers.ts) | The legends of the standard range: VU RANGE / PEAK RANGE. |
| `const SCALE_STANDARD` | [web/pod22/scale.ts](web/pod22/scale.ts) | The labels of the standard range (PR … the peak lamp). |
| `const THRESHOLDS_STANDARD` | [web/pod22/scale.ts](web/pod22/scale.ts) | The decibel thresholds of the standard range (one for each label before the peak lamp). |
| `const SCALE_EXTENDED` | [web/pod22/scale.ts](web/pod22/scale.ts) | The labels of the extended range (−100 … the peak lamp). |
| `const THRESHOLDS_EXTENDED` | [web/pod22/scale.ts](web/pod22/scale.ts) | The decibel thresholds of the extended range. |
| `firstPosition(extended)` | [web/pod22/scale.ts](web/pod22/scale.ts) | Gives the first segment position of the range. |
| `lastPosition(extended)` | [web/pod22/scale.ts](web/pod22/scale.ts) | Gives the last segment position of the range (the peak overload LED). |
| `scaleFor(extended)` | [web/pod22/scale.ts](web/pod22/scale.ts) | Gives the labels of the range. |
| `thresholdsFor(extended)` | [web/pod22/scale.ts](web/pod22/scale.ts) | Gives the thresholds of the range. |
| `decibelsToSegmentIndex(decibels, extended, thresholds)` | [web/pod22/scale.ts](web/pod22/scale.ts) | Gives the highest segment index whose threshold the level reaches, or −1 (all off). |
| `buildPod22Shell(view)` | [web/pod22/svg-shell.ts](web/pod22/svg-shell.ts) | Gives the SVG of the POD-22 shell. |
| `class Pod22Micro` | [web/pod22-micro.ts](web/pod22-micro.ts) | A micro POD-22: a stereo pair or one bar, with the POD-22's runtime and a small shell. |
| `class Pod22Rack8` | [web/pod22-micro.ts](web/pod22-micro.ts) | Four micro POD-22s side by side for channels 1 … 8 (CH1 … CH8 on the legends; stereo spacing between the pairs), or one bar in each `[data-meter-ch]` slot of … |
| `class Pod22View` | [web/pod22-view.ts](web/pod22-view.ts) | The POD-22: its settings, its runtime state and its DOM cache. |
| `class Surround51` | [web/surround-pods.ts](web/surround-pods.ts) | The 5.1 strip in the POD-22's wrapper. |

</details>

`data-*` handles (the code looks for them): `data-bar-colors`, `data-h`, `data-meter-ch`, `data-rx`, `data-w`.
<!-- /made:hooks -->

## Build with it

<!-- made:build -->
The example [docs/example.ts](docs/example.ts):

```ts
// A meter of eight channels on a page
import { Pod22Rack8 } from '../web/pod22-micro';

const bars = new Pod22Rack8(document.querySelector<HTMLElement>('#bars')!, 8);
const levels = { peak: Array(8).fill(-12), rms: Array(8).fill(-18) }; // dBFS for each channel
const frame = () => { bars.render(levels); requestAnimationFrame(frame); }; // null = no signal
frame();
```

Build and test:

```sh
# the face, in the XTM
git clone --recurse-submodules https://github.com/WardBeckSystems/XTM.WBSps.ca && cd XTM.WBSps.ca
npm install && npx vite
```
<!-- /made:build -->

Build it with any TypeScript bundler, in the folder that holds this repo and the XTM's `src/`.

## Reuse it

<!-- made:reuse -->
- **As a face**: the XTM mounts this repo as `POD22.WBSps.ca/`. The face imports the parts that it shares (the module shell, the dot screens) from the `src/` of the XTM, so it runs inside the XTM or a page with that folder. The XTM uses it so (`src/app.ts`):

  ```ts
  import { Pod22View } from '../POD22.WBSps.ca/web/pod22-view';
  ```
- **Licence**: Apache 2.0 ([LICENSE](LICENSE), [NOTICE](NOTICE)). Keep the notices. Ward-Beck Systems is a trademark; the licence does not cover the name.
<!-- /made:reuse -->

- **One bar or many:** `Pod22Rack8` (N channels, in pairs), `Pod22Micro` (one pair or one bar), `Pod22View` (the long meter).
- **The numbers only:** `computeLit` in `web/pod22/ballistics.ts` gives the lit lamps of a frame.

Mounted in [XTM.WBSps.ca](https://github.com/WardBeckSystems/XTM.WBSps.ca) as `POD22.WBSps.ca/`. Other module repos
import the micro POD-22 through the XTM shell `src/meters/pod22.ts`.

## Test

<!-- made:test -->
The tests and the procedure by hand: [TEST.md](TEST.md). From the XTM's folder:

```sh
node tools/module-test.mjs POD22.WBSps.ca
```
<!-- /made:test -->

## Files

| File | Job |
|---|---|
| `web/pod22-view.ts` | The POD-22 (`Pod22View`): it builds the SVG one time, then sets the lamps in each frame |
| `web/pod22/scale.ts` | The segment labels and dB thresholds of the standard and extended ranges |
| `web/pod22/positions.ts` | The canvas size, the segment pitch and the row positions |
| `web/pod22/colors.ts` | The segment and numeral colours, and the MXL theme set |
| `web/pod22/svg-shell.ts` | The static SVG shell |
| `web/pod22/range-headers.ts` | The range legends below the rows |
| `web/pod22/ballistics.ts` | The level source, the decay filter (POD-22 rates: Type 2 = 24 dB in 3.0 s, Type 1 = 24 dB in 1.5 s), the peak hold (DIP switch BS1) and PK: the lit segments of a frame |
| `web/pod22/dom.ts` | Finds the segment elements and changes only the segments that change |
| `web/pod22-micro.ts` | The micro POD-22 (`Pod22Micro`, a stereo pair or one bar) and `Pod22Rack8` (eight channels, or a bar in each `[data-meter-ch]` slot) |
| `web/pair-frame.ts` | `pairFrame`: one meter frame for a stereo pair from the ring levels (`ChannelLevels`) |
| `web/surround-pods.ts` | The 5.1 strip (`Surround51`): three micro pairs, L R · C LFE · Ls Rs |
| `test/check-pod22-ballistics.mjs` | Checks that BS1 turns the hold dot on and off and that the decay rates are the POD-22 rates |
| `module.json` | The card of the meter: its model number, its archive module, its core code and its guide |
| `test/module-test.json` | The checks for `tools/module-test.mjs` (see [TEST.md](TEST.md)) |

## MIDI 2.0

The MIDI (Musical Instrument Digital Interface) 2.0 profile is a draft: [midi/README.md](midi/README.md) and
[midi/profile.json](midi/profile.json). `tools/midi2_profiles.py` writes these files. Do not edit them by hand.
The POD-22 has no Tap plugin, so it is not a MIDI 2.0 device.

## Install and deploy

The POD-22 has a face only. It needs no Tap build. This repository is the submodule `POD22.WBSps.ca` of the XTM
(Ward-Beck XTM console). Run `npm run build` in the XTM. The XTM maintainer publishes the site with `./deploy.sh`.

## Licence

Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
