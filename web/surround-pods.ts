/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The 5.1 strip: three micro POD-22s, L / R, C / LFE (Low-Frequency Effects), Ls / Rs, in the POD-22 at the right of
 * its peak LEDs, as the AMS-81's meters.
 *
 * Why: the user asked for it (user, 2026-12-03: "extra 5.1 strip"; 2026-12-04: "skootch the 5.1 thing … to the right
 * of the pod 22", "think AMS81"). It uses the micro POD-22 (pod22-micro.ts) and draws nothing new.
 * Used by: the XTM (Ward-Beck XTM console)'s src/views/xtm-view.ts.
 */
import { Pod22Micro, pairFrame, type ChannelLevels } from './pod22-micro';
import type { XtmModel } from '../../src/models/xtm-model';

/** The labels of the three pairs. */
const PAIRS: [string, string][] = [['L', 'R'], ['C', 'LFE'], ['Ls', 'Rs']];
/** The labels when the strip shows the computer (the coffee cup filled and gone; CPU (Central Processing Unit); user,
 *  2026-12-17: "C becomes CPU and
 *  LFE becomes RAM and Ls and Rs become other audio things"): L / R stay the sound; LOAD (the load average for each
 *  core) and SWAP (the memory swapped to the disk, where audio waits) are the two the Tap warns of. */
const SYSTEM: [string, string][] = [['L', 'R'], ['CPU', 'RAM'], ['LOAD', 'SWAP']];

/** The 5.1 strip in the POD-22's wrapper. Why: the XTM view makes one. */
export class Surround51 {
  private host: HTMLElement;
  private pods: Pod22Micro[] = [];
  /** True while the pairs carry the computer's labels. */
  private showsSystem = false;

  /** Builds the three wide pairs in the wrapper. */
  constructor(private wrap: HTMLElement) {
    this.host = document.createElement('div');
    this.host.className = 'p22-51';
    this.host.title = '5.1: every channel of the TAP\'s meter tap (a stereo source on L / R)';
    wrap.appendChild(this.host);
    this.build(PAIRS);
  }

  /** Makes the three pairs with these labels. */
  private build(pairs: [string, string][]): void {
    this.host.replaceChildren();
    this.pods = pairs.map((labels) => {
      const cell = document.createElement('div');
      cell.className = 'p22m-pair';
      this.host.appendChild(cell);
      return new Pod22Micro(cell, labels, 26);
    });
  }

  /** Switches the labels between 5.1 and the computer's (CPU RAM LOAD SWAP). Why: the view calls it each frame. */
  system(on: boolean): void {
    if (on === this.showsSystem) return;
    this.showsSystem = on;
    this.build(on ? SYSTEM : PAIRS);
    this.host.classList.toggle('p22-system', on); // wireframe hides the computer's pairs (css/themes/wireframe.css)
    this.host.title = on ? 'L / R: the sound. CPU, RAM, LOAD (the load for each core) and SWAP of this computer, from the TAP' : '5.1: every channel of the TAP\'s meter tap (a stereo source on L / R)';
  }

  /** True while the strip is in the document. Why: the view builds it again after a rebuild. */
  get connected(): boolean { return this.host.isConnected; }

  /** Draws six channels in decibels full scale (the bars use them as RMS (Root Mean Square) and as peak). on = false: no
   *  signal. Why: the view's frame loop. */
  render(model: XtmModel, decibels: number[], on: boolean): void {
    this.place();
    const levels: ChannelLevels | null = on ? { peak: decibels, rms: decibels } : null;
    this.pods.forEach((pod, pair) => pod.render(model, pairFrame(levels, 2 * pair, 2 * pair + 1)));
  }

  /** The last LED and the viewBox width of the last placement. Why: place moves the strip only after a change. */
  private placedFor = '';
  /** Puts the strip just at the right of the POD-22's last LED, for each range width. */
  private place(): void {
    const svg = this.wrap.querySelector<SVGSVGElement>('#pod22Stage svg');
    const leds = svg?.querySelectorAll<SVGRectElement>('[id^="pod_led_0_"]');
    const last = leds?.[leds.length - 1];
    const viewBox = svg?.viewBox.baseVal;
    if (!last || !viewBox?.width) return;
    const key = `${last.id}|${viewBox.width}`;
    if (key === this.placedFor) return;
    this.placedFor = key;
    const left = +(last.getAttribute('x') ?? 0) + +(last.getAttribute('width') ?? 0) + 40;
    this.host.style.left = `${((left / viewBox.width) * 100).toFixed(2)}%`;
  }
}
