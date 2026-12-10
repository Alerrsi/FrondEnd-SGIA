import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CajonEntity, Prestamo } from '@sgia/types';

import { LoanCheckinPanel } from './components/loan-checkin-panel';

const mutateAsync = vi.fn();
const fetchCajonByCode = vi.fn();

vi.mock('@sgia/api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sgia/api-client')>()),
  useCheckinLoan: () => ({ mutateAsync, isPending: false }),
  fetchCajonByCode: (code: string) => fetchCajonByCode(code),
  // Formulario de novedades a nombre de quien pidió (se monta al pulsar «Registrar informe»).
  useCreateIncidentReport: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useLocations: () => ({ data: { data: [{ id: 7, nombre: 'Lab Redes', tipo: 'sala' }] } }),
  useLocation: (id?: number) => ({ data: id === 7 ? { id: 7, nombre: 'Lab Redes', tipo: 'sala' } : undefined }),
  useEquipmentUnitByCode: () => ({ data: undefined, isError: false }),
  // Ventana del informe abierto («Ver informe»).
  useIncidentReport: (id?: number) => ({
    isLoading: false,
    data: id === 4
      ? { id: 4, code: 'NV-2026-ABC123', status: 'reportado', report_date: '2026-11-05', subject: 'Redes',
          problems: [{ type: 'falla_equipo', description: 'Pantalla rota' }], allowed_transitions: [],
          created_at: '2026-11-05T10:00:00Z', updated_at: '2026-11-05T10:00:00Z' }
      : undefined,
  }),
  useUpdateIncidentReportStatus: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() } }));
vi.mock('@/lib/audio', () => ({ playScannerBeep: vi.fn() }));

const CAJONES: Record<string, CajonEntity> = {
  'PREDES-RACK-R1': { id: 9, codigo: 'Rack-R1', barcode: 'PREDES-RACK-R1', location_id: 4, location: { id: 4, nombre: 'Pañol de Redes', tipo: 'panol', code: 'PREDES', storeroom_id: '1' } },
  'PCENTRAL-CAJON-A1': { id: 1, codigo: 'Cajon-A1', barcode: 'PCENTRAL-CAJON-A1', location_id: 1, location: { id: 1, nombre: 'Pañol Central', tipo: 'panol', code: 'PCENTRAL', storeroom_id: '1' } },
  'PCENTRAL-GAVETA-01': { id: 3, codigo: 'Gaveta-01', barcode: 'PCENTRAL-GAVETA-01', location_id: 1, location: { id: 1, nombre: 'Pañol Central', tipo: 'panol', code: 'PCENTRAL', storeroom_id: '1' } },
};

const loan = {
  id: 164,
  codigo: 'REM-2026-IMZJWX',
  solicitanteNombre: 'Pedro Alumno',
  asignatura: 'Redes',
  location_id: 7,
  estado: 'activo',
  storeroom_id: 1,
  items: [
    {
      id: 501,
      productoId: 8,
      nombre: 'Proyector Epson',
      cantidad: 2,
      units: [
        { id: 31, code: 'EQP-II-000031', status: 'prestado', returned_at: null, open_incident_report: { id: 4, code: 'NV-2026-ABC123' } },
        { id: 32, code: 'EQP-II-000032', status: 'prestado', returned_at: null },
      ],
    },
    { id: 503, productoId: 15, nombre: 'Cable UTP', cantidad: 2, codigoBarras: 'INS-IC-000015', cajon_id: 1, cajon_barcode: 'PCENTRAL-CAJON-A1', returned_quantity: 0 },
  ],
} as unknown as Prestamo;

async function scan(user: ReturnType<typeof userEvent.setup>, code: string) {
  await user.type(screen.getByLabelText(/Escanea/), `${code}{Enter}`);
}

function renderPanel(onDone = vi.fn()) {
  render(<LoanCheckinPanel loan={loan} soundEnabled={false} onCancel={vi.fn()} onDone={onDone} />);
  return onDone;
}

