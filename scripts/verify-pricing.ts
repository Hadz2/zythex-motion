/** Verifies the integer-cent pricing maths used by the Checkout ad. */
import assert from 'node:assert/strict';
import { computeBreakdown, formatCents, fillTemplate } from '../src/utils/pricing.ts';

const b = computeBreakdown([3995, 5995], 25);
assert.equal(b.subtotalCents, 9990);
assert.equal(b.savingsCents, 2498);
assert.equal(b.totalCents, 7492);
assert.equal(formatCents(b.subtotalCents), '$99.90');
assert.equal(formatCents(b.savingsCents), '$24.98');
assert.equal(formatCents(b.totalCents), '$74.92');
assert.equal(fillTemplate('You save {savings} — {pct}% off', b, '$'), 'You save $24.98 — 25% off');
// Edge cases
assert.deepEqual(computeBreakdown([1000], 0), { subtotalCents: 1000, savingsCents: 0, totalCents: 1000, percent: 0 });
assert.deepEqual(computeBreakdown([1000], 100), { subtotalCents: 1000, savingsCents: 1000, totalCents: 0, percent: 100 });
assert.equal(computeBreakdown([1], 50).savingsCents, 1); // half-up
assert.equal(computeBreakdown([123456], 10).savingsCents, 12346);
assert.equal(formatCents(123456789), '$1,234,567.89');
assert.equal(computeBreakdown([999], 150).percent, 100);
console.log('✓ pricing: $39.95 + $59.95 = $99.90 − 25% ($24.98) = $74.92  (all assertions passed)');
