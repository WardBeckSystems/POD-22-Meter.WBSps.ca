/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The POD-22 colours of the lit LED segments and of the scale numerals in the centre, and the MXL (Media eXchange Layer)
 * theme set.
 *
 * Why: one colour map for the POD-22, the micro POD-22 and the venue meter columns. Used by: pod22-view.ts, dom.ts
 * and the XTM (Ward-Beck XTM console)'s src/modules/venue/meter-column.ts.
 */

/** The fill of an unlit segment. */
export const LED_OFF_FILL = '#111317';

/**
 * The MXL theme: the greens become blue and the yellow ±1 VU (Volume Unit) becomes purple; amber, orange and red stay (user,
 * 2026-12-10: "maybe the pod 22 green should be blue", "yello vu turns purple", "orange and red remain"). The lines of
 * the range headers change in css/themes/mxl.css.
 */
const MXL: Record<string, string> = { '#22c55e': '#3b82f6', '#10b981': '#38bdf8', '#facc15': '#a855f7' };
/**
 * Gives 'mxl' or '': the colour set that segmentColor and scaleNumberColor give now. The BAR setting COLOURS (body
 * data-bar-colors: auto · classic · mxl_blue) picks it; auto follows the theme. It is a setting of the VU, the
 * PPM (Peak Programme Meter) and the bar graph (user, 2026-12-13: "the MXL blue should be a vu and PPM and Bar graph
 * setting"). Why: the views build again when it changes.
 */
export const colorTheme = (): string => {
  if (typeof document === 'undefined' || !document.body) return '';
  const ink = likeInk();
  if (ink) return `ink ${ink}`;
  const pick = document.body.dataset.barColors;
  if (pick === 'mxl_blue') return 'mxl';
  if (pick === 'classic') return '';
  return document.body.classList.contains('theme-mxl') ? 'mxl' : '';
};
/** Gives Like.audio's ink (html data-like-ink, the shell's logo key), or '' in every other layout. */
const likeInk = (): string => (typeof document === 'undefined' ? '' : document.documentElement?.dataset.likeInk ?? '');
/** The first segment of the overload zone (−1 VU): from here up the red, yellow and orange stay under Like.audio's ink. */
const OVERLOAD_POSITION = 24;
/** Gives the colour of the active theme. */
const themed = (colour: string): string => (colorTheme() && MXL[colour]) || colour;

/** Gives the lit colour of segment `position` in the active theme. Why the short name: the XTM's
 *  src/modules/venue/meter-column.ts imports it (tools/expanded_variable_sweep/COORDINATED.md). */
export function segmentColor(position: number, highestPosition: number): string {
  return (position < OVERLOAD_POSITION && likeInk()) || themed(segmentBase(position, highestPosition));
}

/** Gives the lit colour of segment `position` before the theme. */
function segmentBase(position: number, highestPosition: number): string {
  if (position === highestPosition) return '#dc2626';           // The peak overload: deep smoked red.
  if (position >= 40) return '#ef4444';                     // DISTORTION RANGE (+15 … +22).
  if (position === 25) return '#ef4444';                    // 0 VU alignment: red.
  if (position === 24 || position === 26) return '#facc15';        // −1 and +1: yellow.
  if (position < 0) return '#10b981';                       // INFINITE SILENCE (−100 … −45).
  if (position <= 18) return '#22c55e';                     // Broadcast smoked green (−45 … −7).
  if (position <= 23) return '#f59e0b';                     // Smoked amber caution (−6 … −2).
  if (position <= 33) return '#f97316';                     // Smoked warning orange (+2 … +8).
  return '#ef4444';                                  // Deep peak red (+9 … +14).
}

/** Gives the colour of the scale numeral at `position` in the active theme. */
export function scaleNumberColor(position: number, highestPosition: number): string {
  return (position < OVERLOAD_POSITION && likeInk()) || themed(scaleNumberBase(position, highestPosition));
}

/** Gives the colour of the scale numeral at `position` before the theme. */
function scaleNumberBase(position: number, highestPosition: number): string {
  const isPeak = position === highestPosition;
  if (position === 25 || isPeak) return '#ef4444'; // 0 and the peak lamp: red.
  if (position === 24 || position === 26) return '#facc15'; // −1 and +1: yellow.
  if (position >= 40) return '#ef4444'; // The distortion range: red.
  if (position > 26) return '#f97316'; // +2 … +14: orange.
  if (position >= 19) return '#f59e0b'; // −6 … −2: amber.
  if (position < 0) return '#10b981'; // Infinite silence: emerald green.
  return '#94a3b8';
}
