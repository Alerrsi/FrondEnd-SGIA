import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { Equipo } from '@sgia/types';

import EquiposPage from './pages/equipos-page';
import * as downloadModule from './utils/download';

const mockEquiposList: Equipo[] = [
  {
    id: 1,
    codigo: 'EQ-CISCO-01',
    sku: 'CISCO-CAT-2960X',
    nombre: 'Switch Cisco Catalyst 2960-X',
    marca: 'Cisco Systems',
    modelo: 'WS-C2960X-48FPS-L',
    categoria: 'Networking',
    ubicacion: 'Rack R-01 · U12',
    estado: 'operativo',
    careerId: 1,
    unidades: { disponibles: 3, enMantencion: 1, baja: 0 },
    purchase_date: '2023-03-15',
    lifespan_years: 5,
    user_manual_url: 'https://s3.amazonaws.com/sgia-manuals/cisco-2960x.pdf',
    specs: {
      equipment_id: 1,
      specifications: {
        Puertos: '48x Gigabit PoE+',
        Potencia: '370W',
        Stacking: 'FlexStack-Plus hasta 8 switches',
        'Throughput de Reenvío': '108 Gbps',
      },
      purchase_date: '2023-03-15',
      lifespan_years: 5,
      user_manual_url: 'https://s3.amazonaws.com/sgia-manuals/cisco-2960x.pdf',
    },
    maintenances: [
      {
        id: 101,
        equipment_id: 1,
        date: '2025-06-10',
        type: 'preventiva',
        technician: 'Ing. Rodrigo Vega',
        description: 'Actualización de firmware IOS y limpieza de ventiladores',
      },
    ],
    createdAt: '2023-03-15T10:00:00Z',
    updatedAt: '2025-06-10T14:00:00Z',
  },
  {
    id: 2,
    codigo: 'EQ-TEK-02',
    sku: 'TEK-TBS-1052B',
    nombre: 'Osciloscopio Digital Tektronix',
    marca: 'Tektronix',
    modelo: 'TBS1052B-EDU',
    categoria: 'Instrumentación',
    categoriaId: 7,
    ubicacion: 'Laboratorio L2 · Estante 3',
    estado: 'en_mantencion',
    careerId: 2,
    unidades: { disponibles: 0, enMantencion: 3, baja: 1 },
    purchase_date: '2020-01-10',
    lifespan_years: 5, // Expirado (> 5 años al 2026)
    user_manual_url: null,
    specs: {
      equipment_id: 2,
      specifications: {
        'Ancho de Banda': '50 MHz',
        Canales: 2,
        Muestreo: '1 GS/s',
      },
      purchase_date: '2020-01-10',
      lifespan_years: 5,
    },
    createdAt: '2020-01-10T08:00:00Z',
    updatedAt: '2026-02-15T09:00:00Z',
  },
];

const mockMutateDownloadSheet = vi.fn();
const mockRefetch = vi.fn();
const mockExportReport = vi.fn();
const mockUnitSheet = vi.fn();
const UNIT = {
  id: 80,
  product_id: 1,
  code: 'EQP-ISD-000008-01',
  serial_number: 'CAT-6244A',
  codigo_activo: '08-000000445359',
  status: 'disponible',
  last_maintenance_at: '2026-10-09',
};

vi.mock('@sgia/api-client', async (importOriginal) => ({
  // `hasReportFilters` y `productEstadoForEquipmentStatus` reales.
  ...(await importOriginal<typeof import('@sgia/api-client')>()),
  // Botón «Exportar Excel» (docs/reportes-excel.md).
  useExportReport: () => ({ mutateAsync: mockExportReport, isPending: false }),
  useEquipos: () => ({
    data: mockEquiposList,
    isLoading: false,
    isError: false,
    refetch: mockRefetch,
  }),
  useCareers: () => ({
    data: {
      data: [
        { id: 1, name: 'Ingeniería en Telecomunicaciones', code: 'ISD', level: 'profesional' },
        { id: 2, name: 'Ingeniería en Automatización', code: 'IAR', level: 'profesional' },
      ],
    },
  }),
  useEquipmentUnits: () => ({ data: { data: [], meta: { total: 5 } } }),
  useProductUnits: () => ({ data: { data: [UNIT], meta: { total: 1 } }, isLoading: false, isError: false }),
  useEquipmentUnitSheet: (id: number | undefined) => {
    mockUnitSheet(id);
    return { data: id ? new Blob(['%PDF'], { type: 'application/pdf' }) : undefined, isLoading: false, isError: false };
  },
  useDownloadTechnicalSheet: () => ({
    mutateAsync: mockMutateDownloadSheet,
    isPending: false,
  }),
}));

// Mock de autenticación como DIR-01 (con permisos de edición)
vi.mock('@/features/auth/context/auth-context', () => ({
  useAuth: () => ({
    user: {
      id: 5,
      nombre: 'Director de Carrera',
      email: 'director@inacap.cl',
      rol: 'DIR-01',
    },
    logout: vi.fn(),
  }),
}));