describe('LoanCheckinPanel (devolución con escaneo)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchCajonByCode.mockImplementation(async (code: string) => {
      const c = CAJONES[code.toUpperCase()];
      if (!c) throw new Error(`No existe un cajón con el código ${code}.`);
      return c;
    });
    mutateAsync.mockResolvedValue({});
  });

  it('escanea una unidad y luego su cajón: queda guardada en ese cajón', async () => {
    const user = userEvent.setup();
    renderPanel();

    await scan(user, 'EQP-II-000031');
    const row = screen.getByTestId('checkin-row-EQP-II-000031');
    expect(within(row).getByText('Esperando cajón')).toBeDefined();
    expect(screen.getByLabelText('Escanea el cajón donde guardas Proyector Epson (EQP-II-000031)')).toBeDefined();
    expect((screen.getByRole('button', { name: /Registrar devolución/ }) as HTMLButtonElement).disabled).toBe(true);

    await scan(user, 'predes-rack-r1');
    await waitFor(() => expect(within(row).getByText('PREDES-RACK-R1')).toBeDefined());
    expect(fetchCajonByCode).toHaveBeenCalledWith('predes-rack-r1');
    expect((screen.getByRole('button', { name: 'Registrar devolución (1)' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('rechaza un código que no es del préstamo', async () => {
    const user = userEvent.setup();
    renderPanel();

    await scan(user, 'EQP-XX-999999');
    expect(screen.getByRole('status').textContent).toBe('El código EQP-XX-999999 no pertenece a este préstamo.');
    expect(fetchCajonByCode).not.toHaveBeenCalled();
  });

  it('exige el cajón registrado del insumo', async () => {
    const user = userEvent.setup();
    renderPanel();

    await scan(user, 'INS-IC-000015');
    await scan(user, 'PCENTRAL-GAVETA-01');
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe(
        'Cable UTP se guarda en el cajón PCENTRAL-CAJON-A1; escanea ese cajón o reubica el producto.',
      ),
    );
    const row = screen.getByTestId('checkin-row-INS-IC-000015');
    expect(within(row).getByText('Esperando cajón')).toBeDefined();

    await scan(user, 'PCENTRAL-CAJON-A1');
    await waitFor(() => expect(within(row).getByText('PCENTRAL-CAJON-A1')).toBeDefined());
  });

  it('no deja escanear otro producto mientras falta un cajón', async () => {
    const user = userEvent.setup();
    renderPanel();

    await scan(user, 'EQP-II-000031');
    await scan(user, 'EQP-II-000032');
    expect(screen.getByRole('status').textContent).toBe('Falta escanear el cajón de Proyector Epson (EQP-II-000031).');
    expect(within(screen.getByTestId('checkin-row-EQP-II-000032')).getByText('Pendiente')).toBeDefined();
  });

  it('envía solo lo escaneado o marcado: unidad a mantención (sin cajón), unidad extraviada e insumo pendiente', async () => {
    const user = userEvent.setup();
    const onDone = renderPanel();

    // Escaneada y con cajón: al mandarla a mantención el cajón deja de importar.
    await scan(user, 'EQP-II-000031');
    await scan(user, 'PREDES-RACK-R1');
    const row31 = screen.getByTestId('checkin-row-EQP-II-000031');
    await waitFor(() => expect(within(row31).getByText('PREDES-RACK-R1')).toBeDefined());
    await user.click(within(row31).getByRole('button', { name: 'Enviar EQP-II-000031 a mantención' }));
    expect(within(row31).getByText('A mantención')).toBeDefined();
    await user.type(screen.getByLabelText('Detalle del daño de EQP-II-000031'), 'lente rayado');
    await user.click(screen.getByRole('button', { name: 'Marcar EQP-II-000032 como extraviado' }));

    await user.click(screen.getByRole('button', { name: 'Registrar devolución (2)' }));

    expect(mutateAsync).toHaveBeenCalledWith({
      loan_id: 164,
      general_notes: 'A mantención Proyector Epson (EQP-II-000031): lente rayado',
      items: [
        { item_id: 501, condition: 'dañado', send_to_maintenance: true, units: [{ id: 31, notes: 'lente rayado' }] },
        { item_id: 501, condition: 'extraviado', units: [{ id: 32 }] },
      ],
    });
    expect(onDone).toHaveBeenCalled();
  });

  it('marca un insumo como consumido sin cajón; los equipos no se consumen', async () => {
    const user = userEvent.setup();
    renderPanel();

    expect(screen.queryByRole('button', { name: 'Marcar EQP-II-000031 como consumido' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Marcar INS-IC-000015 como consumido' }));
    expect(within(screen.getByTestId('checkin-row-INS-IC-000015')).getByText('Consumido')).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Registrar devolución (1)' }));

    expect(mutateAsync).toHaveBeenCalledWith({ loan_id: 164, items: [{ item_id: 503, condition: 'consumido', consumed_quantity: 2 }] });
  });

  it('consume una parte del insumo y pide el cajón de lo que vuelve', async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole('button', { name: 'Marcar INS-IC-000015 como consumido' }));
    await user.selectOptions(screen.getByLabelText('Consumidos'), '1');
    expect(screen.getByText('Vuelven 1 al pañol: escanea su cajón.')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Registrar devolución (1)' })).toHaveProperty('disabled', true);

    await scan(user, 'PCENTRAL-CAJON-A1');
    await user.click(screen.getByRole('button', { name: 'Registrar devolución (1)' }));

    expect(mutateAsync).toHaveBeenCalledWith({
      loan_id: 164,
      items: [{ item_id: 503, condition: 'consumido', consumed_quantity: 1, cajon_id: 1 }],
    });
  });

  it('manda a mantención sin escanear y avisa del informe de novedades abierto', async () => {
    const user = userEvent.setup();
    renderPanel();

    const row31 = screen.getByTestId('checkin-row-EQP-II-000031');
    expect(within(row31).getByRole('note').textContent).toContain('NV-2026-ABC123');
    // Con informe abierto no se ofrece registrar otro; sin informe, sí.
    expect(within(row31).queryByRole('button', { name: /Registrar informe/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Registrar informe de novedades de EQP-II-000032' })).toBeDefined();
    // Los insumos no van a mantención.
    expect(screen.queryByRole('button', { name: 'Enviar INS-IC-000015 a mantención' })).toBeNull();

    await user.click(within(row31).getByRole('button', { name: 'Enviar EQP-II-000031 a mantención' }));
    await user.click(screen.getByRole('button', { name: 'Registrar devolución (1)' }));

    expect(mutateAsync).toHaveBeenCalledWith({
      loan_id: 164,
      items: [{ item_id: 501, condition: 'dañado', send_to_maintenance: true, units: [{ id: 31 }] }],
    });
  });

  it('abre en una ventana el informe de novedades que ya tiene la unidad', async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole('button', { name: 'Ver informe de novedades NV-2026-ABC123' }));

    expect(await screen.findByText('Pantalla rota')).toBeDefined();
  });

  it('abre el informe de novedades ya lleno a nombre de quien pidió', async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(screen.getByRole('button', { name: 'Registrar informe de novedades de EQP-II-000032' }));

    expect((await screen.findByLabelText(/A nombre de/) as HTMLInputElement).value).toBe('Pedro Alumno');
    expect((screen.getByLabelText(/Código del equipo/) as HTMLInputElement).value).toBe('EQP-II-000032');
    expect((screen.getByLabelText('Asignatura') as HTMLInputElement).value).toBe('Redes');
    expect((screen.getByLabelText('Sala o pañol') as HTMLInputElement).value).toBe('Lab Redes');
  });
});
