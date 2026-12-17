# POD22.WBSps.ca

The **POD-22** of the Ward-Beck XTM: the long LED meter under the dials, both channels, every segment a lamp from
INFINITE SILENCE through the VU RANGE and PEAK RANGE to the DISTORTION RANGE (PK), its peak hold and decay; and its
small form, the **micro POD-22** (the AMS-81's vertical VU, the transmitters' and receivers' bars, the 5.1 pods).

## How to use

The steps are in [module.json](module.json). The POD-22 has no module of its own: it is the row
of lamps below the dials. Read it from left to right:

| Words below the lamps | Meaning |
|---|---|
| INFINITE SILENCE | No sound, or almost none |
| VU RANGE | The normal level of speech and music |
| PEAK RANGE | Loud parts |
| DISTORTION RANGE, PK | Too loud: turn the source down |

Its settings are in SETTINGS → METERS → BAR: the scale, the colours, the peak hold (BS1) and the fall (BS0).

## API

The POD-22 has no Tap code of its own. The levels come from the browser's meter engine or from the Tap's
`/api/mxl/rings` (through the XTM's meter telemetry).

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

## Build with it

A meter of eight channels on a page:

```ts
import { Pod22Rack8 } from './POD22.WBSps.ca/web/pod22-micro';

const bars = new Pod22Rack8(document.querySelector<HTMLElement>('#bars')!, 8);
const levels = { peak: Array(8).fill(-12), rms: Array(8).fill(-18) }; // dBFS for each channel
const frame = () => { bars.render(levels); requestAnimationFrame(frame); }; // null = no signal
frame();
```

Build it with any TypeScript bundler, in the folder that holds this repo and the XTM's `src/`.

## Reuse it

- **One bar or many:** `Pod22Rack8` (N channels, in pairs), `Pod22Micro` (one pair or one bar), `Pod22View` (the long meter).
- **The numbers only:** `computeLit` in `web/pod22/ballistics.ts` gives the lit lamps of a frame.

Mounted in [XTM.WBSps.ca](https://github.com/WardBeckSystems/XTM.WBSps.ca) as `POD22.WBSps.ca/`. Other module repos
import the micro POD-22 through the XTM shell `src/meters/pod22.ts`.

Test procedure and link check: [TEST.md](TEST.md).

## Licence

Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
