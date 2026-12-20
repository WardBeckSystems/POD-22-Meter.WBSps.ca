/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The POD-22 geometry: the SVG (Scalable Vector Graphics) canvas size, the segment pitch and the position of the rows.
 *
 * Why: one place for the dimensions. Used by: pod22-view.ts.
 */

/** The width of the SVG canvas. */
export const POD22_WIDTH = 3200;
/** The height of the SVG canvas. */
export const POD22_HEIGHT = 192;

/** The size of a vertical bargraph slot: 32 wide × 54 high, with a 46 pixel pitch. */
export const SEGMENT_WIDTH = 32;
/** The slot height. */
export const SEGMENT_HEIGHT = 54;
/** The segment pitch. */
export const SEGMENT_PITCH = 46;

/** The vertical centre of each LED row: 0 = left channel, 1 = right channel. */
export const ROW_CENTRES: readonly [number, number] = [38, 136];

/** Gives the centre of segment `position` across the canvas (position 25 is 0 VU (Volume Unit) at the canvas centre). */
export function segmentCentre(position: number): number {
  return 1600 + (position - 25) * SEGMENT_PITCH;
}
