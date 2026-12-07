import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convert, known } from '../js/currency.js';

test('la même devise ne change pas le montant', () => {
  assert.equal(convert('12.50', 'CNY', 'CNY'), 12.5);
});

test('conversion aller-retour', () => {
  assert.ok(Math.abs(convert(convert(100, 'USD', 'CNY'), 'CNY', 'USD') - 100) < 1e-9);
});

test('devise absente ou inconnue : euro', () => {
  assert.equal(known(undefined), 'EUR');
  assert.equal(known('GBP'), 'EUR');
  assert.equal(convert(10, undefined, 'EUR'), 10);
});
