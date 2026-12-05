import { describe, expect, it } from 'vitest';

import { compareWithOrder } from '@/features/ingresos-factura/lib/compare-with-order';

const order = [
  { product_id: 1, name: 'Pila AA', quantity: 40, unit_price: 450 },
  { product_id: 2, name: 'Pila 9V', quantity: 10, unit_price: 1900 },
  { product_id: 3, name: 'Pila C', quantity: 5, unit_price: 1200 },
];

describe('compareWithOrder', () => {
  it('marca coincidencias, diferencias, productos fuera de la OC, faltantes y sin asociar', () => {
    const result = compareWithOrder(
      [
        { product_id: 1, name: 'Pila AA', quantity: 40, unit_price: 450 },
        { product_id: 2, name: 'Pila 9V', quantity: 10, unit_price: 2100 },
        { product_id: 9, name: 'Pila AAA', quantity: 20, unit_price: 400 },
        { product_id: Number.NaN, name: 'FLETE', quantity: 1, unit_price: 100 },
      ],
      order,
    );

    expect(result.lines.map((l) => [l.name, l.status])).toEqual([
      ['Pila AA', 'match'],
      ['Pila 9V', 'diff'],
      ['Pila AAA', 'extra'],
      ['Pila C', 'missing'],
      ['FLETE', 'unassigned'],
    ]);
    expect(result.orderTotal).toBe(40 * 450 + 10 * 1900 + 5 * 1200);
    expect(result.invoiceTotal).toBe(40 * 450 + 10 * 2100 + 20 * 400 + 100);
    expect(result.differences).toBe(3);
  });

  it('suma las líneas repetidas de un producto antes de comparar', () => {
    const result = compareWithOrder(
      [
        { product_id: 1, name: 'Pila AA', quantity: 25, unit_price: 450 },
        { product_id: 1, name: 'Pila AA', quantity: 15, unit_price: 450 },
      ],
      order.slice(0, 1),
    );

    expect(result.lines).toEqual([
      expect.objectContaining({ status: 'match', invoice: { quantity: 40, unitPrice: 450, subtotal: 18_000 } }),
    ]);
    expect(result.differences).toBe(0);
  });

  it('no compara el precio si la OC no lo trae', () => {
    const result = compareWithOrder([{ product_id: 1, name: 'Pila AA', quantity: 40, unit_price: 999 }], [
      { product_id: 1, quantity: 40, unit_price: null },
    ]);

    expect(result.lines[0]?.status).toBe('match');
  });
});
