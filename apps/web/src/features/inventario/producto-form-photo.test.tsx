import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Producto } from '@sgia/types';

import { ProductoFormDialog } from './components/producto-form-dialog';

const mockUpdate = vi.fn();
const mockUpload = vi.fn();

vi.mock('@sgia/api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sgia/api-client')>()),
  useCreateProducto: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateProducto: () => ({ mutateAsync: mockUpdate, isPending: false }),
  useUploadProductPhoto: () => ({ mutateAsync: mockUpload, isPending: false }),
  useLocations: () => ({ data: { data: [] } }),
  useCajones: () => ({ data: { data: [] } }),
  useCategories: () => ({ data: { data: [{ id: 2, name: 'Cables' }] } }),
  useCareers: () => ({ data: { data: [] } }),
  useOracleCategories: () => ({ data: [], isLoading: false }),
  useCreateOracleCategory: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock('@/lib/toast', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const producto = {
  id: 5,
  type: 'insumo',
  category_id: 2,
  nombre: 'Cable UTP Cat6',
  stock: 10,
  stock_minimo: 2,
  barcode: 'INS-II-000001',
  has_photo: false,
} as unknown as Producto;

const photoInput = () => screen.getByLabelText('Foto (opcional)') as HTMLInputElement;

describe('ProductoFormDialog: foto opcional', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUpdate.mockResolvedValue(producto);
    mockUpload.mockResolvedValue({});
  });

  it('sin foto guarda el producto y no sube nada', async () => {
    const user = userEvent.setup();
    render(<ProductoFormDialog open onClose={vi.fn()} producto={producto} />);
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(mockUpdate).toHaveBeenCalled());
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it('con foto la sube al producto después de guardarlo', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<ProductoFormDialog open onClose={onClose} producto={producto} />);
    const file = new File(['x'], 'cable.png', { type: 'image/png' });
    fireEvent.change(photoInput(), { target: { files: [file] } });
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(mockUpload).toHaveBeenCalledWith({ id: 5, file }));
    expect(onClose).toHaveBeenCalled();
  });

  it('rechaza archivos que no son jpg, png o webp', async () => {
    const user = userEvent.setup();
    render(<ProductoFormDialog open onClose={vi.fn()} producto={producto} />);
    fireEvent.change(photoInput(), { target: { files: [new File(['x'], 'ficha.pdf', { type: 'application/pdf' })] } });

    expect(await screen.findByText('La foto debe ser jpg, png o webp.')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(mockUpdate).toHaveBeenCalled());
    expect(mockUpload).not.toHaveBeenCalled();
  });
});
