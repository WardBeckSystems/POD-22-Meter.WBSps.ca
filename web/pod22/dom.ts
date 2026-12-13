/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The direct DOM layer of the POD-22: it finds the segment elements one time, and changes the attributes of only the
 * segments that change (no teardown in a frame).
 *
 * Why: many POD-22s are on the page at 60 FPS. Used by: pod22-view.ts.
 *
 * The glow of a lit segment is a picture, made one time for each size and colour (glowUrl), not an SVG blur filter.
 * Why: the user asked to move drawing to the GPU (user, 2026-12-13: "I would like to offload some of the website
 * rendering to the gpu"). The filter `url(#smokyglow)` was set and removed on each segment as it lit and went out:
 * the browser then ran the blur again in each frame (a test of 24 POD-22s: 44 ms of CPU for each frame with the
 * filter, 7 ms with the picture; the GPU process 43 % → 10 %). A picture is only copied by the GPU. The micro
 * POD-22s (Pod22Micro) used the same filter by its id, so they get the same picture for their size.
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
  /** The glow picture of each segment, made the first time it lights (bloomOf). */
  bloomEls?: SegCache<SVGImageElement>;
}

/** The blur of the glow in the SVG's own units: the stdDeviation of the old filter `#smokyglow` (svg-shell.ts). */
const BLUR = 3.2;
/** The picture pixels for each SVG unit. Why: the POD-22 shows at up to about 3 px for each unit on a large screen. */
const RES = 4;
/** The glow pictures (data URLs), by size and colour. Why: a few sizes and colours make all the segments. */
const blooms = new Map<string, string>();

/**
 * Gives the glow picture of a segment of size w × h (corner radius rx) and colour c: its blur with the segment on top,
 * in the old filter's region (the segment's box and half its size on each side, x -50 %, width 200 %).
 *
 * Why: it is the same as what the filter `#smokyglow` drew (feGaussianBlur under the source), made one time.
 */
function glowUrl(w: number, h: number, rx: number, c: string): string {
  const key = `${w}|${h}|${rx}|${c}`;
  const hit = blooms.get(key);
  if (hit !== undefined) return hit;
  let url = '';
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(2 * w * RES));
  cv.height = Math.max(1, Math.round(2 * h * RES));
  const g = cv.getContext('2d');
  if (g) {
    const shape = () => { g.beginPath(); g.roundRect((w / 2) * RES, (h / 2) * RES, w * RES, h * RES, rx * RES); g.fill(); };
    g.fillStyle = c;
    g.filter = `blur(${BLUR * RES}px)`;
    shape();
    g.filter = 'none';
    shape();
    url = cv.toDataURL('image/png');
    // Decode it now, so that the first segment that lights shows its glow in the same frame.
    const im = new Image();
    im.src = url;
    im.decode?.().catch(() => {});
  }
  blooms.set(key, url);
  return url;
}

/**
 * Gives the glow picture element of a segment: made the first time the segment lights, before the segment (under it).
 *
 * Why: a quiet POD-22 has no extra elements; a lit segment gets one, and keeps it.
 */
function bloomOf(cache: Pod22DomCache, row: number, p: number, led: SVGElement): SVGImageElement {
  cache.bloomEls ??= [{}, {}];
  const have = cache.bloomEls[row]?.[p];
  if (have) return have;
  const n = (k: string) => +(led.getAttribute(k) ?? 0);
  const w = n('width'), h = n('height');
  const im = document.createElementNS('http://www.w3.org/2000/svg', 'image');
  im.setAttribute('x', String(n('x') - w / 2));
  im.setAttribute('y', String(n('y') - h / 2));
  im.setAttribute('width', String(2 * w));
  im.setAttribute('height', String(2 * h));
  im.setAttribute('preserveAspectRatio', 'none');
  im.setAttribute('pointer-events', 'none');
  im.dataset.w = String(w); im.dataset.h = String(h); im.dataset.rx = String(n('rx'));
  led.before(im);
  cache.bloomEls[row]![p] = im;
  return im;
}

/** Finds the LED and core elements of each segment in the container, and clears the last lit state. Why: applyLit changes them directly. */
export function bindPod22Dom(container: HTMLElement, cache: Pod22DomCache, minP: number, maxP: number): void {
  cache.ledEls = [{}, {}];
  cache.glowEls = [{}, {}];
  cache.lastLit = [{}, {}];
  cache.bloomEls = [{}, {}];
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
          // The picture holds the segment and its glow (as the filter drew them), at the segment's old opacity 0.88.
          const c = colorOf(p);
          const im = bloomOf(cache, row, p, led);
          const url = glowUrl(+im.dataset.w!, +im.dataset.h!, +im.dataset.rx!, c);
          if (im.getAttribute('href') !== url) im.setAttribute('href', url);
          im.setAttribute('opacity', '0.88');
          led.setAttribute('fill', c);
          led.setAttribute('opacity', url ? '0' : '0.88');
          if (core) core.setAttribute('opacity', '0.24');
        } else {
          led.setAttribute('fill', LED_OFF_FILL);
          led.setAttribute('opacity', '0.15');
          cache.bloomEls?.[row]?.[p]?.setAttribute('opacity', '0');
          if (core) core.setAttribute('opacity', '0');
        }
      }
    }
  }
}
