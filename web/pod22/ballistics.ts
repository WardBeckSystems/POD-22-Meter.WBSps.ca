/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The POD-22 runtime for each frame: the selection of the level source, the ballistic decay filter, the peak-hold dot
 * and the peak clip lamp. It gives the map of the lit segments for one frame.
 *
 * Why: the decision of which lamps are on is separate from the DOM (Document Object Model). Used by: pod22-view.ts (and Pod22Micro).
 */

import type { MeterFrameTelemetry } from '../../../src/types/telemetry';

/** The lit segments of each row (0 = left, 1 = right), by position. */
export type LitMap = [Record<number, boolean>, Record<number, boolean>];

/** The runtime state that the view owns and that computeLit changes. */
export interface Pod22RuntimeState {
  readonly lowestPosition: number;
  readonly highestPosition: number;
  readonly SCALE: readonly string[];
  readonly extendedLed22: boolean;
  scaleMode: 'log' | 'vu' | 'peak' | 'tp';
  decayType: string;
  /** DIP switch BS1: true = the peak-hold dot shows; false = no dot (the hardware writes 255 to the hold registers). */
  readonly peakHold: boolean;
  smoothDecibels: [number, number];
  heldPeak: [number, number];
  holdTimer: [number, number];
  decibelsToSegmentIndex(decibels: number): number;
}

/** Gives a map with all segments off. */
export function emptyLitMap(lowestPosition: number, highestPosition: number): LitMap {
  const lit: LitMap = [{}, {}];
  for (let position = lowestPosition; position <= highestPosition; position++) {
    lit[0][position] = false;
    lit[1][position] = false;
  }
  return lit;
}

/** Gives the seconds since lastTime, kept in 1 … 100 milliseconds. Why: a long pause must not make a large jump. */
export function frameSeconds(now: number, lastTime: number): number {
  return Math.max(0.001, Math.min(0.1, (now - lastTime) / 1000));
}

/**
 * Gives the target level of a channel for the scale mode: LUFS (Loudness Units relative to Full Scale) + 24 ('log'),
 * decibels full scale + 18 ('vu'), the PPM (Peak Programme Meter) decibels ('peak') or decibels true peak + 18 (the
 * true peak mode: 4x oversampled, BS.1770-4 Annex 2; issue #116).
 */
function targetDecibelsFor(state: Pod22RuntimeState, levels: MeterFrameTelemetry, channel: number): number {
  let targetDecibels = -90;
  if (state.scaleMode === 'log') {
    if (levels.lufs && levels.lufs.momentaryLeft !== undefined) {
      const momentary = channel === 0 ? levels.lufs.momentaryLeft : levels.lufs.momentaryRight;
      if (momentary !== undefined && Number.isFinite(momentary) && momentary > -59) {
        targetDecibels = momentary + 24;
      }
    }
  } else if (state.scaleMode === 'vu') {
    // The LED bargraph (POD-22) at the calibrated broadcast level (−18 decibels full scale = 0 VU (Volume Unit)).
    // The analog VU sensitivity knobs on the front panel do not change it.
    const dbfs = levels.dbfs ? (levels.dbfs[channel] ?? -90) : -90;
    targetDecibels = Number.isFinite(dbfs) ? dbfs + 18 : -90;
  } else if (state.scaleMode === 'peak') {
    targetDecibels = levels.ppmDecibels[channel] ?? -90;
  } else if (state.scaleMode === 'tp') {
    // True peak on the same alignment as 'vu' (0 decibels true peak = +18 on the scale): inter-sample overs show
    // (issue #116).
    const truePeak = levels.truePeak ? (levels.truePeak[channel] ?? -90) : (levels.dbfs ? (levels.dbfs[channel] ?? -90) : -90);
    targetDecibels = Number.isFinite(truePeak) ? truePeak + 18 : -90;
  }
  return targetDecibels;
}

/**
 * The release rate of each decay type, in decibels a second. Type 2 and Type 1 are the POD-22 firmware rates (DIP
 * switch BS0: 24 decibels in 3.0 seconds and 24 decibels in 1.5 seconds), not the IEC/DIN PPM rates (the PPM module keeps those).
 * Why: this face is a POD-22, so it falls as the POD-22 hardware falls.
 */
