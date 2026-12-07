import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { EquipmentUnit } from '@sgia/types';

import { ProductoFormDialog } from './components/producto-form-dialog';

const mockCreate = vi.fn();
const pc: EquipmentUnit = { id: 11, code: 'EQP-IC-000003-01', status: 'disponible', product_id: 3, product: { id: 3, name: 'PC Dell' } };

vi.mock('@sgia/api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sgia/api-client')>()),
  useCreateProducto: () => ({ mutateAsync: mockCreate, isPending: false }),
  useUpdateProducto: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUploadProductPhoto: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useLocations: () => ({ data: { data: [{ id: 1, nombre: 'Lab de redes' }] } }),
  useCajones: () => ({ data: { data: [{ id: 7, codigo: 'C-07' }] } }),
  useCategories: () => ({ data: { data: [{ id: 2, name: 'Redes' }] } }),
  useCareers: () => ({ data: { data: [{ id: 3, code: 'IC', name: 'Ciberseguridad' }] } }),
  useOracleCategories: () => ({ data: [], isLoading: false }),
  useCreateOracleCategory: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useEquipmentUnits: (_p: unknown, options: { enabled: boolean }) => ({
    data: options.enabled ? { data: [pc] } : undefined,
    isFetching: false,
  }),
  useProducts: () => ({ data: undefined, isFetching: false }),
}));
vi.mock('@/lib/toast', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const pickType = (label: string) => fireEvent.click(screen.getByRole('radio', { name: new RegExp(`^${label}`) }));

describe('ProductoFormDialog: campos según el tipo', () => {
  beforeEach(() => {
    mockCreate.mockReset().mockResolvedValue({ id: 99 });
  });

  it('insumo pide marca, modelo, códigos y stock; equipo no muestra código de barra', () => {
    render(<ProductoFormDialog open onClose={vi.fn()} producto={null} />);
    expect(screen.getByLabelText('Marca (opcional)')).toBeTruthy();
    expect(screen.getByLabelText('Código de barra / Code128')).toBeTruthy();
    // El código de activo es de equipos y maquetas, no de insumos.
    expect(screen.queryByLabelText('Código de activo (opcional)')).toBeNull();
    expect(screen.getByLabelText(/^Stock mínimo/)).toBeTruthy();
    pickType('Equipo');
    expect(screen.getByLabelText('Marca (opcional)')).toBeTruthy();
    expect(screen.queryByLabelText('Código de barra / Code128')).toBeNull();
    expect(screen.getByLabelText(/^Unidades a crear/)).toBeTruthy();
    expect(screen.getByLabelText('Código de activo (opcional)')).toBeTruthy();
  });

  it('maqueta: sin marca, modelo ni Oracle; cada maqueta lleva sus equipos', async () => {
    const user = userEvent.setup();
    render(<ProductoFormDialog open onClose={vi.fn()} producto={null} />);
    pickType('Maqueta');
    expect(screen.queryByLabelText('Marca (opcional)')).toBeNull();
    expect(screen.queryByLabelText('Código maestro')).toBeNull();
    expect(screen.queryByLabelText(/^Stock mínimo/)).toBeNull();

    await user.type(screen.getByLabelText(/^Nombre/), 'Maqueta de red');
    fireEvent.change(screen.getByLabelText(/^Categoría/), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText(/^Carrera/), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Sala / ubicación'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Cajón / gaveta'), { target: { value: '7' } });

    fireEvent.change(screen.getByLabelText('Código de activo (opcional)'), { target: { value: 'af-m1' } });
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'EQP' } });
    fireEvent.click(screen.getByRole('button', { name: `Agregar ${pc.code} a la maqueta` }));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar otra maqueta' }));
    expect(screen.getByRole('region', { name: 'Maqueta 2' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Dar de alta' }));
    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    const payload = mockCreate.mock.calls[0]![0];
    expect(payload).toMatchObject({
      type: 'maqueta',
      quantity: 2,
      stock_minimo: 0,
      cajon_id: 7,
      units: [
        { codigo_activo: 'AF-M1', component_unit_ids: [11], supplies: [] },
        { codigo_activo: null, component_unit_ids: [], supplies: [] },
      ],
    });
    expect(payload.brand).toBeUndefined();
    expect(payload.master_code).toBeUndefined();
  });
});
