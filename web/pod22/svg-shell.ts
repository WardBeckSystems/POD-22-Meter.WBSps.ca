/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The static SVG (Scalable Vector Graphics) shell of the POD-22: the bezel slots, the LED bodies, the diffuser cores, the scale numerals in the
 * centre and the range legends.
 *
 * Why: the view builds it one time for each range or theme change, and then changes only the lamps. Used by:
 * pod22-view.ts.
 */

import { EXTENDED_RANGE_HEADERS, STANDARD_RANGE_HEADERS } from './range-headers';

/** The view state that the shell builder reads. */
export interface Pod22ShellSource {
  readonly WIDTH: number;
  readonly HEIGHT: number;
  readonly lowestPosition: number;
  readonly highestPosition: number;
  readonly SCALE: readonly string[];
  readonly extendedLed22: boolean;
  segmentCentre(position: number): number;
  scaleNumberColor(position: number, label?: string): string;
}

/** Gives the SVG of the POD-22 shell. */
export function buildPod22Shell(view: Pod22ShellSource): string {
    const slot = (horizontalCentre: number, verticalCentre: number, width: number, height: number, row: number, position: number, title?: string): string => {
      const left = (horizontalCentre - width / 2).toFixed(1);
      const top = (verticalCentre - height / 2).toFixed(1);
      return `
        <g id="pod_slot_${row}_${position}">
          <!-- Smoked Bezel Slot -->
          <rect x="${left}" y="${top}" width="${width}" height="${height}" rx="3" fill="#06080a" stroke="#171b22" stroke-width="1.2"/>
          <!-- Dimmer Smoky Diffuse LED Body -->
          <rect id="pod_led_${row}_${position}" x="${(parseFloat(left) + 1.5).toFixed(1)}" y="${(parseFloat(top) + 1.5).toFixed(1)}"
                width="${width - 3}" height="${height - 3}" rx="2" fill="#111317" opacity="0.16"/>
          <!-- Internal Smoky Diffuser Core Reflection -->
          <rect id="pod_core_${row}_${position}" x="${(horizontalCentre - 2).toFixed(1)}" y="${(parseFloat(top) + 5).toFixed(1)}"
                width="4" height="${height - 10}" rx="2" fill="#ffffff" opacity="0"/>
          ${title ? `<title>${title}</title>` : ''}
        </g>`;
    };

    let svg = `<svg viewBox="0 0 ${view.WIDTH} ${view.HEIGHT}" role="img" aria-label="Ward-Beck Systems POD-22 Loudness Bar" style="width:100%;display:block;border-radius:0">
      <defs>
        <!-- The LED bloom is a picture made one time for each colour (dom.ts glowUrl), not a filter. -->

        <!-- Recessed Chamber Overhang Shadows -->
        <linearGradient id="p22_top_shadow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#000000" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="p22_bot_shadow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0.65"/>
        </linearGradient>
      </defs>

      <!-- Seamless Dark Borderless Console Surface -->
      <rect class="p22-bg" width="${view.WIDTH}" height="${view.HEIGHT}" fill="#08090b"/>

      <!-- ================= Borderless Meter Sections ================= -->
      <g id="pod_sections">
        <!-- Vertical Bargraphs (32 wide x 54 high, tight 46 pixel pitch) -->
        <!-- Row 0: Left Channel -->
        ${(() => {
          let slots = '';
          for (let position = view.lowestPosition; position <= view.highestPosition; position++) {
            const label = view.SCALE[position - view.lowestPosition] ?? '';
            slots += slot(view.segmentCentre(position), 38, 32, 54, 0, position, `Left ${label}`);
          }
          return slots;
        })()}

        <!-- Center Numerical Scale Markings -->
        ${view.SCALE.map((label, index) => {
          const position = view.lowestPosition + index;
          const centre = view.segmentCentre(position);
          const isZero = position === 25;
          const isOne = position === 24 || position === 26; // -1 and +1
          const isPeak = position === view.highestPosition;
          const colour = view.scaleNumberColor(position, label);
          return `
            ${isZero ? `<polygon points="${centre - 4.5},68 ${centre + 4.5},68 ${centre},76" fill="#ef4444"/>
                        <polygon points="${centre - 4.5},106 ${centre + 4.5},106 ${centre},98" fill="#ef4444"/>` : ''}
            <text x="${centre}" y="87" dominant-baseline="central" font-size="${isZero || isPeak ? 13 : (isOne ? 12 : 11)}" font-weight="${isZero || isPeak || isOne || position >= 40 ? '900' : '700'}"
                  fill="${colour}" text-anchor="middle" font-family="ui-monospace, monospace">${label}</text>`;
        }).join('')}

        <!-- Row 1: Right Channel -->
        ${(() => {
          let slots = '';
          for (let position = view.lowestPosition; position <= view.highestPosition; position++) {
            const label = view.SCALE[position - view.lowestPosition] ?? '';
            slots += slot(view.segmentCentre(position), 136, 32, 54, 1, position, `Right ${label}`);
          }
          return slots;
        })()}

        <!-- Range Headers Below Meter Segments (Nothing On Top) -->
        ${view.extendedLed22 ? EXTENDED_RANGE_HEADERS : STANDARD_RANGE_HEADERS}
      </g>

    </svg>`;

    return svg;
}
