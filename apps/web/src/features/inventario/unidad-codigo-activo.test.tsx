import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { EquipmentUnit } from '@sgia/types';

import { UnidadCodigoActivoDialog } from './components/unidad-codigo-activo-dialog';

const mutateAsync = vi.fn();

vi.mock('@sgia/api-client', () => ({
  useUpdateEquipmentUnit: () => ({ mutateAsync, isPending: false }),
}));

const unit: EquipmentUnit = {
  id: 5,
  code: 'EQP-AP-012456-02',
  codigo_activo: 'AF-9-02',
  status: 'disponible',
  product_id: 7,
};

const input = () => screen.getByRole('textbox');
const save = () => screen.getByRole('button', { name: 'Guardar' });

describe('UnidadCodigoActivoDialog', () => {
  beforeEach(() => {
    mutateAsync.mockReset().mockResolvedValue({ codigo_activo: 'AF-10' });
  });

  it('guarda el código en mayúsculas', async () => {
    render(<UnidadCodigoActivoDialog unit={unit} onClose={vi.fn()} />);
    fireEvent.change(input(), { target: { value: ' af-10 ' } });
    fireEvent.click(save());
    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({ id: 5, payload: { codigo_activo: 'AF-10' } }),
    );
  });

  it('vacío lo borra', async () => {
    render(<UnidadCodigoActivoDialog unit={unit} onClose={vi.fn()} />);
    fireEvent.change(input(), { target: { value: '' } });
    fireEvent.click(save());
    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({ id: 5, payload: { codigo_activo: null } }),
    );
  });

  it('sin cambios no envía nada y un formato inválido no se puede guardar', () => {
    const onClose = vi.fn();
    render(<UnidadCodigoActivoDialog unit={unit} onClose={onClose} />);
    fireEvent.click(save());
    expect(onClose).toHaveBeenCalled();
    expect(mutateAsync).not.toHaveBeenCalled();
    fireEvent.change(input(), { target: { value: 'AF 10' } });
    expect((save() as HTMLButtonElement).disabled).toBe(true);
  });
});
