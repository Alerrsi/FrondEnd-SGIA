import { describe, expect, it } from 'vitest';
import type { PurchaseRequestItem, PurchaseRequestQuotation } from '@sgia/types';

import { compareQuotations } from './lib/quotation-comparison';

const items = [
  { id: 1, product_id: 1, product_name: 'Switch', quantity: 2 },
  { id: 2, product_id: 2, product_name: 'Cable', quantity: 10 },
] as PurchaseRequestItem[];

const quotation = (id: number, prices: [number, number][]) =>
  ({ id, items: prices.map(([purchase_request_item_id, unit_price]) => ({ purchase_request_item_id, unit_price })) }) as PurchaseRequestQuotation;

describe('compareQuotations', () => {
  it('suma puntos por cotizar y por precio menor, y resta por cada falla', () => {
    const [a, b, c] = compareQuotations(items, [
      quotation(1, [[1, 100], [2, 50]]),
      quotation(2, [[1, 100]]),
      quotation(3, [[1, 200], [2, 40]]),
    ]);

    expect([a!.points, a!.failures]).toEqual([4, 0]); // (1+2) + 1
    expect([b!.points, b!.failures]).toEqual([2, 1]); // (1+2) - 1; el empate suma
    expect([c!.points, c!.failures]).toEqual([4, 0]); // 1 + (1+2)
    expect(b!.cells[1]).toEqual({ price: null, lowest: false });
  });
});
