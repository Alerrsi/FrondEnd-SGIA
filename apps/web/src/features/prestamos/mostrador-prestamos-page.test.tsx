import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { Prestamo, Producto } from '@sgia/types';

import MostradorPrestamosPage from './pages/mostrador-prestamos-page';

const mockProducts: Producto[] = [
  {
    id: 101,
    nombre: 'Multímetro Fluke 115',
    codigoBarras: 'FLUKE-115-01',
    stock: 5,
    stockCritico: 2,
    categoria: 'Instrumentación',
    area: 'Electrónica',
    activo: true,
    ubicacion: { id: 1, sala: 'Pañol Central', cajon: 'Gaveta G-01', descripcion: 'Estante A' },
    createdAt: '2026-10-01T00:00:00Z',
    updatedAt: '2026-10-01T00:00:00Z',
  },
  {
    id: 103,
    nombre: 'Proyector Epson PowerLite X49',
    codigoBarras: 'EQP-II-000006',
    stock: 1,
    stockCritico: 1,
    categoria: 'Audiovisual',
    area: 'Informática',
    activo: true,
    ubicacion: { id: 1, sala: 'Pañol Central', cajon: 'Estante-E1', descripcion: 'Proyectores' },
    createdAt: '2026-10-01T00:00:00Z',
    updatedAt: '2026-10-01T00:00:00Z',
  },
  {
    id: 102,
    nombre: 'Cautín Weller 40W',
    codigoBarras: 'WELLER-40W-02',
    stock: 10,
    stockCritico: 3,
    categoria: 'Soldadura',
    area: 'Electrónica',
    activo: true,
    ubicacion: { id: 2, sala: 'Pañol Central', cajon: 'Gaveta G-02', descripcion: 'Estante A' },
    createdAt: '2026-10-01T00:00:00Z',
    updatedAt: '2026-10-01T00:00:00Z',
  },
];

const mockActiveLoans: Prestamo[] = [
  {
    id: 50,
    codigo: 'PREST-2026-050',
    solicitanteId: 20,
    usuarioId: 20,
    solicitanteNombre: 'Prof. Mario Valenzuela',
    solicitanteEmail: 'mario.valenzuela@inacap.cl',
    solicitanteRun: '12.345.678-9',
    tipo: 'DOCENTE',
    estado: 'ACTIVO',
    origen: 'PRESENCIAL',
    asignatura: 'Redes LAN',
    sala: 'Lab Redes 2',
    fechaSolicitud: '2026-10-07T09:00:00Z',
    items: [
      {
        id: 501,
        prestamoId: 50,
        productoId: 101,
        productoNombre: 'Multímetro Fluke 115',
        codigoBarras: 'FLUKE-115-01',
        cantidad: 1,
        devuelto: false,
      },
    ],
  },
];

const mockCheckoutMutateAsync = vi.fn();
const mockCheckinMutateAsync = vi.fn();
const mockRefetchLoans = vi.fn();

const mockUseLoansParams = vi.fn();

// Unidades del proyector EQP-II-000006: la -01 disponible, la -02 de baja.
const mockUnits: Record<string, { id: number; code: string; status: string; product_id: number }> = {
  'EQP-II-000006-01': { id: 61, code: 'EQP-II-000006-01', status: 'disponible', product_id: 103 },
  'EQP-II-000006-02': { id: 62, code: 'EQP-II-000006-02', status: 'dado_de_baja', product_id: 103 },
};

vi.mock('@sgia/api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sgia/api-client')>()),
  // Ventana «Ver informe» del panel de devolución (cerrada en estas pruebas).
  useIncidentReport: () => ({ data: undefined, isLoading: false }),
  useUpdateIncidentReportStatus: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useProducts: () => ({
    data: { data: mockProducts },
  }),
  useLoans: (params: unknown) => ({
    data: { data: (mockUseLoansParams(params), mockActiveLoans) },
    isLoading: false,
    refetch: mockRefetchLoans,
  }),
  useCareers: () => ({
    data: { data: [{ id: 5, name: 'Ingeniería en Informática', code: 'II', level: 'profesional' }] },
    isLoading: false,
  }),
  useCheckoutLoan: () => ({
    mutateAsync: mockCheckoutMutateAsync,
    isPending: false,
  }),
  useCheckinLoan: () => ({
    mutateAsync: mockCheckinMutateAsync,
    isPending: false,
  }),
  fetchEquipmentUnitByCode: async (code: string) => {
    const unit = mockUnits[code];
    if (!unit) throw new Error('404');
    return unit;
  },
  fetchCajonByCode: async (code: string) => ({
    id: 7,
    codigo: 'Rack-R2',
    barcode: code.toUpperCase(),
    location_id: 4,
    location: { id: 4, nombre: 'Pañol de Redes', tipo: 'panol', code: 'PREDES', storeroom_id: '1' },
  }),
}));

