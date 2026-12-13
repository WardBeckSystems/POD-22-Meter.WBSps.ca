/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The WBS POD-22 stereo loudness meter: the view and its SVG. It builds the SVG one time and then sets only the lamps
 * that change in each frame (60 FPS or more, no DOM teardown), behind a smoked acrylic diffuser lens.
 *
 * Why: a thin facade over the parts in ./pod22/ (scale, positions, colours, SVG shell, ballistics, DOM), so that the
 * public API stays the same. Used by: the XTM's src/app.ts, app-context.ts, the config files, and pod22-micro.ts.
 */

import type { MeterFrameTelemetry } from '../../src/types/telemetry';
import type { XtmModel } from '../../src/models/xtm-model';
import {
  SCALE_STD, THRESHOLDS_STD, SCALE_EXT, THRESHOLDS_EXT,
  minPos, maxPos, scaleFor, thresholdsFor, dbToSegmentIndex,
  type Pod22DipSwitch
} from './pod22/scale';
import { POD22_PW, POD22_PH, segX } from './pod22/positions';
import { segColor, scaleNumColor, colorTheme } from './pod22/colors';
import { buildPod22Shell } from './pod22/svg-shell';
import { computeLit, frameDt } from './pod22/ballistics';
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

  readonly PW: number = POD22_PW;
  readonly PH: number = POD22_PH;

  readonly SCALE_STD: readonly string[] = SCALE_STD;
  readonly THRESHOLDS_STD: readonly number[] = THRESHOLDS_STD;
  readonly SCALE_EXT: readonly string[] = SCALE_EXT;
  readonly THRESHOLDS_EXT: readonly number[] = THRESHOLDS_EXT;

  extendedLed22: boolean = true;
  scaleMode: 'log' | 'vu' | 'peak' | 'tp' = 'log';
  decayType: string = 'type2';
  smoothDb: [number, number] = [-100, -100];
  lastTime: number = performance.now();

  // The DOM element cache (dom.ts fills it).
  ledEls: [Record<number, SVGElement | null>, Record<number, SVGElement | null>] = [{}, {}];
  glowEls: [Record<number, SVGElement | null>, Record<number, SVGElement | null>] = [{}, {}];
  lastLit: [Record<number, boolean | null>, Record<number, boolean | null>] = [{}, {}];

  /** The colour set of the shell and the lit segments (colors.ts). Why: a theme change builds them again. */
  builtTheme = '';

  /** Keeps the container. Why: render builds the shell in it. */
  constructor(containerEl: HTMLElement | null) {
    this.container = containerEl;
  }

  /** The first segment position of the active range. */
  get minP(): number {
    return minPos(this.extendedLed22);
  }

  /** The last segment position of the active range (PK). */
  get maxP(): number {
    return maxPos(this.extendedLed22);
  }

  /** The segment labels of the active range. */
  get SCALE(): readonly string[] {
    return scaleFor(this.extendedLed22);
  }

  /** The dB thresholds of the active range. */
  get DB_THRESHOLDS(): readonly number[] {
    return thresholdsFor(this.extendedLed22);
  }

  /** DIP switch BS1 as a flag for computeLit. Why: the PEAK HOLD setting and the saved config then turn the hold dot on and off. */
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
        this.initDom();
        this.isBuilt = true;
      }
    }
  }

  /** Gives the centre x of segment p. Why: svg-shell.ts reads it from the view. */
  segX(p: number): number {
    return segX(p);
  }

  /** Gives the lit colour of segment p. */
  segColor(p: number): string {
    return segColor(p, this.maxP);
  }

  /** Gives the colour of the scale numeral at p (the label is not used). */
  scaleNumColor(p: number, _lb?: string): string {
    return scaleNumColor(p, this.maxP);
  }

  /** Gives the highest segment index that the level reaches, or −1. */
  dbToSegmentIndex(db: number): number {
    return dbToSegmentIndex(db, this.extendedLed22, this.DB_THRESHOLDS);
  }

  /** Gives the SVG of the shell. Why: Pod22Micro overrides it with its small shell. */
  buildShell(): string {
    return buildPod22Shell(this);
  }

  /** Finds the segment elements of the shell. Why: render changes them directly. */
  initDom(): void {
    if (!this.container) return;
    bindPod22Dom(this.container, this, this.minP, this.maxP);
  }

  /** Draws one frame: builds the shell when needed (also after a theme change), then sets the lamps that change. Why: the XTM's frame loop. */
  render(model: XtmModel, levels: MeterFrameTelemetry): void {
    if (!this.container) return;

    const theme = colorTheme();
    if (!this.isBuilt || theme !== this.builtTheme) {
      this.builtTheme = theme;
      this.container.innerHTML = this.buildShell();
      this.initDom();
      this.isBuilt = true;
    }

    const now = performance.now();
    const dt = frameDt(now, this.lastTime);
    this.lastTime = now;

    const lit = computeLit(this, levels, model.power, dt);
    applyLit(this, lit, this.minP, this.maxP, (p) => this.segColor(p));
  }
}
