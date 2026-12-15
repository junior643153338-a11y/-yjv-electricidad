import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupBy, remaining, roleFlags, totals } from '../model.js';

test('aplica la precisión de las cantidades a entregas parciales', () => {
  assert.equal(remaining('10', '6.25'), 3.75);
  assert.equal(remaining(0.3, 0.1 + 0.2), 0);
});

test('suma en céntimos los importes de varios oficios', () => {
  const items = [{ trade: 'Electricidad', net: '0.10', gross: '0.12' },
    { trade: 'Electricidad', net: '0.20', gross: '0.24' }, { trade: 'Pintura', net: '0.25', gross: '0.30' }];
  const groups = groupBy(items, 'trade');
  assert.deepEqual(totals(groups.get('Electricidad')), { net: 0.3, gross: 0.36 });
  assert.deepEqual(totals(items), { net: 0.55, gross: 0.66 });
  assert.equal(roleFlags.trabajador.buy, undefined);
});