vi.mock('@/lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}));

describe('REQ-10: Operación de Mostrador de Pañol (MostradorPrestamosPage)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('presta la unidad escaneada por su código y rechaza la que no está disponible o el código general mezclado', async () => {
    const { toast } = await import('@/lib/toast');
    mockCheckoutMutateAsync.mockResolvedValueOnce({ id: 99, estado: 'ACTIVO' });
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <MostradorPrestamosPage />
      </MemoryRouter>
    );
    await user.type(screen.getByPlaceholderText('12.345.678-9 o escanear credencial'), '14.567.890-1');
    await user.selectOptions(screen.getByLabelText(/Carrera/), '5');
    const scan = screen.getByPlaceholderText('Dispara con pistola o escribe SKU + Enter…');

    await user.type(scan, 'EQP-II-000006-01{Enter}');
    // La línea muestra el código general; las unidades elegidas se ven al desplegarla.
    const toggle = await screen.findByRole('button', { name: 'Ver unidades de Proyector Epson PowerLite X49' });
    expect(screen.queryByText('EQP-II-000006-01')).toBeNull();
    await user.click(toggle);
    expect(screen.getByRole('list', { name: 'Unidades de Proyector Epson PowerLite X49' }).textContent).toBe('EQP-II-000006-01');

    // Quitar la única unidad elegida quita la línea; se vuelve a escanear.
    await user.click(screen.getByRole('button', { name: 'Quitar la unidad EQP-II-000006-01' }));
    expect(screen.queryByText('Proyector Epson PowerLite X49')).toBeNull();
    await user.type(scan, 'EQP-II-000006-01{Enter}');
    await screen.findByRole('button', { name: 'Quitar la unidad EQP-II-000006-01' });

    await user.type(scan, 'EQP-II-000006-02{Enter}');
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('La unidad EQP-II-000006-02 no se puede prestar: está de baja.'),
    );
    await user.type(scan, 'EQP-II-000006{Enter}');
    expect(toast.error).toHaveBeenLastCalledWith(
      'Proyector Epson PowerLite X49 ya tiene unidades elegidas: escanea el código de la unidad (con sufijo -01, -02…).',
    );

    await user.click(screen.getByRole('button', { name: /Registrar entrega de préstamo/i }));
    await waitFor(() =>
      expect(mockCheckoutMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          items: [{ barcode: 'EQP-II-000006', product_id: 103, quantity: 1, unit_ids: [61] }],
        }),
      ),
    );
  });

  it('permite escanear código de barras de ítem, ajustar cantidad y procesar checkout presencial', async () => {
    mockCheckoutMutateAsync.mockResolvedValueOnce({ id: 99, estado: 'ACTIVO' });
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <MostradorPrestamosPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Mostrador de Pañol/i)).toBeDefined();

    // Fill teacher RUN
    const runInput = screen.getByPlaceholderText('12.345.678-9 o escanear credencial');
    await user.type(runInput, '14.567.890-1');

    // Fill docente name
    const docenteInput = screen.getByPlaceholderText('Ej. Profesor Carlos Rivera');
    await user.type(docenteInput, 'Prof. Roberto Carrasco');

    // La carrera es obligatoria
    await user.selectOptions(screen.getByLabelText(/Carrera/), '5');

    // Scan / enter barcode in auto-focus input
    const barcodeInput = screen.getByPlaceholderText('Dispara con pistola o escribe SKU + Enter…');
    await user.type(barcodeInput, 'FLUKE-115-01{Enter}');

    // Product should appear in the table
    expect(screen.getByText('Multímetro Fluke 115')).toBeDefined();
    expect(screen.getByText('FLUKE-115-01')).toBeDefined();

    // Confirm checkout button
    const checkoutButton = screen.getByRole('button', { name: /Registrar entrega de préstamo/i });
    expect(checkoutButton).toBeDefined();

    await user.click(checkoutButton);

    await waitFor(() => {
      expect(mockCheckoutMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          docente_run: '14.567.890-1',
          career_id: 5,
          items: [
            expect.objectContaining({
              barcode: 'FLUKE-115-01',
              quantity: 1,
            }),
          ],
        })
      );
    });
  });

  it('devolución con escaneo: producto, cajón, daño y registro', async () => {
    mockCheckinMutateAsync.mockResolvedValueOnce({ id: 50, estado: 'DEVUELTO' });
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <MostradorPrestamosPage />
      </MemoryRouter>
    );

    await user.click(screen.getByText(/Devolución y Recepción/i));
    expect(screen.getByText('Buscar préstamo activo')).toBeDefined();
    // Préstamos entregados sin devolver (la API no acepta el estado `activo`).
    expect(mockUseLoansParams).toHaveBeenCalledWith({ estado: 'procesado', devuelto: false, per_page: 50 });

    await user.click(screen.getByText('Prof. Mario Valenzuela'));
    expect(screen.getByText('Ítems por devolver (0 de 1 registrados)')).toBeDefined();

    // Escanea el producto y luego el cajón donde se guarda
    await user.type(screen.getByLabelText('Escanea una unidad o insumo del préstamo'), 'FLUKE-115-01{Enter}');
    await user.type(
      screen.getByLabelText('Escanea el cajón donde guardas Multímetro Fluke 115 (FLUKE-115-01)'),
      'PREDES-RACK-R2{Enter}',
    );
    await waitFor(() => expect(screen.getByText('PREDES-RACK-R2')).toBeDefined());

    // Reporta el daño con su detalle
    await user.click(screen.getByRole('button', { name: /Dañado/ }));
    await user.type(screen.getByLabelText('Detalle del daño de FLUKE-115-01'), 'Punta de prueba desoldada');

    await user.click(screen.getByRole('button', { name: 'Registrar devolución (1)' }));

    await waitFor(() => {
      expect(mockCheckinMutateAsync).toHaveBeenCalledWith({
        loan_id: 50,
        general_notes: 'Dañado Multímetro Fluke 115: Punta de prueba desoldada',
        items: [{ item_id: 501, condition: 'dañado', damaged: true, cajon_id: 7 }],
      });
    });
  });
});
