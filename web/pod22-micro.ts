/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The micro stereo POD-22: the POD-22 vertical and small, as the AMS-81's bar meters (AMS8-1A front panel: two bars
 * for each pair, the scale next to them, the channel numbers at the bottom). Only the shell is new. The scale, the
 * colours, the ballistics, the peak hold and the DOM (Document Object Model) updater are the POD-22's.
 *
 * Pod22Rack8 puts four of them side by side (stereo spacing) for an 8-channel flow. When its host has
 * `[data-meter-ch]` slots (the AMS-81's channel strips), it puts one bar for each channel next to each fader.
 * Why: the transmitters, the receivers, the AMS-81 and many module faces show their channels on the same bars.
 * Used by: the XTM (Ward-Beck XTM console)'s src/app.ts, src/views/data-stream-view.ts, src/styleguide/controls.ts, surround-pods.ts and,
 * through the shell src/meters/pod22.ts, the module faces.
 */

import { Pod22View } from './pod22-view';
import type { XtmModel } from '../../src/models/xtm-model';
import { pairFrame, type ChannelLevels } from './pair-frame';

// pairFrame and ChannelLevels moved to pair-frame.ts. This file re-exports them, so the imports stay the same.
export { pairFrame, type ChannelLevels } from './pair-frame';

/** The geometry (SVG (Scalable Vector Graphics) units = pixels at 1:1): the segment pitch. */
const PITCH = 5;
/** The segment height. */
const SEGMENT_HEIGHT = 4;
/**
 * The bar width. Why: wide bars with a small scale next to each pair (user, 2026-12-04: "should be wider … more like
 * this with some numbers small ones": an 8-channel LED meter, two bars for each pair, small numbers between the pairs).
 */
const BAR_WIDTH = 13;
/** The gap between the two bars of a pair. */
const BAR_GAP = 4;
/** The width of the scale column. */
const SCALE_WIDTH = 14;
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
const WIDE_SEGMENTS = new Set(['PK', '+12', '+8', '+6', '+4', '+2', '0', '-2', '-4', '-6', '-8', '-10', '-12', '-20', '-28', '-36']);
/** The font size, scale width, pitch and segment height of the wide bars. */
const WIDE_FONT = 9, WIDE_SCALE_WIDTH = 20, WIDE_PITCH = 8, WIDE_SEGMENT_HEIGHT = 6;

/** A micro POD-22: a stereo pair or one bar, with the POD-22's runtime and a small shell. Why: one meter for each channel strip. */
export class Pod22Micro extends Pod22View {
  /**
   * labels: a stereo pair (two bars, the scale next to them), or one channel: one bar, no scale and no legend (the strip
   * shows the channel; the segment colours show the level). `barWidth`: the width of the bars (the 5.1 strip's are
   * wider, user 2026-12-04: "each needs to be wider"). Why: the standard range and the VU (Volume Unit) scale mode suit
   * a small bar.
   */
  constructor(container: HTMLElement | null, readonly labels: [string, string] | [string], private barWidth = BAR_WIDTH, private coarse = false) {
    super(container);
    this.extendedLed22 = false;
    this.scaleMode = 'vu';
  }

  /** True for one bar. */
  private get mono(): boolean { return this.labels.length === 1; }
  /** True for the wide bars of the 5.1 strip. */
  private get wide(): boolean { return this.barWidth > BAR_WIDTH; }
  /** The width of the SVG. */
  get svgWidth(): number { return this.mono ? this.barWidth : 2 * this.barWidth + BAR_GAP + (this.wide ? 2 * WIDE_SCALE_WIDTH : SCALE_WIDTH); }
  /** The height of the SVG. */
  get svgHeight(): number { return TOP + this.segments.length * this.pitch + (this.mono ? TOP : this.wide ? 16 : 12); }
  /** The segment pitch for this bar width. */
  private get pitch(): number { return this.wide || this.coarse ? WIDE_PITCH : PITCH; }
  /** The segment height for this bar width. */
  private get segmentHeight(): number { return this.wide || this.coarse ? WIDE_SEGMENT_HEIGHT : SEGMENT_HEIGHT; }
  /** The segments that are drawn, the top (the peak lamp) first: all of them, or the sixteen of the wide strip.
   *  Kept after the first call. */
  private drawnSegments: number[] | null = null;
  private get segments(): number[] {
    if (this.drawnSegments) return this.drawnSegments;
    const all: number[] = [];
    for (let position = this.highestPosition; position >= this.lowestPosition; position--) if (!(this.wide || this.coarse) || WIDE_SEGMENTS.has(this.SCALE[position - this.lowestPosition] ?? '')) all.push(position);
    return (this.drawnSegments = all);
  }

  /** Gives the centre of segment `position` down the bar: 0 VU high on the bar, the peak lamp at the top. */
  private segmentMiddle(position: number): number { return TOP + this.segments.indexOf(position) * this.pitch + this.segmentHeight / 2; }

  /** Gives the SVG of the micro shell. Why: one tooltip for the meter, not a <title> on each segment (XTM#65: 5 000 of them on the transmitters' page). */
  override buildShell(): string {
    const height = this.svgHeight, BAR_WIDTH = this.barWidth, SEGMENT_HEIGHT = this.segmentHeight;
    const scaleLeft = this.wide ? WIDE_SCALE_WIDTH : 0; // The left scale of the wide strip.
    let svg = `<svg class="p22m" viewBox="0 0 ${this.svgWidth} ${height}" width="${this.svgWidth}" height="${height}" role="img" aria-label="POD-22 ${this.labels.join(' / ')}" style="display:block"><title>POD-22 ${this.labels.join(' / ')}</title>
      <rect class="p22-bg" width="${this.svgWidth}" height="${height}" fill="#08090b"/>`;
    for (let row = 0; row < this.labels.length; row++) {
      const left = scaleLeft + row * (BAR_WIDTH + BAR_GAP);
      for (const position of this.segments) {
        const top = this.segmentMiddle(position) - SEGMENT_HEIGHT / 2;
        svg += `<rect x="${left}" y="${top}" width="${BAR_WIDTH}" height="${SEGMENT_HEIGHT}" rx="0.6" fill="#06080a"/>
          <rect id="pod_led_${row}_${position}" x="${left + 0.5}" y="${top + 0.5}" width="${BAR_WIDTH - 1}" height="${SEGMENT_HEIGHT - 1}" rx="0.5" fill="#111317" opacity="0.15"/>`;
      }
      if (!this.mono) svg += `<text class="p22-legend" x="${left + BAR_WIDTH / 2}" y="${height - 3}" text-anchor="middle" font-size="${this.wide ? WIDE_FONT : 5.5}" font-weight="700" fill="#cfd5db" font-family="Helvetica, Arial, sans-serif">${this.labels[row]}</text>`;
    }
    if (this.mono) return svg + '</svg>';
    const marks = this.wide ? WIDE_MARKS : MARKS;
    // The scale at the right of the pair, and in the wide strip also at the left.
    const scaleCentres = this.wide ? [WIDE_SCALE_WIDTH / 2, scaleLeft + 2 * BAR_WIDTH + BAR_GAP + WIDE_SCALE_WIDTH / 2] : [2 * BAR_WIDTH + BAR_GAP + SCALE_WIDTH / 2];
    this.SCALE.forEach((label, index) => {
      const position = this.lowestPosition + index;
      if (!marks.has(label) || !this.segments.includes(position)) return;
      for (const centre of scaleCentres) svg += `<text class="p22-legend" x="${centre}" y="${this.segmentMiddle(position)}" dominant-baseline="central" text-anchor="middle" font-size="${this.wide ? WIDE_FONT : MARK_FONT}" font-weight="700" fill="${this.scaleNumberColor(position)}" font-family="ui-monospace, monospace">${label}</text>`;
    });
    return svg + '</svg>';
  }
}

/** A model that is always on. Why: the micro bars have no POWER switch. */
const POWERED = { power: true } as unknown as XtmModel;

/**
 * Four micro POD-22s side by side for channels 1 … 8 (CH1 … CH8 on the legends; stereo spacing between the pairs), or
 * one bar in each `[data-meter-ch]` slot of the host (the AMS-81: a meter next to each fader). With `pairs`, it uses the
 * slots two at a time, as the 5.1 strip draws them: wide bars, the peak lamp, +6, 0, −6, −12 and −36 on the two sides of each pair (user, 2026-12-06, of
 * the ABS-1s: "the meters … should be more like the lower number on the other").
 * Why: one call gives a meter of any number of channels to each transmitter, receiver and module face.
 */
export class Pod22Rack8 {
  /** The micro POD-22s. */
  private pods: Pod22Micro[] = [];
  /** Without `pairs`, in slots: the channel of each one-bar pod. */
  private channels: number[] = [];
  /** With `pairs`: the two channels of each pod. */
  private duo: [number, number][] = [];

  /** Builds the pods in the host: wide pairs in the slots, one bar in each slot, or four pairs. Why: the three layouts. */
  constructor(host: HTMLElement, channels = 8, pairs = false, coarse = false) {
    const slots = [...host.querySelectorAll<HTMLElement>('[data-meter-ch]')];
    if (slots.length && pairs) {
      const slotChannels = slots.map((slot) => +slot.dataset.meterCh!);
      host.innerHTML = '';
      host.classList.add('p22m-wide');
      for (let index = 0; index < slotChannels.length; index += 2) {
        const left = slotChannels[index]!, right = slotChannels[index + 1] ?? left;
        const cell = document.createElement('div');
        cell.className = 'p22m-pair';
        host.appendChild(cell);
        this.duo.push([left, right]);
        this.pods.push(new Pod22Micro(cell, right === left ? [`CH${left + 1}`, `CH${left + 1}`] : [`CH${left + 1}`, `CH${right + 1}`], 26));
      }
      return;
    }
    if (slots.length) {
      for (const cell of slots) {
        const channel = +cell.dataset.meterCh!;
        cell.innerHTML = '';
        this.channels.push(channel);
        this.pods.push(new Pod22Micro(cell, [`CH${channel + 1}`], BAR_WIDTH, coarse));
      }
      return;
    }
    host.classList.add('p22m-rack');
    host.innerHTML = '';
    for (let pair = 0; pair < Math.ceil(channels / 2); pair++) {
      const cell = document.createElement('div');
      cell.className = 'p22m-pair';
      host.appendChild(cell);
      this.pods.push(new Pod22Micro(cell, [`CH${2 * pair + 1}`, `CH${2 * pair + 2}`]));
    }
  }

  /** Draws one frame of each pod from the channel levels (null: no signal). Why: the caller's frame loop. */
  render(levels: ChannelLevels | null): void {
    if (this.duo.length) { this.pods.forEach((pod, index) => pod.render(POWERED, pairFrame(levels, this.duo[index]![0], this.duo[index]![1]))); return; }
    if (this.channels.length) { this.pods.forEach((pod, index) => pod.render(POWERED, pairFrame(levels, this.channels[index]!, this.channels[index]!))); return; }
    this.pods.forEach((pod, pair) => pod.render(POWERED, pairFrame(levels, 2 * pair, 2 * pair + 1)));
  }
}
