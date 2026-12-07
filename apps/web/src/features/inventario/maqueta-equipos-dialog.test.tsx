import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { EquipmentUnit, Producto } from '@sgia/types';

import { MaquetaEquiposDialog } from './components/maqueta-equipos-dialog';

const attachUnit = vi.fn();
const detachUnit = vi.fn();
const attachSupply = vi.fn();
const detachSupply = vi.fn();
const unitParams = vi.fn();

const maqueta: EquipmentUnit = { id: 1, code: 'MAQ-ISD-000001-01', status: 'disponible', product_id: 9 };
const router: EquipmentUnit = {
  id: 2,
  code: 'EQP-ISD-000004-01',
  status: 'en_maqueta',
  product_id: 4,
  product: { id: 4, name: 'Router', brand: 'Cisco', model: 'ISR 2901' },
};
const sw: EquipmentUnit = { id: 3, code: 'EQP-ISD-000005-02', status: 'disponible', product_id: 5, product: { id: 5, name: 'Switch' } };
const cable = { id: 20, nombre: 'Cable UTP', stock: 50, codigoBarras: 'INS-ISD-000001' } as Producto;

vi.mock('@sgia/api-client', () => ({
  useEquipmentUnit: () => ({
    data: { ...maqueta, components: [router], supplies: [{ id: 7, product_id: 20, product_name: 'Cable UTP', quantity: 2 }] },
    isLoading: false,
  }),
  useEquipmentUnits: (params: unknown, options: { enabled: boolean }) => {
    unitParams(params, options);
    return { data: options.enabled ? { data: [sw] } : undefined, isFetching: false };
  },
  useProducts: (_params: unknown, options: { enabled: boolean }) => ({
    data: options.enabled ? { data: [cable] } : undefined,
    isFetching: false,
  }),
  useAttachEquipmentUnitComponents: () => ({ mutateAsync: attachUnit, isPending: false }),
  useDetachEquipmentUnitComponent: () => ({ mutateAsync: detachUnit, isPending: false }),
  useAttachScaleModelSupply: () => ({ mutateAsync: attachSupply, isPending: false }),
  useDetachScaleModelSupply: () => ({ mutateAsync: detachSupply, isPending: false }),
}));

describe('MaquetaEquiposDialog', () => {
  beforeEach(() => {
    for (const fn of [attachUnit, detachUnit, attachSupply, detachSupply]) fn.mockReset().mockResolvedValue({});
    unitParams.mockReset();
  });

  it('lista equipos (con marca y modelo) e insumos y permite quitarlos', async () => {
    render(<MaquetaEquiposDialog unit={maqueta} canWrite onClose={vi.fn()} />);
    expect(screen.getByText(/Cisco · ISR 2901/)).toBeTruthy();
    expect(screen.getByText('× 2')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: `Quitar ${router.code} de la maqueta` }));
    await waitFor(() => expect(detachUnit).toHaveBeenCalledWith({ id: 1, componentId: 2 }));
    // El insumo pregunta qué pasó: vuelve al stock o se gastó.
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Cable UTP de la maqueta' }));
    expect(detachSupply).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Se gastaron' }));
    await waitFor(() => expect(detachSupply).toHaveBeenCalledWith({ id: 1, supplyId: 7, outcome: 'gastado' }));
  });

  it('monta un equipo disponible y usa un insumo con su cantidad', async () => {
    render(<MaquetaEquiposDialog unit={maqueta} canWrite onClose={vi.fn()} />);
    expect(unitParams).toHaveBeenLastCalledWith(expect.anything(), { enabled: false });
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'EQP' } });
    expect(unitParams).toHaveBeenLastCalledWith(
      { product_type: 'equipo', status: 'disponible', search: 'EQP', per_page: 8 },
      { enabled: true },
    );
    fireEvent.click(screen.getByRole('button', { name: `Agregar ${sw.code} a la maqueta` }));
    await waitFor(() => expect(attachUnit).toHaveBeenCalledWith({ id: 1, unitIds: [3] }));

    fireEvent.click(screen.getByRole('tab', { name: 'Insumos' }));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'cable' } });
    fireEvent.change(screen.getByLabelText('Cantidad de Cable UTP'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar Cable UTP a la maqueta' }));
    await waitFor(() => expect(attachSupply).toHaveBeenCalledWith({ id: 1, productId: 20, quantity: 3 }));
  });

  it('sin permiso de escritura solo muestra la lista', () => {
    render(<MaquetaEquiposDialog unit={maqueta} canWrite={false} onClose={vi.fn()} />);
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByRole('button', { name: /Quitar/ })).toBeNull();
  });
});
