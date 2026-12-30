/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The WBS (Ward-Beck Systems) POD-22 stereo loudness meter: the view and its SVG (Scalable Vector Graphics). It
 * builds the SVG one time and then sets only the lamps that change in each frame (60 FPS (frames per second) or more,
 * no DOM (Document Object Model) teardown), behind a smoked acrylic diffuser lens.
 *
 * Why: a thin facade over the parts in ./pod22/ (scale, positions, colours, SVG shell, ballistics, DOM), so that the
 * public API (Application Programming Interface) stays the same. Used by: the XTM (Ward-Beck XTM console)'s
 * src/app.ts, app-context.ts, the configuration files, and pod22-micro.ts.
 */

import type { MeterFrameTelemetry } from '../../src/types/telemetry';
import type { XtmModel } from '../../src/models/xtm-model';
import {
  SCALE_STANDARD, THRESHOLDS_STANDARD, SCALE_EXTENDED, THRESHOLDS_EXTENDED,
  firstPosition, lastPosition, scaleFor, thresholdsFor, decibelsToSegmentIndex,
  type Pod22DipSwitch
} from './pod22/scale';
import { POD22_WIDTH, POD22_HEIGHT, segmentCentre } from './pod22/positions';
import { segmentColor, scaleNumberColor, colorTheme } from './pod22/colors';
import { buildPod22Shell } from './pod22/svg-shell';
import { computeLit, frameSeconds } from './pod22/ballistics';
import { bindPod22Dom, applyLit } from './pod22/dom';

// Re-exported for old importers.
export { WBS_LOGO_PATH } from '../../src/views/xtm/lib/wbs-logo';
export type { Pod22DipSwitch } from './pod22/scale';

/** The POD-22: its settings, its runtime state and its DOM cache. Why: the XTM makes one under the dials. */
export class Pod22View {
  container: HTMLElement | null;
  isBuilt: boolean = false;
  heldPeak: [number, number] = [-1, -1];
  holdTimer: [number, number] = [0, 0];
  dip: Pod22DipSwitch = { BS0: 0, BS1: 1 };

  readonly WIDTH: number = POD22_WIDTH;
  readonly HEIGHT: number = POD22_HEIGHT;

  readonly SCALE_STANDARD: readonly string[] = SCALE_STANDARD;
  readonly THRESHOLDS_STANDARD: readonly number[] = THRESHOLDS_STANDARD;
  readonly SCALE_EXTENDED: readonly string[] = SCALE_EXTENDED;
  readonly THRESHOLDS_EXTENDED: readonly number[] = THRESHOLDS_EXTENDED;

  extendedLed22: boolean = false;
  scaleMode: 'log' | 'vu' | 'peak' | 'tp' = 'log';
  decayType: string = 'type2';
  smoothDecibels: [number, number] = [-100, -100];
  lastTime: number = performance.now();

  // The DOM element cache (dom.ts fills it).
  ledElements: [Record<number, SVGElement | null>, Record<number, SVGElement | null>] = [{}, {}];
  glowElements: [Record<number, SVGElement | null>, Record<number, SVGElement | null>] = [{}, {}];
  lastLit: [Record<number, boolean | null>, Record<number, boolean | null>] = [{}, {}];

  /** The colour set of the shell and the lit segments (colors.ts). Why: a theme change builds them again. */
  builtTheme = '';

  /** Keeps the container. Why: render builds the shell in it. */
  constructor(containerElement: HTMLElement | null) {
    this.container = containerElement;
  }

  /** The first segment position of the active range. */
  get lowestPosition(): number {
    return firstPosition(this.extendedLed22);
  }

  /** The last segment position of the active range (the peak lamp). */
  get highestPosition(): number {
    return lastPosition(this.extendedLed22);
  }

  /** The segment labels of the active range. */
  get SCALE(): readonly string[] {
    return scaleFor(this.extendedLed22);
  }

  /** The decibel thresholds of the active range. */
  get DECIBEL_THRESHOLDS(): readonly number[] {
    return thresholdsFor(this.extendedLed22);
  }

  /** DIP switch BS1 as a flag for computeLit. Why: the PEAK HOLD setting and the saved configuration then turn the hold dot on and off. */
  get peakHold(): boolean {
    return this.dip.BS1 === 1;
  }

  /** Sets the decay type ('type1', 'type2', 'vu', 'instant') and DIP switch BS0. Why: the DECAY setting. */
  setDecay(decay: string): void {
    this.decayType = decay;
    this.dip.BS0 = (decay === 'type1' ? 1 : 0);
  }

  /** Sets the extended range (57 segments) or the standard range (41), and builds the shell again. Why: the RANGE setting. */
  setExtendedRange(enabled: boolean): void {
    if (this.extendedLed22 !== enabled) {
      this.extendedLed22 = enabled;
      this.isBuilt = false;
      this.heldPeak = [-1, -1];
      this.holdTimer = [0, 0];
      if (this.container) {
        this.container.innerHTML = this.buildShell();
        this.bindElements();
        this.isBuilt = true;
      }
    }
  }

  /** Gives the centre of segment `position` across the canvas. Why: svg-shell.ts reads it from the view. */
  segmentCentre(position: number): number {
    return segmentCentre(position);
  }

  /** Gives the lit colour of segment `position`. */
  segmentColor(position: number): string {
    return segmentColor(position, this.highestPosition);
  }

  /** Gives the colour of the scale numeral at `position` (the label is not used). */
  scaleNumberColor(position: number, _label?: string): string {
    return scaleNumberColor(position, this.highestPosition);
  }

  /** Gives the highest segment index that the level reaches, or −1. */
  decibelsToSegmentIndex(decibels: number): number {
    return decibelsToSegmentIndex(decibels, this.extendedLed22, this.DECIBEL_THRESHOLDS);
  }

  /** Gives the SVG of the shell. Why: Pod22Micro overrides it with its small shell. */
  buildShell(): string {
    return buildPod22Shell(this);
  }

  /** Finds the segment elements of the shell. Why: render changes them directly. */
  bindElements(): void {
    if (!this.container) return;
    bindPod22Dom(this.container, this, this.lowestPosition, this.highestPosition);
  }

  /** Draws one frame: builds the shell when needed (also after a theme change), then sets the lamps that change. Why: the XTM's frame loop. */
  render(model: XtmModel, levels: MeterFrameTelemetry): void {
    if (!this.container) return;

    const theme = colorTheme();
    if (!this.isBuilt || theme !== this.builtTheme) {
      this.builtTheme = theme;
      this.container.innerHTML = this.buildShell();
      this.bindElements();
      this.isBuilt = true;
    }

    const now = performance.now();
    const seconds = frameSeconds(now, this.lastTime);
    this.lastTime = now;

    const lit = computeLit(this, levels, model.power, seconds);
    applyLit(this, lit, this.lowestPosition, this.highestPosition, (position) => this.segmentColor(position));
  }
}
