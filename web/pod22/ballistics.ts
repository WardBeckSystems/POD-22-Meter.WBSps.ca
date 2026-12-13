/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The POD-22 runtime for each frame: the selection of the level source, the ballistic decay filter, the peak-hold dot
 * and the PK clip lamp. It gives the map of the lit segments for one frame.
 *
 * Why: the decision of which lamps are on is separate from the DOM. Used by: pod22-view.ts (and Pod22Micro).
 */

import type { MeterFrameTelemetry } from '../../../src/types/telemetry';

/** The lit segments of each row (0 = left, 1 = right), by position p. */
export type LitMap = [Record<number, boolean>, Record<number, boolean>];

/** The runtime state that the view owns and that computeLit changes. */
export interface Pod22RuntimeState {
  readonly minP: number;
  readonly maxP: number;
  readonly SCALE: readonly string[];
  readonly extendedLed22: boolean;
  scaleMode: 'log' | 'vu' | 'peak' | 'tp';
  decayType: string;
  /** DIP switch BS1: true = the peak-hold dot shows; false = no dot (the hardware writes 255 to the hold registers). */
  readonly peakHold: boolean;
  smoothDb: [number, number];
  heldPeak: [number, number];
  holdTimer: [number, number];
  dbToSegmentIndex(db: number): number;
}

/** Gives a map with all segments off. */
export function emptyLitMap(minP: number, maxP: number): LitMap {
  const lit: LitMap = [{}, {}];
  for (let p = minP; p <= maxP; p++) {
    lit[0][p] = false;
    lit[1][p] = false;
  }
  return lit;
}

/** Gives the seconds since lastTime, kept in 1 ms … 100 ms. Why: a long pause must not make a large jump. */
export function frameDt(now: number, lastTime: number): number {
  return Math.max(0.001, Math.min(0.1, (now - lastTime) / 1000));
}

/**
 * Gives the target level of a channel for the scale mode: LUFS + 24 ('log'), dBFS + 18 ('vu'), the PPM dB ('peak') or
 * dBTP + 18 ('tp': the true peak, 4x oversampled, BS.1770-4 Annex 2; issue #116).
 */
function targetDbFor(st: Pod22RuntimeState, levels: MeterFrameTelemetry, ch: number): number {
  let targetDb = -90;
  if (st.scaleMode === 'log') {
    if (levels.lufs && levels.lufs.mL !== undefined) {
      const lufsCh = ch === 0 ? levels.lufs.mL : levels.lufs.mR;
      if (lufsCh !== undefined && Number.isFinite(lufsCh) && lufsCh > -59) {
        targetDb = lufsCh + 24;
      }
    }
  } else if (st.scaleMode === 'vu') {
    // The LED bargraph (POD-22) at the calibrated broadcast level (−18 dBFS = 0 VU).
    // The analog VU sensitivity knobs on the front panel do not change it.
    const dbfs = levels.dbfs ? (levels.dbfs[ch] ?? -90) : -90;
    targetDb = Number.isFinite(dbfs) ? dbfs + 18 : -90;
  } else if (st.scaleMode === 'peak') {
    targetDb = levels.ppmDb[ch] ?? -90;
  } else if (st.scaleMode === 'tp') {
    // True peak on the same alignment as 'vu' (0 dBTP = +18 on the scale): inter-sample overs show (issue #116).
    const tp = levels.tp ? (levels.tp[ch] ?? -90) : (levels.dbfs ? (levels.dbfs[ch] ?? -90) : -90);
    targetDb = Number.isFinite(tp) ? tp + 18 : -90;
  }
  return targetDb;
}

/**
 * The release rate of each decay type, in dB/s. Type 2 and Type 1 are the POD-22 firmware rates (DIP switch BS0:
 * 24 dB in 3.0 s and 24 dB in 1.5 s), not the IEC/DIN PPM rates (the PPM module keeps those).
 * Why: this face is a POD-22, so it falls as the POD-22 hardware falls.
 */
