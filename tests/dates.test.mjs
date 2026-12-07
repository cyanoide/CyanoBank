import test from 'node:test';
import assert from 'node:assert/strict';
import { occurrences, nextOccurrence, monthRange } from '../js/dates.js';

const sub = (cycle, start_date, end_date = null) => ({ cycle, start_date, end_date });

test('mensuel le 31 : borné aux mois courts sans dériver', () => {
  assert.deepEqual(occurrences(sub('monthly', '2026-01-31'), '2026-01-01', '2026-04-30'),
    ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
});

test('rien avant la date de début', () => {
  assert.deepEqual(occurrences(sub('monthly', '2026-05-10'), ...monthRange({ y: 2026, m: 3 })), []);
});

test('la date de fin est incluse puis plus rien', () => {
  const s = sub('monthly', '2026-01-15', '2026-03-15');
  assert.deepEqual(occurrences(s, '2026-03-01', '2026-06-30'), ['2026-03-15']);
  assert.equal(nextOccurrence(s, '2026-03-16'), null);
});

test('hebdomadaire loin du début, y compris après un changement d’heure', () => {
  assert.deepEqual(occurrences(sub('weekly', '2026-01-05'), '2026-11-01', '2026-11-30'),
    ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30']);
});

test('trimestriel et annuel (29 février)', () => {
  assert.deepEqual(occurrences(sub('quarterly', '2026-02-10'), '2026-01-01', '2026-12-31'),
    ['2026-02-10', '2026-05-10', '2026-08-10', '2026-11-10']);
  assert.deepEqual(occurrences(sub('yearly', '2024-02-29'), '2026-01-01', '2028-12-31'),
    ['2026-02-28', '2027-02-28', '2028-02-29']);
});

test('prochaine échéance annuelle', () => {
  assert.equal(nextOccurrence(sub('yearly', '2026-03-01'), '2026-03-02'), '2027-03-01');
});
