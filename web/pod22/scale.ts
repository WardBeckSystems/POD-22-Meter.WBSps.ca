/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The POD-22 scale tables: the segment labels and the dB thresholds of the standard (41 segments) and extended
 * (57 segments) ranges, and the range and index functions.
 *
 * Why: one table for the POD-22 and the micro POD-22. Used by: pod22-view.ts.
 */

/** The DIP switches of the POD-22. */
export interface Pod22DipSwitch {
  /** 0 = Type 2 decay (3.0 s / 24 dB, the default), 1 = Type 1 decay (1.5 s / 24 dB). */
  BS0: number;
  /** 1 = peak hold on, 0 = peak hold off. */
  BS1: number;
}

/** The labels of the standard range (PR … PK). */
export const SCALE_STD: readonly string[] = [
  'PR','-36','-32','-28','-26','-24','-22','-20','-18','-16',
  '-15','-14','-13','-12','-11','-10','-9','-8','-7','-6',
  '-5','-4','-3','-2','-1','0','+1','+2','+3','+4',
  '+5','+6','+7','+8','+9','+10','+11','+12','+13','+14','PK'
];

/** The dB thresholds of the standard range (one for each label before PK). */
export const THRESHOLDS_STD: readonly number[] = [
  -45, -36, -32, -28, -26, -24, -22, -20, -18, -16,
  -15, -14, -13, -12, -11, -10,  -9,  -8,  -7,  -6,
   -5,  -4,  -3,  -2,  -1,   0,   1,   2,   3,   4,
    5,   6,   7,   8,   9,  10,  11,  12,  13,  14
];

/** The labels of the extended range (−100 … PK). */
export const SCALE_EXT: readonly string[] = [
  '-100','-90','-80','-70','-60','-55','-50','-45',
  'PR','-36','-32','-28','-26','-24','-22','-20','-18','-16',
  '-15','-14','-13','-12','-11','-10','-9','-8','-7','-6',
  '-5','-4','-3','-2','-1','0','+1','+2','+3','+4',
  '+5','+6','+7','+8','+9','+10','+11','+12','+13','+14',
  '+15','+16','+17','+18','+19','+20','+21','+22','PK'
];

/** The dB thresholds of the extended range. */
export const THRESHOLDS_EXT: readonly number[] = [
  -100, -90, -80, -70, -60, -55, -50, -45,
   -42, -36, -32, -28, -26, -24, -22, -20, -18, -16,
   -15, -14, -13, -12, -11, -10,  -9,  -8,  -7,  -6,
    -5,  -4,  -3,  -2,  -1,   0,   1,   2,   3,   4,
     5,   6,   7,   8,   9,  10,  11,  12,  13,  14,
    15,  16,  17,  18,  19,  20,  21,  22,  24
];

/** Gives the first segment position (p) of the range. */
export function minPos(extended: boolean): number {
  return extended ? -8 : 0;
}

/** Gives the last segment position (p) of the range (the PK overload LED). */
export function maxPos(extended: boolean): number {
  return extended ? 48 : 40;
}

/** Gives the labels of the range. */
export function scaleFor(extended: boolean): readonly string[] {
  return extended ? SCALE_EXT : SCALE_STD;
}

/** Gives the thresholds of the range. */
export function thresholdsFor(extended: boolean): readonly number[] {
  return extended ? THRESHOLDS_EXT : THRESHOLDS_STD;
}

/** Gives the highest segment index whose threshold the level reaches, or −1 (all off). */
export function dbToSegmentIndex(db: number, extended: boolean, thresholds: readonly number[]): number {
  if (!Number.isFinite(db) || db < (extended ? -110 : -55)) return -1;
  let idx = -1;
  for (let i = 0; i < thresholds.length; i++) {
    const th = thresholds[i];
    if (th !== undefined && db >= th) {
      idx = i;
    } else {
      break;
    }
  }
  return idx;
}
