import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { OrderScan } from '@sgia/types';

import { OrderComparison } from '@/features/solicitudes-compra/components/order-panel';

const scan: OrderScan = {
  order_number: 'IP8344',
  readable: true,
  supplier: { expected: 'Zenner SpA', detected: 'Zenner SpA', matches: true },
  items: [
    { purchase_request_item_id: 1, product_name: 'Tarjeta Profibus', detected_name: 'TARJETA DE INTERCONEXION PROFIBUS' },
    { purchase_request_item_id: 2, product_name: 'Cable UTP Cat6', detected_name: null },
  ],
  matches: false,
};

describe('OrderComparison', () => {
  it('con diferencias muestra qué falta y pide confirmar', async () => {
    const onConfirm = vi.fn();
    render(<OrderComparison scan={scan} code="SC-2026-0011" confirmed={false} onConfirm={onConfirm} disabled={false} />);

    expect(screen.getByText('No aparece en la OC')).toBeTruthy();
    expect(screen.getByLabelText('No coincide')).toBeTruthy();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Revisé el archivo y es la OC de SC-2026-0011' }));
    expect(onConfirm).toHaveBeenCalledWith(true);
  });

  it('si todo coincide no pide confirmar', () => {
    const ok: OrderScan = { ...scan, items: scan.items.slice(0, 1), matches: true };
    render(<OrderComparison scan={ok} code="SC-2026-0011" confirmed={false} onConfirm={vi.fn()} disabled={false} />);

    expect(screen.getByText('La OC corresponde a SC-2026-0011.')).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('con otro proveedor lo nombra', () => {
    const other: OrderScan = { ...scan, supplier: { expected: 'Zenner SpA', detected: 'Microtec Ltda', matches: false } };
    render(<OrderComparison scan={other} code="SC-2026-0011" confirmed={false} onConfirm={vi.fn()} disabled={false} />);

    expect(screen.getByText('La OC es de Microtec Ltda, no de Zenner SpA')).toBeTruthy();
  });
});