export const DECAY_DECIBELS_PER_SECOND: Readonly<Record<string, number>> = {
  type2: 24.0 / 3.0,
  type1: 24.0 / 1.5,
  vu: 20.0 / 0.300,
  instant: 45.0,
};

/** The ballistic decay filter: a fast attack (10 milliseconds) and a linear release that the decay type sets. Why: the bar moves as a real POD-22. */
function applyBallistics(state: Pod22RuntimeState, channel: number, targetDecibels: number, seconds: number): number {
  let currentDecibels = state.smoothDecibels[channel] ?? -100;
  if (targetDecibels >= currentDecibels) {
    const attack = 1 - Math.exp(-seconds / 0.010);
    currentDecibels += attack * (targetDecibels - currentDecibels);
  } else {
    // An unknown type falls as Type 2 (the default).
    const decayRate = DECAY_DECIBELS_PER_SECOND[state.decayType] ?? (24.0 / 3.0);
    currentDecibels = Math.max(targetDecibels, currentDecibels - decayRate * seconds);
  }
  state.smoothDecibels[channel] = currentDecibels;
  return currentDecibels;
}

/** The peak-hold dot: it stays for 90 frames, then falls one segment in each frame. */
function updatePeakHold(state: Pod22RuntimeState, channel: number, peakDecibels: number): number {
  const peakIndex = state.decibelsToSegmentIndex(peakDecibels);
  const currentHeld = state.heldPeak[channel] ?? -1;
  const currentTimer = state.holdTimer[channel] ?? 0;

  if (peakIndex >= currentHeld) {
    state.heldPeak[channel] = peakIndex;
    state.holdTimer[channel] = 90;
  } else {
    if (currentTimer > 0) {
      state.holdTimer[channel] = currentTimer - 1;
    } else {
      state.heldPeak[channel] = Math.max(-1, currentHeld - 1);
    }
  }
  return state.heldPeak[channel] ?? -1;
}

/** Gives the segments that are lit in this frame, and moves the runtime state forward. When the power is off, it resets the hold. */
export function computeLit(
  state: Pod22RuntimeState,
  levels: MeterFrameTelemetry,
  powered: boolean,
  seconds: number
): LitMap {
  const lit = emptyLitMap(state.lowestPosition, state.highestPosition);

  if (powered) {
    for (let channel = 0; channel < 2; channel++) {
      const currentDecibels = applyBallistics(state, channel, targetDecibelsFor(state, levels, channel), seconds);

      const levelIndex = state.decibelsToSegmentIndex(currentDecibels);
      const lastIndex = state.SCALE.length - 1;

      const rowLit = lit[channel];
      if (rowLit) {
        for (let index = 0; index <= levelIndex && index < lastIndex; index++) {
          rowLit[state.lowestPosition + index] = true;
        }
      }

      // BS1 off: no hold dot, and the hold starts again from nothing when BS1 comes on.
      let updatedHeld = -1;
      if (state.peakHold) {
        // In true peak mode the dot holds the true peak, else the PPM peak.
        const truePeakHold = state.scaleMode === 'tp' && levels.truePeak ? (levels.truePeak[channel] ?? -108) + 18 : null;
        updatedHeld = updatePeakHold(state, channel, truePeakHold ?? levels.ppmDecibels[channel] ?? -90);
      } else {
        state.heldPeak[channel] = -1;
        state.holdTimer[channel] = 0;
      }
      if (updatedHeld >= 0 && updatedHeld <= lastIndex && rowLit) {
        rowLit[state.lowestPosition + updatedHeld] = true;
      }

      // The peak clip lamp (the overload and distortion limit).
      const clipThreshold = state.extendedLed22 ? 22 : 14;
      // In true peak mode an inter-sample over (> 0 decibels true peak) lights it too (issue #116).
      const isPeak = levels.peak[channel] || (state.scaleMode === 'tp' && (levels.truePeak?.[channel] ?? -90) > 0);
      if (rowLit && (isPeak || (levels.ppmDecibels[channel] ?? -90) >= clipThreshold)) {
        rowLit[state.highestPosition] = true;
      }
    }
  } else {
    state.heldPeak = [-1, -1];
    state.holdTimer = [0, 0];
  }

  return lit;
}
