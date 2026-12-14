/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The POD-22 colours of the lit LED segments and of the scale numerals in the centre, and the MXL theme set.
 *
 * Why: one colour map for the POD-22, the micro POD-22 and the venue meter columns. Used by: pod22-view.ts, dom.ts
 * and the XTM's src/modules/venue/meter-column.ts.
 */

/** The fill of an unlit segment. */
export const LED_OFF_FILL = '#111317';

/**
 * The MXL theme: the greens become blue and the yellow ±1 VU becomes purple; amber, orange and red stay (user,
 * 2026-12-10: "maybe the pod 22 green should be blue", "yello vu turns purple", "orange and red remain"). The lines of
 * the range headers change in css/themes/mxl.css.
 */
const MXL: Record<string, string> = { '#22c55e': '#3b82f6', '#10b981': '#38bdf8', '#facc15': '#a855f7' };
/**
 * Gives 'mxl' or '': the colour set that segColor and scaleNumColor give now. The BAR setting COLOURS (body
 * data-bar-colors: auto · classic · mxl_blue) picks it; auto follows the theme (user, 2026-12-13: "the MXL blue should
 * be a vu and PPM and Bar graph setting"). Why: the views build again when it changes.
 */
export const colorTheme = (): string => {
  if (typeof document === 'undefined' || !document.body) return '';
  const pick = document.body.dataset.barColors;
  if (pick === 'mxl_blue') return 'mxl';
  if (pick === 'classic') return '';
  return document.body.classList.contains('theme-mxl') ? 'mxl' : '';
};
/** Gives the colour of the active theme. */
const themed = (c: string): string => (colorTheme() && MXL[c]) || c;

/** Gives the lit colour of segment p in the active theme. */
export function segColor(p: number, maxP: number): string {
  return themed(segBase(p, maxP));
}

/** Gives the lit colour of segment p before the theme. */
function segBase(p: number, maxP: number): string {
  if (p === maxP) return '#dc2626';                  // PK overload: deep smoked red.
  if (p >= 40) return '#ef4444';                     // DISTORTION RANGE (+15 … +22).
  if (p === 25) return '#ef4444';                    // 0 VU alignment: red.
  if (p === 24 || p === 26) return '#facc15';        // −1 and +1: yellow.
  if (p < 0) return '#10b981';                       // INFINITE SILENCE (−100 … −45).
  if (p <= 18) return '#22c55e';                     // Broadcast smoked green (−45 … −7).
  if (p <= 23) return '#f59e0b';                     // Smoked amber caution (−6 … −2).
  if (p <= 33) return '#f97316';                     // Smoked warning orange (+2 … +8).
  return '#ef4444';                                  // Deep peak red (+9 … +14).
}

/** Gives the colour of the scale numeral at p in the active theme. */
export function scaleNumColor(p: number, maxP: number): string {
  return themed(scaleNumBase(p, maxP));
}

/** Gives the colour of the scale numeral at p before the theme. */
function scaleNumBase(p: number, maxP: number): string {
  const isPk = p === maxP;
  if (p === 25 || isPk) return '#ef4444'; // 0 and PK: red.
  if (p === 24 || p === 26) return '#facc15'; // −1 and +1: yellow.
  if (p >= 40) return '#ef4444'; // The distortion range: red.
  if (p > 26) return '#f97316'; // +2 … +14: orange.
  if (p >= 19) return '#f59e0b'; // −6 … −2: amber.
  if (p < 0) return '#10b981'; // Infinite silence: emerald green.
  return '#94a3b8';
}
