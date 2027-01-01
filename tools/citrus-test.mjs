// Checks the Citrus rules without a browser: node --test tools/citrus-test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../src/citrus/rules.js';

test('a minute started is a minute charged', () => {
  assert.equal(R.fare(0), 1.29); assert.equal(R.fare(20), 1.29); assert.equal(R.fare(20.1), 1.58); assert.equal(R.fare(200), 3.9);
});
test('a hacked bike is free, fast and never flat', () => {
  assert.equal(R.fare(999, true), 0); assert.equal(R.drain(50, 10, { go: true, boost: true, hacked: true }), 50); assert.equal(R.topSpeed({ battery: 0, hacked: true }), R.TOP.hacked);
});
test('boost drains more, and never below nothing', () => {
  assert.ok(R.drain(50, 1, { go: true, boost: true }) < R.drain(50, 1, { go: true })); assert.equal(R.drain(.1, 10, { go: true, boost: true }), 0); assert.equal(R.drain(50, 10, { go: false, boost: true }), 50);
  assert.equal(R.topSpeed({ battery: 0, boost: true }), R.TOP.flat);
});
test('parking', () => { assert.equal(R.parking(0).fine, 20); assert.equal(R.parking(2).fine, 10); assert.equal(R.parking(1, true).fine, 2); assert.equal(R.parking(1, false).fine, 0); });
