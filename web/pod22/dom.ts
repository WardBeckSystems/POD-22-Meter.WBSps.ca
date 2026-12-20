/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The direct DOM (Document Object Model) layer of the POD-22: it finds the segment elements one time, and changes the attributes of only the
 * segments that change (no teardown in a frame).
 *
 * Why: many POD-22s are on the page at 60 FPS (frames per second). Used by: pod22-view.ts.
 *
 * The glow of a lit segment is a picture, made one time for each size and colour (glowUrl), not an SVG (Scalable
 * Vector Graphics) blur filter. Why: the user asked to move drawing to the GPU (Graphics Processing Unit) (user, 2026-12-13: "I would like to offload some of the website
 * rendering to the gpu"). The filter `url(#smokyglow)` was set and removed on each segment as it lit and went out:
 * the browser then ran the blur again in each frame (a test of 24 POD-22s: 44 milliseconds of CPU (Central Processing
 * Unit) for each frame with the filter, 7 milliseconds with the picture; the GPU process 43 % → 10 %). A picture is only copied by the GPU. The micro
 * POD-22s (Pod22Micro) used the same filter by its id, so they get the same picture for their size.
 */

import type { LitMap } from './ballistics';
import { LED_OFF_FILL } from './colors';

/** A value for each segment position of each row. */
export type SegmentCache<Value> = [Record<number, Value>, Record<number, Value>];

/** The segment elements, their glow cores and their last lit state. Why: the view is the cache. */
export interface Pod22DomCache {
  ledElements: SegmentCache<SVGElement | null>;
  glowElements: SegmentCache<SVGElement | null>;
  lastLit: SegmentCache<boolean | null>;
  /** The glow picture of each segment, made the first time it lights (bloomOf). */
  bloomElements?: SegmentCache<SVGImageElement>;
}

/** The blur of the glow in the SVG's own units: the stdDeviation of the old filter `#smokyglow` (svg-shell.ts). */
const BLUR = 3.2;
/** The picture pixels for each SVG unit. Why: the POD-22 shows at up to about 3 pixels for each unit on a large screen. */
const RESOLUTION = 4;
/** The glow pictures (data URLs), by size and colour. Why: a few sizes and colours make all the segments. */
const blooms = new Map<string, string>();

/**
 * Gives the glow picture of a segment of size `width` × `height` (corner radius `radius`) and colour `colour`: its blur
 * with the segment on top, in the old filter's region (the segment's box and half its size on each side, left -50 %,
 * width 200 %).
 *
 * Why: it is the same as what the filter `#smokyglow` drew (feGaussianBlur under the source), made one time.
 */
function glowUrl(width: number, height: number, radius: number, colour: string): string {
  const key = `${width}|${height}|${radius}|${colour}`;
  const hit = blooms.get(key);
  if (hit !== undefined) return hit;
  let url = '';
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(2 * width * RESOLUTION));
  canvas.height = Math.max(1, Math.round(2 * height * RESOLUTION));
  const context = canvas.getContext('2d');
  if (context) {
    const shape = () => { context.beginPath(); context.roundRect((width / 2) * RESOLUTION, (height / 2) * RESOLUTION, width * RESOLUTION, height * RESOLUTION, radius * RESOLUTION); context.fill(); };
    context.fillStyle = colour;
    context.filter = `blur(${BLUR * RESOLUTION}px)`;
    shape();
    context.filter = 'none';
    shape();
    url = canvas.toDataURL('image/png');
    // Decode it now, so that the first segment that lights shows its glow in the same frame.
    const image = new Image();
    image.src = url;
    image.decode?.().catch(() => {});
  }
  blooms.set(key, url);
  return url;
}

/**
 * Gives the glow picture element of a segment: made the first time the segment lights, before the segment (under it).
 *
 * Why: a quiet POD-22 has no extra elements; a lit segment gets one, and keeps it.
 */
