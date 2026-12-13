/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * Checks the POD-22 DIP switches in computeLit (POD22#1): BS1 (peak hold) and BS0 (the decay type).
 *
 * Why: BS1 did nothing (the hold dot always showed), and the decay used the IEC/DIN PPM rates, not the POD-22 rates
 * (24 dB in 3.0 s for Type 2, 24 dB in 1.5 s for Type 1). This check runs computeLit on a model state, without a DOM.
 * Run: node POD22.WBSps.ca/test/check-pod22-ballistics.mjs (from the XTM; module-test.mjs runs it).
 */
import { build } from 'rolldown';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Builds one TS file of this repo and imports it. Why: node cannot import the TS directly. */
async function load(file) {
  const out = await build({ input: join(repo, 'web', 'pod22', file), write: false, output: { format: 'esm' }, logLevel: 'silent' });
  return import(`data:text/javascript;base64,${Buffer.from(out.output[0].code).toString('base64')}`);
}
const B = await load('ballistics.ts');
const S = await load('scale.ts');

/** Gives a runtime state as the view gives it (the standard range, the VU scale mode). */
function state(peakHold, decayType) {
  return {
    minP: S.minPos(false), maxP: S.maxPos(false), SCALE: S.scaleFor(false), extendedLed22: false,
    scaleMode: 'vu', decayType, peakHold, smoothDb: [-100, -100], heldPeak: [-1, -1], holdTimer: [0, 0],
    dbToSegmentIndex: (db) => S.dbToSegmentIndex(db, false, S.thresholdsFor(false)),
  };
}
/** Gives a frame of levels: the dBFS (VU mode: +18 = the bar dB) and the PPM dB of the hold. */
const frame = (dbfs, ppm) => ({ dbfs: [dbfs, dbfs], ppmDb: [ppm, ppm], peak: [false, false] });
/** Gives the highest lit position of row 0, or -Infinity. */
const top = (lit) => Math.max(-Infinity, ...Object.entries(lit[0]).filter(([, v]) => v).map(([p]) => Number(p)));

const bad = [];
const dt = 1 / 60;

// BS1: after a burst at +6, the bar falls to -20; the hold dot stays above the bar only when BS1 is on.
for (const hold of [true, false]) {
  const st = state(hold, 'type2');
  for (let i = 0; i < 10; i++) B.computeLit(st, frame(-12, 6), true, dt);
  let lit;
  for (let i = 0; i < 20; i++) lit = B.computeLit(st, frame(-90, -90), true, dt);
  const barTop = st.minP + st.dbToSegmentIndex(st.smoothDb[0]);
  const dotAbove = top(lit) > barTop;
  if (hold && !dotAbove) bad.push('BS1 on: no hold dot above the bar after a burst');
  if (!hold && dotAbove) bad.push(`BS1 off: a segment above the bar is lit (${top(lit)} > ${barTop})`);
  if (!hold && (st.heldPeak[0] !== -1 || st.holdTimer[0] !== 0)) bad.push('BS1 off: the hold state is not reset');
}

// BS0: a fall of 24 dB (0 to -24) takes 3.0 s for Type 2 and 1.5 s for Type 1.
for (const [type, secs] of [['type2', 3.0], ['type1', 1.5]]) {
  const st = state(true, type);
  st.smoothDb = [0, 0];
  const step = 0.01;
  let t = 0;
  while (st.smoothDb[0] > -24 + 1e-9 && t < 10) { B.computeLit(st, frame(-200, -90), true, step); t += step; }
  if (Math.abs(t - secs) > 0.02) bad.push(`${type}: 24 dB falls in ${t.toFixed(2)} s, not ${secs} s`);
}

if (bad.length) { console.error(`FAILED: ${bad.join('; ')}`); process.exit(1); }
console.log('POD-22 ballistics: BS1 off = no hold dot, BS1 on = hold dot; Type 2 = 24 dB in 3.0 s, Type 1 = 24 dB in 1.5 s');
