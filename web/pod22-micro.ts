/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The micro stereo POD-22: the POD-22 vertical and small, as the AMS-81's bar meters (AMS8-1A front panel: two bars
 * for each pair, the scale next to them, the CH numbers at the bottom). Only the shell is new. The scale, the colours,
 * the ballistics, the peak hold and the DOM updater are the POD-22's.
 *
 * Pod22Rack8 puts four of them side by side (stereo spacing) for an 8-channel flow. When its host has
 * `[data-meter-ch]` slots (the AMS-81's channel strips), it puts one bar for each channel next to each fader.
 * Why: the transmitters, the receivers, the AMS-81 and many module faces show their channels on the same bars.
 * Used by: the XTM's src/app.ts, src/views/data-stream-view.ts, src/styleguide/controls.ts, surround-pods.ts and,
 * through the shell src/meters/pod22.ts, the module faces.
 */

import { Pod22View } from './pod22-view';
import type { XtmModel } from '../../src/models/xtm-model';
import { pairFrame, type ChannelLevels } from './pair-frame';

// pairFrame and ChannelLevels moved to pair-frame.ts. This file re-exports them, so the imports stay the same.
export { pairFrame, type ChannelLevels } from './pair-frame';

/** The geometry (SVG units = px at 1:1): the segment pitch. */
const PITCH = 5;
/** The segment height. */
const SEG_H = 4;
/**
 * The bar width. Why: wide bars with a small scale next to each pair (user, 2026-12-04: "should be wider … more like
 * this with some numbers small ones": an 8-channel LED meter, two bars for each pair, small numbers between the pairs).
 */
const BAR_W = 13;
/** The gap between the two bars of a pair. */
const BAR_GAP = 4;
/** The width of the scale column. */
const SCALE_W = 14;
/** The margin at the top. */
const TOP = 3;
/** The scale marks next to the bars: each second step, small. */
const MARKS = new Set(['PK', '+14', '+12', '+10', '+8', '+6', '+4', '+2', '0', '-2', '-4', '-6', '-8', '-10', '-12', '-14', '-16', '-20', '-24', '-28', '-36']);
/** The font size of the scale marks. */
const MARK_FONT = 4.2;
/**
 * The scale marks of the wide bars (the 5.1 strip). Why: wide bars are in a short space: bigger type, fewer numbers,
 * space between them, the numbers on the two sides of the pair (user, 2026-12-05: "the number can be on both sides of
 * the meter and less digits … the 32ME and AMS81 is smaller number of elements").
 */
const WIDE_MARKS = new Set(['PK', '+6', '0', '-6', '-12', '-36']);
/** The 16 segments of the wide bars, not the POD-22's 41. The others are not drawn, so they never come on. */
const WIDE_SEGS = new Set(['PK', '+12', '+8', '+6', '+4', '+2', '0', '-2', '-4', '-6', '-8', '-10', '-12', '-20', '-28', '-36']);
/** The font size, scale width, pitch and segment height of the wide bars. */
const WIDE_FONT = 9, WIDE_SCALE_W = 20, WIDE_PITCH = 8, WIDE_SEG_H = 6;

/** A micro POD-22: a stereo pair or one bar, with the POD-22's runtime and a small shell. Why: one meter for each channel strip. */
export class Pod22Micro extends Pod22View {
  /**
   * labels: a stereo pair (two bars, the scale next to them), or one channel: one bar, no scale and no legend (the strip
   * shows the channel; the segment colours show the level). `barW`: the width of the bars (the 5.1 strip's are wider,
   * user 2026-12-04: "each needs to be wider"). Why: the standard range and the VU scale mode suit a small bar.
   */
  constructor(container: HTMLElement | null, readonly labels: [string, string] | [string], private barW = BAR_W) {
    super(container);
    this.extendedLed22 = false;
    this.scaleMode = 'vu';
  }

  /** True for one bar. */
  private get mono(): boolean { return this.labels.length === 1; }
  /** True for the wide bars of the 5.1 strip. */
  private get wide(): boolean { return this.barW > BAR_W; }
  /** The width of the SVG. */
  get W(): number { return this.mono ? this.barW : 2 * this.barW + BAR_GAP + (this.wide ? 2 * WIDE_SCALE_W : SCALE_W); }
  /** The height of the SVG. */
  get H(): number { return TOP + this.segs.length * this.pitch + (this.mono ? TOP : this.wide ? 16 : 12); }
  /** The segment pitch for this bar width. */
  private get pitch(): number { return this.wide ? WIDE_PITCH : PITCH; }
  /** The segment height for this bar width. */
  private get segH(): number { return this.wide ? WIDE_SEG_H : SEG_H; }
  /** The segments that are drawn, the top (PK) first: all of them, or the sixteen of the wide strip. Kept after the first call. */
  private _segs: number[] | null = null;
  private get segs(): number[] {
    if (this._segs) return this._segs;
    const all: number[] = [];
    for (let p = this.maxP; p >= this.minP; p--) if (!this.wide || WIDE_SEGS.has(this.SCALE[p - this.minP] ?? '')) all.push(p);
    return (this._segs = all);
  }

  /** Gives the centre y of segment p: 0 VU high on the bar, PK at the top. */
  private segY(p: number): number { return TOP + this.segs.indexOf(p) * this.pitch + this.segH / 2; }

  /** Gives the SVG of the micro shell. Why: one tooltip for the meter, not a <title> on each segment (XTM#65: 5 000 of them on the transmitters' page). */
  override buildShell(): string {
    const h = this.H, BAR_W = this.barW, SEG_H = this.segH;
    const x0 = this.wide ? WIDE_SCALE_W : 0; // The left scale of the wide strip.
    let s = `<svg class="p22m" viewBox="0 0 ${this.W} ${h}" width="${this.W}" height="${h}" role="img" aria-label="POD-22 ${this.labels.join(' / ')}" style="display:block"><title>POD-22 ${this.labels.join(' / ')}</title>
      <rect class="p22-bg" width="${this.W}" height="${h}" fill="#08090b"/>`;
    for (let row = 0; row < this.labels.length; row++) {
      const x = x0 + row * (BAR_W + BAR_GAP);
      for (const p of this.segs) {
        const y = this.segY(p) - SEG_H / 2;
        s += `<rect x="${x}" y="${y}" width="${BAR_W}" height="${SEG_H}" rx="0.6" fill="#06080a"/>
          <rect id="pod_led_${row}_${p}" x="${x + 0.5}" y="${y + 0.5}" width="${BAR_W - 1}" height="${SEG_H - 1}" rx="0.5" fill="#111317" opacity="0.15"/>`;
      }
      if (!this.mono) s += `<text class="p22-legend" x="${x + BAR_W / 2}" y="${h - 3}" text-anchor="middle" font-size="${this.wide ? WIDE_FONT : 5.5}" font-weight="700" fill="#cfd5db" font-family="Helvetica, Arial, sans-serif">${this.labels[row]}</text>`;
    }
    if (this.mono) return s + '</svg>';
    const marks = this.wide ? WIDE_MARKS : MARKS;
    // The scale at the right of the pair, and in the wide strip also at the left.
    const xs = this.wide ? [WIDE_SCALE_W / 2, x0 + 2 * BAR_W + BAR_GAP + WIDE_SCALE_W / 2] : [2 * BAR_W + BAR_GAP + SCALE_W / 2];
    this.SCALE.forEach((lb, i) => {
      const p = this.minP + i;
      if (!marks.has(lb) || !this.segs.includes(p)) return;
      for (const sx of xs) s += `<text class="p22-legend" x="${sx}" y="${this.segY(p)}" dominant-baseline="central" text-anchor="middle" font-size="${this.wide ? WIDE_FONT : MARK_FONT}" font-weight="700" fill="${this.scaleNumColor(p)}" font-family="ui-monospace, monospace">${lb}</text>`;
    });
    return s + '</svg>';
  }
}

/** A model that is always on. Why: the micro bars have no POWER switch. */
const POWERED = { power: true } as unknown as XtmModel;

/**
 * Four micro POD-22s side by side for CH1 … CH8 (stereo spacing between the pairs), or one bar in each
 * `[data-meter-ch]` slot of the host (the AMS-81: a meter next to each fader). With `pairs`, it uses the slots two at a
 * time, as the 5.1 strip draws them: wide bars, PK +6 0 −6 −12 −36 on the two sides of each pair (user, 2026-12-06, of
 * the ABS-1s: "the meters … should be more like the lower number on the other").
 * Why: one call gives an N-channel meter to each transmitter, receiver and module face.
 */
export class Pod22Rack8 {
  /** The micro POD-22s. */
  private pods: Pod22Micro[] = [];
  /** Without `pairs`, in slots: the channel of each one-bar pod. */
  private chans: number[] = [];
  /** With `pairs`: the two channels of each pod. */
  private duo: [number, number][] = [];

  /** Builds the pods in the host: wide pairs in the slots, one bar in each slot, or four pairs. Why: the three layouts. */
  constructor(host: HTMLElement, channels = 8, pairs = false) {
    const slots = [...host.querySelectorAll<HTMLElement>('[data-meter-ch]')];
    if (slots.length && pairs) {
      const ch = slots.map((c) => +c.dataset.meterCh!);
      host.innerHTML = '';
      host.classList.add('p22m-wide');
      for (let k = 0; k < ch.length; k += 2) {
        const a = ch[k]!, b = ch[k + 1] ?? a;
        const cell = document.createElement('div');
        cell.className = 'p22m-pair';
        host.appendChild(cell);
        this.duo.push([a, b]);
        this.pods.push(new Pod22Micro(cell, b === a ? [`CH${a + 1}`, `CH${a + 1}`] : [`CH${a + 1}`, `CH${b + 1}`], 26));
      }
      return;
    }
    if (slots.length) {
      for (const cell of slots) {
        const c = +cell.dataset.meterCh!;
        cell.innerHTML = '';
        this.chans.push(c);
        this.pods.push(new Pod22Micro(cell, [`CH${c + 1}`]));
      }
      return;
    }
    host.classList.add('p22m-rack');
    host.innerHTML = '';
    for (let k = 0; k < Math.ceil(channels / 2); k++) {
      const cell = document.createElement('div');
      cell.className = 'p22m-pair';
      host.appendChild(cell);
      this.pods.push(new Pod22Micro(cell, [`CH${2 * k + 1}`, `CH${2 * k + 2}`]));
    }
  }

  /** Draws one frame of each pod from the channel levels (null: no signal). Why: the caller's frame loop. */
  render(lv: ChannelLevels | null): void {
    if (this.duo.length) { this.pods.forEach((pod, k) => pod.render(POWERED, pairFrame(lv, this.duo[k]![0], this.duo[k]![1]))); return; }
    if (this.chans.length) { this.pods.forEach((pod, k) => pod.render(POWERED, pairFrame(lv, this.chans[k]!, this.chans[k]!))); return; }
    this.pods.forEach((pod, k) => pod.render(POWERED, pairFrame(lv, 2 * k, 2 * k + 1)));
  }
}