function bloomOf(cache: Pod22DomCache, row: number, position: number, led: SVGElement): SVGImageElement {
  cache.bloomElements ??= [{}, {}];
  const have = cache.bloomElements[row]?.[position];
  if (have) return have;
  const number = (attribute: string) => +(led.getAttribute(attribute) ?? 0);
  const width = number('width'), height = number('height');
  const image = document.createElementNS('http://www.w3.org/2000/svg', 'image');
  image.setAttribute('x', String(number('x') - width / 2));
  image.setAttribute('y', String(number('y') - height / 2));
  image.setAttribute('width', String(2 * width));
  image.setAttribute('height', String(2 * height));
  image.setAttribute('preserveAspectRatio', 'none');
  image.setAttribute('pointer-events', 'none');
  image.dataset.w = String(width); image.dataset.h = String(height); image.dataset.rx = String(number('rx'));
  led.before(image);
  cache.bloomElements[row]![position] = image;
  return image;
}

/** Finds the LED and core elements of each segment in the container, and clears the last lit state. Why: applyLit changes them directly. */
export function bindPod22Dom(container: HTMLElement, cache: Pod22DomCache, lowestPosition: number, highestPosition: number): void {
  cache.ledElements = [{}, {}];
  cache.glowElements = [{}, {}];
  cache.lastLit = [{}, {}];
  cache.bloomElements = [{}, {}];
  // One walk of the segments of this meter, not a querySelector('#id') for each: each POD-22 on the page has the same
  // ids, so each '#id' search went through the whole document (XTM (Ward-Beck XTM console) issue #70, a trace 2026-12-11: 23.7 s in querySelector, a
  // 10 s task that bound the transmitters' micro POD-22s).
  const byId = new Map<string, SVGElement>();
  container.querySelectorAll<SVGElement>('[id^="pod_led_"], [id^="pod_core_"]').forEach((element) => { if (!byId.has(element.id)) byId.set(element.id, element); });
  for (let row = 0; row < 2; row++) {
    for (let position = lowestPosition; position <= highestPosition; position++) {
      const rowLed = cache.ledElements[row];
      const rowGlow = cache.glowElements[row];
      const rowLast = cache.lastLit[row];
      if (rowLed && rowGlow && rowLast) {
        rowLed[position] = byId.get(`pod_led_${row}_${position}`) ?? null;
        rowGlow[position] = byId.get(`pod_core_${row}_${position}`) ?? null;
        rowLast[position] = null;
      }
    }
  }
}

/** Changes the attributes of only the segments whose lit state changed (no teardown). Why: the cost of a frame stays low. */
export function applyLit(
  cache: Pod22DomCache,
  lit: LitMap,
  lowestPosition: number,
  highestPosition: number,
  colorOf: (position: number) => string
): void {
  for (let row = 0; row < 2; row++) {
    const rowLit = lit[row];
    const rowLast = cache.lastLit[row];
    const rowLed = cache.ledElements[row];
    const rowGlow = cache.glowElements[row];
    if (!rowLit || !rowLast || !rowLed || !rowGlow) continue;

    for (let position = lowestPosition; position <= highestPosition; position++) {
      const isLit = rowLit[position] ?? false;
      if (rowLast[position] !== isLit) {
        rowLast[position] = isLit;
        const led = rowLed[position];
        const core = rowGlow[position];
        if (!led) continue;

        if (isLit) {
          // The picture holds the segment and its glow (as the filter drew them), at the segment's old opacity 0.88.
          const colour = colorOf(position);
          const image = bloomOf(cache, row, position, led);
          const url = glowUrl(+image.dataset.w!, +image.dataset.h!, +image.dataset.rx!, colour);
          if (image.getAttribute('href') !== url) image.setAttribute('href', url);
          image.setAttribute('opacity', '0.88');
          led.setAttribute('fill', colour);
          led.setAttribute('opacity', url ? '0' : '0.88');
          if (core) core.setAttribute('opacity', '0.24');
        } else {
          led.setAttribute('fill', LED_OFF_FILL);
          led.setAttribute('opacity', '0.15');
          cache.bloomElements?.[row]?.[position]?.setAttribute('opacity', '0');
          if (core) core.setAttribute('opacity', '0');
        }
      }
    }
  }
}
