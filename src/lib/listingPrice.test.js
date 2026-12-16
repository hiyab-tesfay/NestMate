import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMonthlyRent } from './listingPrice.js';

test('rent accepts whole dollars with an optional currency sign and valid grouping', () => {
  for (const value of ['1800', '$1800', '1,800', '$1,800', ' $1,800.00 ']) {
    assert.equal(parseMonthlyRent(value), 1800);
  }
  assert.equal(parseMonthlyRent('$1,000,000'), 1_000_000);
});

test('rent rejects malformed, nonpositive, fractional, and out-of-range amounts', () => {
  for (const value of ['', ' ', '$$1800', '1$800', '1,80,0', ',1800', '1e3',
    '0x100', 'Infinity', '1800.50', '-1800', '0', '2147483648', '1800<script>']) {
    assert.equal(parseMonthlyRent(value), null, value);
  }
});
