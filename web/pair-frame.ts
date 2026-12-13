/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * Makes one meter frame for a stereo pair from the channel levels that the TAP's rings report.
 *
 * Why: the micro POD-22s read the same frame as the POD-22. A ring of N channels must become that frame. Used by:
 * pod22-micro.ts (it re-exports it), surround-pods.ts and, through pod22-micro.ts, the XTM's styleguide and shell.
 */

import type { MeterFrameTelemetry } from '../../src/types/telemetry';

/** The levels of each channel in dBFS (peak and RMS), as the TAP's rings report them. */
export interface ChannelLevels { peak: number[]; rms: number[] }

/** Gives the frame of one stereo pair (channels a and b): the RMS sets the bar (0 VU = −18 dBFS), the peak sets the hold dot and PK. Why: a ring has N channels, a POD-22 two. */
export function pairFrame(lv: ChannelLevels | null, a: number, b: number): MeterFrameTelemetry {
  const r = (c: number) => (lv && Number.isFinite(lv.rms[c]) ? lv.rms[c]! : -120);
  const p = (c: number) => (lv && Number.isFinite(lv.peak[c]) ? lv.peak[c]! : -120);
  return {
    vu: [0, 0], ppm: [0, 0], vuDb: [r(a) + 18, r(b) + 18], ppmDb: [p(a) + 18, p(b) + 18],
    dbfs: [r(a), r(b), -120, -120], lufs: { m: -70, s: -70, i: -70, lra: 0 }, rmsDb: [r(a), r(b)],
    phaseCorrelation: 0, phaseLed: 0, peak: [p(a) >= -0.1, p(b) >= -0.1], hasAudio: !!lv,
  };
}
