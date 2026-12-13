/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The direct DOM layer of the POD-22: it finds the segment elements one time, and changes the attributes of only the
 * segments that change (no teardown in a frame).
 *
 * Why: many POD-22s are on the page at 60 FPS. Used by: pod22-view.ts.
 */

import type { LitMap } from './ballistics';
import { LED_OFF_FILL } from './colors';

/** A value for each segment position of each row. */
export type SegCache<T> = [Record<number, T>, Record<number, T>];

/** The segment elements, their glow cores and their last lit state. Why: the view is the cache. */
export interface Pod22DomCache {
  ledEls: SegCache<SVGElement | null>;
  glowEls: SegCache<SVGElement | null>;
  lastLit: SegCache<boolean | null>;
}

/** Finds the LED and core elements of each segment in the container, and clears the last lit state. Why: applyLit changes them directly. */
export function bindPod22Dom(container: HTMLElement, cache: Pod22DomCache, minP: number, maxP: number): void {
  cache.ledEls = [{}, {}];
  cache.glowEls = [{}, {}];
  cache.lastLit = [{}, {}];
  // One walk of the segments of this meter, not a querySelector('#id') for each: each POD-22 on the page has the same
  // ids, so each '#id' search went through the whole document (XTM#70, a trace 2026-12-11: 23.7 s in querySelector, a
  // 10 s task that bound the transmitters' micro POD-22s).
  const byId = new Map<string, SVGElement>();
  container.querySelectorAll<SVGElement>('[id^="pod_led_"], [id^="pod_core_"]').forEach((el) => { if (!byId.has(el.id)) byId.set(el.id, el); });
  for (let row = 0; row < 2; row++) {
    for (let p = minP; p <= maxP; p++) {
      const rowLed = cache.ledEls[row];
      const rowGlow = cache.glowEls[row];
      const rowLast = cache.lastLit[row];
      if (rowLed && rowGlow && rowLast) {
        rowLed[p] = byId.get(`pod_led_${row}_${p}`) ?? null;
        rowGlow[p] = byId.get(`pod_core_${row}_${p}`) ?? null;
        rowLast[p] = null;
      }
    }
  }
}

/** Changes the attributes of only the segments whose lit state changed (no teardown). Why: the cost of a frame stays low. */
export function applyLit(
  cache: Pod22DomCache,
  lit: LitMap,
  minP: number,
  maxP: number,
  colorOf: (p: number) => string
): void {
  for (let row = 0; row < 2; row++) {
    const rowLit = lit[row];
    const rowLast = cache.lastLit[row];
    const rowLed = cache.ledEls[row];
    const rowGlow = cache.glowEls[row];
    if (!rowLit || !rowLast || !rowLed || !rowGlow) continue;

    for (let p = minP; p <= maxP; p++) {
      const isLit = rowLit[p] ?? false;
      if (rowLast[p] !== isLit) {
        rowLast[p] = isLit;
        const led = rowLed[p];
        const core = rowGlow[p];
        if (!led) continue;

        if (isLit) {
          led.setAttribute('fill', colorOf(p));
          led.setAttribute('opacity', '0.88');
          led.setAttribute('filter', 'url(#smokyglow)');
          if (core) core.setAttribute('opacity', '0.24');
        } else {
          led.setAttribute('fill', LED_OFF_FILL);
          led.setAttribute('opacity', '0.15');
          led.removeAttribute('filter');
          if (core) core.setAttribute('opacity', '0');
        }
      }
    }
  }
}
