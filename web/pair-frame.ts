/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * Makes one meter frame for a stereo pair from the channel levels that the TAP's rings report.
 *
 * Why: the micro POD-22s read the same frame as the POD-22. A ring of any number of channels must become that frame.
 * Used by: pod22-micro.ts (it re-exports it), surround-pods.ts and, through pod22-micro.ts, the XTM (Ward-Beck XTM
 * console)'s styleguide and shell.
 */

import type { MeterFrameTelemetry } from '../../src/types/telemetry';

/** The levels of each channel in decibels full scale (peak and RMS (Root Mean Square)), as the TAP's rings report
 *  them. */
export interface ChannelLevels { peak: number[]; rms: number[] }

/** Gives the frame of one stereo pair (channels `left` and `right`): the RMS sets the bar (0 VU (Volume Unit) = −18
 *  decibels full scale), the peak sets the hold dot and the peak lamp. Why: a ring has any number of channels, a
 *  POD-22 two. */
export function pairFrame(levels: ChannelLevels | null, left: number, right: number): MeterFrameTelemetry {
  const rms = (channel: number) => (levels && Number.isFinite(levels.rms[channel]) ? levels.rms[channel]! : -120);
  const peak = (channel: number) => (levels && Number.isFinite(levels.peak[channel]) ? levels.peak[channel]! : -120);
  return {
    vu: [0, 0], ppm: [0, 0], vuDecibels: [rms(left) + 18, rms(right) + 18], ppmDecibels: [peak(left) + 18, peak(right) + 18],
    dbfs: [rms(left), rms(right), -120, -120], lufs: { momentary: -70, shortTerm: -70, integrated: -70, lra: 0 }, rmsDecibels: [rms(left), rms(right)],
    phaseCorrelation: 0, phaseLed: 0, peak: [peak(left) >= -0.1, peak(right) >= -0.1], hasAudio: !!levels,
  };
}