export const DECAY_DB_PER_S: Readonly<Record<string, number>> = {
  type2: 24.0 / 3.0,
  type1: 24.0 / 1.5,
  vu: 20.0 / 0.300,
  instant: 45.0,
};

/** The ballistic decay filter: a fast attack (10 ms) and a linear release that the decay type sets. Why: the bar moves as a real POD-22. */
function applyBallistics(st: Pod22RuntimeState, ch: number, targetDb: number, dt: number): number {
  let curDb = st.smoothDb[ch] ?? -100;
  if (targetDb >= curDb) {
    const alphaAtt = 1 - Math.exp(-dt / 0.010);
    curDb += alphaAtt * (targetDb - curDb);
  } else {
    // An unknown type falls as Type 2 (the default).
    const decayRate = DECAY_DB_PER_S[st.decayType] ?? (24.0 / 3.0);
    curDb = Math.max(targetDb, curDb - decayRate * dt);
  }
  st.smoothDb[ch] = curDb;
  return curDb;
}

/** The peak-hold dot: it stays for 90 frames, then falls one segment in each frame. */
function updatePeakHold(st: Pod22RuntimeState, ch: number, ppmDb: number): number {
  const pkIdx = st.dbToSegmentIndex(ppmDb);
  const currentHeld = st.heldPeak[ch] ?? -1;
  const currentTimer = st.holdTimer[ch] ?? 0;

  if (pkIdx >= currentHeld) {
    st.heldPeak[ch] = pkIdx;
    st.holdTimer[ch] = 90;
  } else {
    if (currentTimer > 0) {
      st.holdTimer[ch] = currentTimer - 1;
    } else {
      st.heldPeak[ch] = Math.max(-1, currentHeld - 1);
    }
  }
  return st.heldPeak[ch] ?? -1;
}

/** Gives the segments that are lit in this frame, and moves the runtime state forward. When the power is off, it resets the hold. */
export function computeLit(
  st: Pod22RuntimeState,
  levels: MeterFrameTelemetry,
  powered: boolean,
  dt: number
): LitMap {
  const lit = emptyLitMap(st.minP, st.maxP);

  if (powered) {
    for (let ch = 0; ch < 2; ch++) {
      const curDb = applyBallistics(st, ch, targetDbFor(st, levels, ch), dt);

      const vuIdx = st.dbToSegmentIndex(curDb);
      const maxIdx = st.SCALE.length - 1;

      const rowLit = lit[ch];
      if (rowLit) {
        for (let i = 0; i <= vuIdx && i < maxIdx; i++) {
          const p = st.minP + i;
          rowLit[p] = true;
        }
      }

      // BS1 off: no hold dot, and the hold starts again from nothing when BS1 comes on.
      let updatedHeld = -1;
      if (st.peakHold) {
        // In true peak mode the dot holds the true peak, else the PPM peak.
        const tpHold = st.scaleMode === 'tp' && levels.tp ? (levels.tp[ch] ?? -108) + 18 : null;
        updatedHeld = updatePeakHold(st, ch, tpHold ?? levels.ppmDb[ch] ?? -90);
      } else {
        st.heldPeak[ch] = -1;
        st.holdTimer[ch] = 0;
      }
      if (updatedHeld >= 0 && updatedHeld <= maxIdx && rowLit) {
        const holdP = st.minP + updatedHeld;
        rowLit[holdP] = true;
      }

      // The peak clip lamp (PK: the overload and distortion limit).
      const clipThreshold = st.extendedLed22 ? 22 : 14;
      // In true peak mode an inter-sample over (> 0 dBTP) lights it too (issue #116).
      const isPeak = levels.peak[ch] || (st.scaleMode === 'tp' && (levels.tp?.[ch] ?? -90) > 0);
      if (rowLit && (isPeak || (levels.ppmDb[ch] ?? -90) >= clipThreshold)) {
        rowLit[st.maxP] = true;
      }
    }
  } else {
    st.heldPeak = [-1, -1];
    st.holdTimer = [0, 0];
  }

  return lit;
}