vi.mock('@/lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('Integration Test: Módulo de Fichas técnicas de Equipos (/equipos)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza el catálogo de equipos, cinta métrica de flota y datos en tabla TanStack', async () => {
    render(
      <MemoryRouter initialEntries={['/equipos']}>
        <EquiposPage />
      </MemoryRouter>,
    );

    // Título y badges
    expect(screen.getByText('Fichas técnicas de equipos')).toBeDefined();

    // Cinta métrica compacta
    // Cifras por unidad, como en Mantenciones (la vencida viene de `maintenance_due`).
    const metrics = within(screen.getByLabelText('Resumen de equipos'));
    expect(metrics.getByText('Unidades disponibles')).toBeDefined();
    expect(metrics.getByText('3')).toBeDefined();
    expect(metrics.getByText('Unidades en mantención')).toBeDefined();
    expect(metrics.getByText('4')).toBeDefined();
    expect(metrics.getByText('Mantención vencida')).toBeDefined();
    expect(metrics.getByText('5')).toBeDefined();

    // Filas de la tabla
    expect(screen.getByText('EQ-CISCO-01')).toBeDefined();
    expect(screen.getByText('Switch Cisco Catalyst 2960-X')).toBeDefined();
    expect(screen.getByText('EQ-TEK-02')).toBeDefined();
    expect(screen.getByText('Osciloscopio Digital Tektronix')).toBeDefined();
  });

  it('filtra la tabla por carrera desde la lista «Por carrera»', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/equipos']}>
        <EquiposPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /Ingeniería en Automatización/ }));
    expect(screen.getByText('Osciloscopio Digital Tektronix')).toBeDefined();
    expect(screen.queryByText('Switch Cisco Catalyst 2960-X')).toBeNull();

    await user.click(screen.getByRole('button', { name: /Todas las carreras/ }));
    expect(screen.getByText('Switch Cisco Catalyst 2960-X')).toBeDefined();
  });

  it('filtra los equipos en tiempo real según el término de búsqueda', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/equipos']}>
        <EquiposPage />
      </MemoryRouter>,
    );

    const searchInput = screen.getByLabelText('Buscar equipos');
    await user.type(searchInput, 'Tektronix');

    // Debe mostrar solo el osciloscopio
    expect(screen.getByText('Osciloscopio Digital Tektronix')).toBeDefined();
    expect(screen.queryByText('Switch Cisco Catalyst 2960-X')).toBeNull();
  });

  it('exporta /products/export?type=equipo con búsqueda, id de categoría y estado del servidor (decisión 14)', async () => {
    const user = userEvent.setup();
    mockExportReport.mockResolvedValue({ blob: new Blob(['PK']), filename: 'equipos.xlsx', truncated: false });
    vi.spyOn(downloadModule, 'downloadBlob').mockImplementation(() => undefined);
    render(
      <MemoryRouter initialEntries={['/equipos']}>
        <EquiposPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Buscar equipos'), 'osc');
    await user.selectOptions(screen.getByLabelText('Filtrar por categoría'), 'Instrumentación');
    await user.selectOptions(screen.getByLabelText('Filtrar por estado operativo'), 'en_mantencion');
    await user.click(screen.getByRole('button', { name: 'Exportar Excel' }));

    await waitFor(() => expect(mockExportReport).toHaveBeenCalledOnce());
    expect(mockExportReport).toHaveBeenCalledWith({
      path: '/products/export?type=equipo',
      params: { search: 'osc', oracle_category_id: 7, estado: 'en_reparacion' },
      options: { fallbackName: 'equipos' },
    });
  });

  it('despliega los equipos de un tipo y abre la ficha técnica de cada uno', async () => {
    const user = userEvent.setup();
    // El visor carga el PDF en un iframe: happy-dom no abre URLs `blob:`.
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('about:blank');

    render(
      <MemoryRouter initialEntries={['/equipos']}>
        <EquiposPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Ver equipos de Switch Cisco Catalyst 2960-X' }));
    const units = within(screen.getByRole('table', { name: 'Equipos de Switch Cisco Catalyst 2960-X' }));
    expect(units.getByText('EQP-ISD-000008-01')).toBeDefined();
    expect(units.getByText('Serie CAT-6244A')).toBeDefined();

    await user.click(units.getByRole('button', { name: 'Ver ficha técnica de EQP-ISD-000008-01' }));
    expect(await screen.findByText('Ficha técnica EQP-ISD-000008-01')).toBeDefined();
    expect(mockUnitSheet).toHaveBeenCalledWith(80);
    expect(screen.getByTitle('Ficha técnica en PDF')).toBeDefined();
  });

  it('despliega el tipo de equipo al hacer clic en su fila, pero no al abrir su menú', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/equipos']}>
        <EquiposPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Opciones para Osciloscopio Digital Tektronix' }));
    expect(screen.queryByRole('table', { name: 'Equipos de Osciloscopio Digital Tektronix' })).toBeNull();
    await user.keyboard('{Escape}');

    await user.click(screen.getByText('Osciloscopio Digital Tektronix'));
    expect(screen.getByRole('table', { name: 'Equipos de Osciloscopio Digital Tektronix' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Ocultar equipos de Osciloscopio Digital Tektronix' })).toBeDefined();
  });

  it('descarga en un PDF las fichas de todos los equipos del tipo', async () => {
    const user = userEvent.setup();
    const downloadBlobSpy = vi.spyOn(downloadModule, 'downloadBlob').mockImplementation(() => {});
    const mockPdfBlob = new Blob(['%PDF-1.4 sample content'], { type: 'application/pdf' });
    mockMutateDownloadSheet.mockResolvedValueOnce(mockPdfBlob);

    render(
      <MemoryRouter initialEntries={['/equipos']}>
        <EquiposPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Opciones para Switch Cisco Catalyst 2960-X' }));
    await user.click(await screen.findByRole('menuitem', { name: /descargar todas sus fichas/i }));

    await waitFor(() => expect(mockMutateDownloadSheet).toHaveBeenCalledWith(1));
    expect(downloadBlobSpy).toHaveBeenCalledWith(mockPdfBlob, 'fichas-tecnicas-EQ-CISCO-01.pdf');
  });
});
