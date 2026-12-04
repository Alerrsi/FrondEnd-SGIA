import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { EquipmentUnit } from '@sgia/types';

import { HistoricalMaintenanceDialog } from './components/historical-maintenance-dialog';

const mockCreate = vi.fn();

vi.mock('@sgia/api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sgia/api-client')>()),
  useCreateHistoricalMaintenanceRecord: () => ({ mutateAsync: mockCreate, isPending: false }),
  useSuppliers: () => ({ data: { data: [{ id: 3, name: 'Calibraciones del Sur' }] } }),
}));
vi.mock('@/lib/toast', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const unit = { id: 7, code: 'EQP-IAR-000445-03', status: 'prestado', product_id: 1 } as EquipmentUnit;

describe('HistoricalMaintenanceDialog', () => {
  beforeEach(() => vi.clearAllMocks());

  it('exige la actividad y la empresa si es externa', async () => {
    const user = userEvent.setup();
    render(<HistoricalMaintenanceDialog unit={unit} onClose={vi.fn()} />);
    await user.selectOptions(screen.getByLabelText('Ejecución'), 'externa');
    await user.click(screen.getByRole('button', { name: 'Registrar' }));

    expect(await screen.findByText('Describe qué se le hizo al equipo.')).toBeDefined();
    expect(screen.getByText('Selecciona la empresa que la realizó.')).toBeDefined();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('envía la fila de la ficha con fecha, actividad, empresa, OC y costo', async () => {
    mockCreate.mockResolvedValue({});
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<HistoricalMaintenanceDialog unit={unit} onClose={onClose} />);
    const date = screen.getByLabelText('Fecha de realización');
    await user.clear(date);
    await user.type(date, '2024-01-24');
    await user.selectOptions(screen.getByLabelText('Tipo'), 'calibracion');
    await user.type(screen.getByLabelText('Actividad realizada'), 'Calibración de manómetro');
    await user.selectOptions(screen.getByLabelText('Ejecución'), 'externa');
    await user.selectOptions(screen.getByLabelText('Empresa'), '3');
    await user.type(screen.getByLabelText('Orden de compra'), '4500123');
    await user.type(screen.getByLabelText('Costo (CLP)'), '85000');
    await user.click(screen.getByRole('button', { name: 'Registrar' }));

    await waitFor(() =>
      expect(mockCreate).toHaveBeenCalledWith({
        unitId: 7,
        payload: {
          performed_at: '2024-01-24',
          maintenance_type: 'calibracion',
          execution_mode: 'externa',
          external_supplier_id: 3,
          activity_description: 'Calibración de manómetro',
          purchase_order_number: '4500123',
          repair_cost: 85000,
        },
      }),
    );
    expect(onClose).toHaveBeenCalled();
  });
});
