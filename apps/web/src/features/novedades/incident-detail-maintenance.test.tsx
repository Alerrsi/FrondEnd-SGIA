import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { IncidentReport, MaintenanceRecord } from '@sgia/types';

import { IncidentDetailSheet } from '@/features/novedades/components/incident-detail-sheet';

const state = vi.hoisted(() => ({
  rol: 'PAN-01',
  status: 'en_revision' as IncidentReport['status'],
  active: null as Partial<MaintenanceRecord> | null,
  create: vi.fn(),
}));

vi.mock('@/features/auth/context/auth-context', () => ({
  useOptionalAuth: () => ({ user: { rol: state.rol } }),
}));

vi.mock('@sgia/api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sgia/api-client')>()),
  useIncidentReport: () => ({
    isLoading: false,
    data: {
      id: 12,
      code: 'NV-2026-0012',
      status: state.status,
      product_id: 7,
      equipment_unit_id: 5,
      equipment_unit: { id: 5, code: 'PRO-ISD-000005' },
      problems: [{ type: 'falla_equipo', description: 'No enciende' }],
      allowed_transitions: [],
      created_at: '2026-11-05T10:00:00Z',
      updated_at: '2026-11-05T10:00:00Z',
    },
  }),
  useUpdateIncidentReportStatus: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useActiveMaintenance: () => ({ data: state.active, isLoading: false }),
  useCreateMaintenanceRecord: () => ({ mutateAsync: state.create, isPending: false }),
  useSuppliers: () => ({ data: { data: [] } }),
}));

const button = () => screen.queryByRole('button', { name: /enviar PRO-ISD-000005 a mantención/i });

describe('IncidentDetailSheet: enviar a mantención', () => {
  it('el pañolero abre la mantención ligada al informe', async () => {
    state.create.mockResolvedValue({ id: 40 });
    render(<IncidentDetailSheet reportId={12} onClose={vi.fn()} />);
    fireEvent.click(button() as HTMLElement);
    fireEvent.click(await screen.findByRole('button', { name: /abrir mantención/i }));
    await waitFor(() => expect(state.create).toHaveBeenCalled());
    expect(state.create.mock.calls[0]?.[0]).toMatchObject({
      unitId: 5,
      payload: { maintenance_type: 'correctiva', incident_report_id: 12 },
    });
  });

  it('no lo ofrece con mantención en curso, informe cerrado, solo lectura u otro rol', () => {
    state.active = { id: 3 };
    const { unmount } = render(<IncidentDetailSheet reportId={12} onClose={vi.fn()} />);
    expect(button()).toBeNull();
    unmount();
    state.active = null;

    state.status = 'resuelto';
    const second = render(<IncidentDetailSheet reportId={12} onClose={vi.fn()} />);
    expect(button()).toBeNull();
    second.unmount();
    state.status = 'en_revision';

    const third = render(<IncidentDetailSheet reportId={12} onClose={vi.fn()} readOnly />);
    expect(button()).toBeNull();
    third.unmount();

    state.rol = 'DIR-01';
    render(<IncidentDetailSheet reportId={12} onClose={vi.fn()} />);
    expect(button()).toBeNull();
    state.rol = 'PAN-01';
  });
});
