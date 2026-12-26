# Test: POD-22

The POD-22 LED meter under the dials, and its micro form (the AMS-81, the transmitters' and receivers' bars, the 5.1
pods).

## Automated test

From a clone of this repository alone: `node test/run.mjs` (it fetches the shell that
[module-interface.json](module-interface.json) names and writes `test/results/`; the guide is "Test a module" in the XTM's
[docs/SDK.md](https://github.com/WardBeckSystems/XTM.WBSps.ca/blob/main/docs/SDK.md#test-a-module)).

Run this command in the XTM ([XTM.WBSps.ca](https://github.com/WardBeckSystems/XTM.WBSps.ca), where this repo is a
submodule):

```sh
node tools/module-test.mjs POD22.WBSps.ca
```

The command uses [test/module-test.json](test/module-test.json). It checks these items:

| Check | What it checks |
|---|---|
| [test/check-pod22-ballistics.mjs](test/check-pod22-ballistics.mjs) | `computeLit` with DIP switch BS1 off lights no hold dot above the bar; with BS1 on the dot stays. A fall of 24 dB takes 3.0 s with Type 2 and 1.5 s with Type 1 (BS0) |
| Links | Each link in the Markdown and HTML of this repo goes to a file that git tracks, and each `#anchor` to a heading |
| The XTM, headless, on ANALYZERS → LOUDNESS | `#pod22Stage .pod-section-silence`, `.pod-section-vu`, `.pod-section-peak`, `.pod-section-distortion`. No part goes out of its module. No script error |
| The XTM, headless, on TONES → ARPEGGIO | The 8 channel bars (`.p22m-pair`, 4 pairs) of its TRACKS module. No part goes out of its module. No script error |
| The Tap API (only when the Tap answers on :8467; GET only) | `/api/mxl/rings` gives 200 JSON with the listed keys |

Exit 0: each part passed or was skipped. A failure shows the reason below the summary table. The screenshot is in the
scratch folder.

`npx tsc --noEmit -p .` in the XTM checks the types.

## Test by hand

Start the Audio Tap (`http://localhost:8467`) and open the XTM.

1. Play programme. Make sure that the two channels come on from INFINITE SILENCE through the VU RANGE and the PEAK
   RANGE, and that overs light the DISTORTION RANGE (PK).
2. Play a short burst. Make sure that the peak hold stays and then decays. Untick PEAK HOLD (settings): make sure that
   no dot stays. Reload the page: make sure that PEAK HOLD keeps the saved setting.
3. Open INPUTS → RECEIVERS. Make sure that the micro POD-22 bars, in pairs (1 2 · 3 4), follow each channel.

Last test by hand: no record.

## Links

[.github/workflows/links.yml](.github/workflows/links.yml) checks each Markdown link on each push, on each pull request
and each week (two at a time; a 429 counts as a pass). To check the links to other sites, add `--external` to the
command above.
