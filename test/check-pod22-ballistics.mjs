/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * Checks the POD-22 DIP switches in computeLit (POD22#1): BS1 (peak hold) and BS0 (the decay type).
 *
 * Why: BS1 did nothing (the hold dot always showed), and the decay used the IEC/DIN PPM (Peak Programme Meter) rates,
 * not the POD-22 rates (24 decibels in 3.0 seconds for Type 2, 24 decibels in 1.5 seconds for Type 1). This check runs
 * computeLit on a model state, without a DOM (Document Object Model).
 * Run: node SUB MODULE - POD22.WBSps.ca/test/check-pod22-ballistics.mjs (from the XTM (Ward-Beck XTM console); module-test.mjs runs
 * it).
 */
import { build } from 'rolldown';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Builds one TypeScript file of this repository and imports it. Why: node cannot import the TypeScript directly. */
async function load(file) {
  const out = await build({ input: join(repository, 'web', 'pod22', file), write: false, output: { format: 'esm' }, logLevel: 'silent' });
  return import(`data:text/javascript;base64,${Buffer.from(out.output[0].code).toString('base64')}`);
}
const ballistics = await load('ballistics.ts');
const scale = await load('scale.ts');

/** Gives a runtime state as the view gives it (the standard range, the VU (Volume Unit) scale mode). */
function state(peakHold, decayType) {
  return {
    lowestPosition: scale.firstPosition(false), highestPosition: scale.lastPosition(false), SCALE: scale.scaleFor(false), extendedLed22: false,
    scaleMode: 'vu', decayType, peakHold, smoothDecibels: [-100, -100], heldPeak: [-1, -1], holdTimer: [0, 0],
    decibelsToSegmentIndex: (decibels) => scale.decibelsToSegmentIndex(decibels, false, scale.thresholdsFor(false)),
  };
}
/** Gives a frame of levels: the decibels full scale (VU mode: +18 = the bar decibels) and the PPM decibels of the hold. */
const frame = (dbfs, ppm) => ({ dbfs: [dbfs, dbfs], ppmDecibels: [ppm, ppm], peak: [false, false] });
/** Gives the highest lit position of row 0, or -Infinity. */
const top = (lit) => Math.max(-Infinity, ...Object.entries(lit[0]).filter(([, isLit]) => isLit).map(([position]) => Number(position)));

const bad = [];
const frameSeconds = 1 / 60;

// BS1: after a burst at +6, the bar falls to -20; the hold dot stays above the bar only when BS1 is on.
for (const hold of [true, false]) {
  const meter = state(hold, 'type2');
  for (let frameIndex = 0; frameIndex < 10; frameIndex++) ballistics.computeLit(meter, frame(-12, 6), true, frameSeconds);
  let lit;
  for (let frameIndex = 0; frameIndex < 20; frameIndex++) lit = ballistics.computeLit(meter, frame(-90, -90), true, frameSeconds);
  const barTop = meter.lowestPosition + meter.decibelsToSegmentIndex(meter.smoothDecibels[0]);
  const dotAbove = top(lit) > barTop;
  if (hold && !dotAbove) bad.push('BS1 on: no hold dot above the bar after a burst');
  if (!hold && dotAbove) bad.push(`BS1 off: a segment above the bar is lit (${top(lit)} > ${barTop})`);
  if (!hold && (meter.heldPeak[0] !== -1 || meter.holdTimer[0] !== 0)) bad.push('BS1 off: the hold state is not reset');
}

// BS0: a fall of 24 decibels (0 to -24) takes 3.0 seconds for Type 2 and 1.5 seconds for Type 1.
for (const [type, seconds] of [['type2', 3.0], ['type1', 1.5]]) {
  const meter = state(true, type);
  meter.smoothDecibels = [0, 0];
  const step = 0.01;
  let elapsed = 0;
  while (meter.smoothDecibels[0] > -24 + 1e-9 && elapsed < 10) { ballistics.computeLit(meter, frame(-200, -90), true, step); elapsed += step; }
  if (Math.abs(elapsed - seconds) > 0.02) bad.push(`${type}: 24 dB falls in ${elapsed.toFixed(2)} s, not ${seconds} s`);
}

if (bad.length) { console.error(`FAILED: ${bad.join('; ')}`); process.exit(1); }
console.log('POD-22 ballistics: BS1 off = no hold dot, BS1 on = hold dot; Type 2 = 24 dB in 3.0 s, Type 1 = 24 dB in 1.5 s');
