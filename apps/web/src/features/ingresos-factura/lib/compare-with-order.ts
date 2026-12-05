import type { PurchaseItem } from '@sgia/types';

/** Línea de la factura tal como está en la revisión (o ya confirmada). */
export interface InvoiceLine {
  /** `NaN` mientras el ítem no tiene producto asociado. */
  product_id: number;
  name: string;
  quantity: number;
  unit_price: number;
}

export interface Side {
  quantity: number;
  /** Precio unitario; en la factura, el promedio si el producto viene en varias líneas. */
  unitPrice: number | null;
  subtotal: number;
}

export type ComparisonStatus = 'match' | 'diff' | 'extra' | 'missing' | 'unassigned';

export interface ComparisonLine {
  key: string;
  name: string;
  invoice: Side | null;
  order: Side | null;
  status: ComparisonStatus;
}

export interface OrderComparison {
  lines: ComparisonLine[];
  invoiceTotal: number;
  /** Total de la OC por sus ítems (cantidad × precio), en la misma base que el total de la factura. */
  orderTotal: number;
  /** Líneas que no coinciden; las sin producto asociado no cuentan (aún no se pueden comparar). */
  differences: number;
}

const num = (v: number) => (Number.isFinite(v) ? v : 0);

/**
 * Compara la factura con la OC por producto: suma las líneas de la factura del mismo producto y compara
 * cantidad y precio unitario (redondeado a pesos). Un precio nulo en la OC no se compara.
 */
export function compareWithOrder(
  items: readonly InvoiceLine[],
  orderItems: readonly PurchaseItem[],
): OrderComparison {
  const invoiceByProduct = new Map<number, { name: string; quantity: number; subtotal: number }>();
  const lines: ComparisonLine[] = [];

  items.forEach((it, index) => {
    if (!Number.isFinite(it.product_id)) {
      lines.push({
        key: `unassigned-${index}`,
        name: it.name,
        invoice: { quantity: num(it.quantity), unitPrice: num(it.unit_price), subtotal: num(it.quantity) * num(it.unit_price) },
        order: null,
        status: 'unassigned',
      });
      return;
    }
    const prev = invoiceByProduct.get(it.product_id) ?? { name: it.name, quantity: 0, subtotal: 0 };
    invoiceByProduct.set(it.product_id, {
      name: prev.name,
      quantity: prev.quantity + num(it.quantity),
      subtotal: prev.subtotal + num(it.quantity) * num(it.unit_price),
    });
  });

  const orderByProduct = new Map(
    orderItems.filter((o) => o.product_id != null).map((o) => [o.product_id as number, o]),
  );

  const compared: ComparisonLine[] = [...invoiceByProduct].map(([productId, inv]) => {
    const invoice: Side = {
      quantity: inv.quantity,
      unitPrice: inv.quantity > 0 ? inv.subtotal / inv.quantity : null,
      subtotal: inv.subtotal,
    };
    const o = orderByProduct.get(productId);
    if (!o) return { key: `p-${productId}`, name: inv.name, invoice, order: null, status: 'extra' };

    const order: Side = { quantity: o.quantity, unitPrice: o.unit_price ?? null, subtotal: o.quantity * (o.unit_price ?? 0) };
    const qtyOk = invoice.quantity === order.quantity;
    const priceOk =
      order.unitPrice == null ||
      (invoice.unitPrice != null && Math.round(invoice.unitPrice) === Math.round(order.unitPrice));
    return { key: `p-${productId}`, name: inv.name, invoice, order, status: qtyOk && priceOk ? 'match' : 'diff' };
  });

  const missing: ComparisonLine[] = orderItems
    .filter((o) => o.product_id == null || !invoiceByProduct.has(o.product_id))
    .map((o, index) => ({
      key: `m-${o.product_id ?? `x${index}`}`,
      name: o.name ?? `Producto #${o.product_id}`,
      invoice: null,
      order: { quantity: o.quantity, unitPrice: o.unit_price ?? null, subtotal: o.quantity * (o.unit_price ?? 0) },
      status: 'missing',
    }));

  const all = [...compared, ...missing, ...lines];
  return {
    lines: all,
    invoiceTotal: items.reduce((sum, it) => sum + num(it.quantity) * num(it.unit_price), 0),
    orderTotal: orderItems.reduce((sum, o) => sum + o.quantity * (o.unit_price ?? 0), 0),
    differences: all.filter((l) => l.status !== 'match' && l.status !== 'unassigned').length,
  };
}
