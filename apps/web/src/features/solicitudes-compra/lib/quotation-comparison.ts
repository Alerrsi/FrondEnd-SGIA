import type { PurchaseRequestItem, PurchaseRequestQuotation } from '@sgia/types';

// Puntos por ítem (docs/cotizaciones-lectura-comparacion.md): ayudan a comparar, no eligen.
export const POINTS = { quoted: 1, lowest: 2, missing: -1 } as const;

export interface ComparisonCell {
  price: number | null;
  lowest: boolean;
}

export interface SupplierScore {
  quotation: PurchaseRequestQuotation;
  /** Mismo orden que los ítems de la solicitud. */
  cells: ComparisonCell[];
  points: number;
  failures: number;
}

export function compareQuotations(
  items: PurchaseRequestItem[],
  quotations: PurchaseRequestQuotation[],
): SupplierScore[] {
  const priceOf = (q: PurchaseRequestQuotation, itemId: number) =>
    q.items.find((i) => i.purchase_request_item_id === itemId)?.unit_price ?? null;
  const minimums = items.map((item) => {
    const prices = quotations.map((q) => priceOf(q, item.id)).filter((p): p is number => p !== null);
    return prices.length ? Math.min(...prices) : null;
  });

  return quotations.map((quotation) => {
    let points = 0;
    let failures = 0;
    const cells = items.map((item, index) => {
      const price = priceOf(quotation, item.id);
      if (price === null) {
        failures += 1;
        points += POINTS.missing;
        return { price, lowest: false };
      }
      const lowest = price === minimums[index];
      points += POINTS.quoted + (lowest ? POINTS.lowest : 0);
      return { price, lowest };
    });
    return { quotation, cells, points, failures };
  });
}
