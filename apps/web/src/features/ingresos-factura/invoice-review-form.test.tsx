import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiRequestError } from '@sgia/api-client';
import type { AnnualBudget, InvoiceIntake, Producto, PurchaseOrder } from '@sgia/types';

import { InvoiceReviewForm } from './components/invoice-review-form';

const mockConfirm = vi.fn();
let mockRole = 'DIR-01';
let mockOrder: PurchaseOrder | undefined;

vi.mock('@/features/auth/context/auth-context', () => ({
  useOptionalAuth: () => ({ user: { rol: mockRole } }),
}));

vi.mock('@sgia/api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sgia/api-client')>()),
  useCajones: () => ({
    data: {
      data: [{ id: 7, codigo: 'CAJ-A2', location: { nombre: 'Pañol TI' } }],
    },
  }),
  useConfirmInvoiceIntake: () => ({
    mutateAsync: mockConfirm,
    isPending: false,
  }),
  usePurchases: () => ({ data: { data: [] } }),
  usePurchase: (id?: number) => ({ data: id ? mockOrder : undefined }),
  useCategories: () => ({ data: { data: [] } }),
  useCareers: () => ({ data: { data: [{ id: 2, name: 'Ingeniería en Informática' }] } }),
  useBudgets: () => ({
    data: {
      data: [
        { id: 3, career_id: 2, year: 2026, free_amount: 800_000 },
        { id: 4, career_id: 5, year: 2026, free_amount: 500_000 },
      ],
    },
  }),
  useCreateProducto: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock('@/lib/toast', () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const catalog = [
  { id: 1, nombre: 'Cable UTP Cat6', type: 'insumo' },
  { id: 2, nombre: 'Osciloscopio Rigol', type: 'equipo' },
] as Producto[];

const intake = {
  id: 5,
  annual_budget_id: 3,
  purchase_id: null,
  // Sin OC: la revisión exige elegir; estos casos son facturas directas.
  without_purchase: true,
  document_number: null,
  status: 'borrador',
  total_deducted: 0,
  has_file: true,
  user_id: 1,
  received_at: null,
  items: [],
  raw_ocr_payload: {
    invoice_number: 'F-881',
    supplier_name: 'Electro Sur',
    supplier_id: null,
    ocr_available: true,
    items: [
      { name: 'Cable UTP Cat6', quantity: 10, unit_price: 990 },
      { name: 'Osciloscopio Rigol', quantity: 2, unit_price: 350000 },
    ],
  },
} as InvoiceIntake;

const budget = {
  id: 3,
  career_id: 2,
  year: 2026,
  initial_amount: 1_000_000,
  available_amount: 800_000,
  free_amount: 800_000,
  reserved_amount: 0,
  consumed_amount: 200_000,
} as AnnualBudget;

describe('InvoiceReviewForm (REQ-17)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRole = 'DIR-01';
    mockOrder = undefined;
  });

  it('compara con la OC producto por producto y pide confirmar si hay diferencias', async () => {
    mockOrder = {
      id: 8,
      code: 'OC-0008',
      order_number: '4500123',
      supplier_id: 1,
      status: 'pendiente',
      items: [
        { product_id: 1, name: 'Cable UTP Cat6', quantity: 10, unit_price: 990 },
        { product_id: 2, name: 'Osciloscopio Rigol', quantity: 2, unit_price: 300000 },
        { product_id: 3, name: 'Multímetro', quantity: 1, unit_price: 20000 },
      ],
      created_at: '',
      updated_at: '',
    } as PurchaseOrder;
    mockConfirm.mockResolvedValueOnce({ ...intake, purchase_id: 8, status: 'confirmado' });
    const user = userEvent.setup();
    render(
      <InvoiceReviewForm
        intake={{ ...intake, purchase_id: 8, without_purchase: false }}
        catalog={catalog}
        budget={budget}
        purchaseReserved={0}
      />,
    );

    expect(screen.getByText('Factura vs orden de compra 4500123')).toBeDefined();
    expect(screen.getByText('2 diferencia(s) con la OC.')).toBeDefined();
    const panel = screen.getByText('Factura vs orden de compra 4500123').closest('section') as HTMLElement;
    const row = (name: string) => within(panel).getByRole('row', { name: new RegExp(name) });
    expect(within(row('Cable UTP Cat6')).getByText('Coincide')).toBeDefined();
    expect(within(row('Osciloscopio Rigol')).getByText('Distinto')).toBeDefined();
    expect(within(row('Multímetro')).getByText('Falta en la factura')).toBeDefined();

    await user.selectOptions(screen.getByLabelText('Cajón del ítem 2'), '7');
    await user.click(screen.getByRole('button', { name: /confirmar e ingresar stock/i }));
    expect(await screen.findByText('¿Confirmar con diferencias?')).toBeDefined();
    expect(mockConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Confirmar igual' }));
    await waitFor(() =>
      expect(mockConfirm).toHaveBeenCalledWith(
        expect.objectContaining({ payload: expect.objectContaining({ purchase_id: 8, without_purchase: false }) }),
      ),
    );
  });

  it('la OC detectada viene fija; «Elegir otra» la libera y sin elegir no confirma', async () => {
    mockOrder = { id: 8, order_number: '4500123', supplier_id: 1, status: 'pendiente', items: [], created_at: '', updated_at: '' } as PurchaseOrder;
    const user = userEvent.setup();
    render(
      <InvoiceReviewForm
        intake={{
          ...intake,
          purchase_id: 8,
          without_purchase: false,
          raw_ocr_payload: { ...intake.raw_ocr_payload, purchase_detected: true },
        }}
        catalog={catalog}
        budget={budget}
        purchaseReserved={0}
      />,
    );

    const select = screen.getByLabelText('Orden de compra') as HTMLSelectElement;
    expect(select.value).toBe('8');
    expect(select.disabled).toBe(true);
    expect(screen.getByText(/Detectada al leer la factura/)).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Elegir otra' }));
    expect(select.disabled).toBe(false);
    await user.selectOptions(select, '');
    await user.selectOptions(screen.getByLabelText('Cajón del ítem 2'), '7');
    await user.click(screen.getByRole('button', { name: /confirmar e ingresar stock/i }));
    expect(await screen.findByText(/Elige la orden de compra o/)).toBeDefined();
    expect(mockConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Usar la detectada' }));
    expect(select.value).toBe('8');
    expect(select.disabled).toBe(true);
  });

  it('factura directa: exige presupuesto y confirma sin OC', async () => {
    mockConfirm.mockResolvedValueOnce({ ...intake, status: 'confirmado', without_purchase: true });
    const user = userEvent.setup();
    render(
      <InvoiceReviewForm
        intake={{ ...intake, annual_budget_id: null as unknown as number, without_purchase: true }}
        catalog={catalog}
        budget={undefined}
        purchaseReserved={0}
      />,
    );

    expect((screen.getByLabelText('Orden de compra') as HTMLSelectElement).value).toBe('directa');
    await user.selectOptions(screen.getByLabelText('Cajón del ítem 2'), '7');
    await user.click(screen.getByRole('button', { name: /confirmar e ingresar stock/i }));
    expect(await screen.findByText('Selecciona el presupuesto al que se imputa la factura.')).toBeDefined();
    expect(mockConfirm).not.toHaveBeenCalled();

    await user.selectOptions(screen.getByLabelText('Presupuesto'), '3');
    await user.click(screen.getByRole('button', { name: /confirmar e ingresar stock/i }));
    await waitFor(() =>
      expect(mockConfirm).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({ without_purchase: true, annual_budget_id: 3 }),
        }),
      ),
    );
    expect(mockConfirm.mock.calls[0]?.[0].payload.purchase_id).toBeUndefined();
  });

  it('con todo asociado la edición parte plegada y se abre sola si la validación falla', async () => {
    const user = userEvent.setup();
    render(<InvoiceReviewForm intake={intake} catalog={catalog} budget={budget} purchaseReserved={0} />);

    const details = screen.getByText('Editar datos de la factura').closest('details') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    expect(screen.getByText('F-881')).toBeDefined();
    expect(screen.getByText('Sin orden de compra (factura directa)', { selector: 'dd' })).toBeDefined();

    // El osciloscopio (equipo) no tiene cajón: el error queda a la vista.
    await user.click(screen.getByRole('button', { name: /confirmar e ingresar stock/i }));
    await waitFor(() => expect(details.open).toBe(true));
    expect(mockConfirm).not.toHaveBeenCalled();
  });

  it('precarga los ítems del OCR, exige cajón al equipo y confirma con el payload correcto', async () => {
    mockConfirm.mockResolvedValueOnce({
      ...intake,
      status: 'confirmado',
      total_deducted: 709_900,
    });
    const user = userEvent.setup();
    render(
      <InvoiceReviewForm intake={intake} catalog={catalog} budget={budget} purchaseReserved={0} />,
    );

    expect((screen.getByLabelText('N° de factura') as HTMLInputElement).value).toBe('F-881');
    expect((screen.getByLabelText('Producto del ítem 1') as HTMLSelectElement).value).toBe('1');
    expect((screen.getByLabelText('Producto del ítem 2') as HTMLSelectElement).value).toBe('2');
    // Insumo: no pide cajón. Equipo: sí.
    expect(screen.queryByLabelText('Cajón del ítem 1')).toBeNull();

    await user.click(screen.getByRole('button', { name: /confirmar e ingresar stock/i }));
    expect(
      await screen.findByText('Los equipos y maquetas necesitan un cajón para crear sus unidades.'),
    ).toBeDefined();
    expect(mockConfirm).not.toHaveBeenCalled();

    await user.selectOptions(screen.getByLabelText('Cajón del ítem 2'), '7');
    await user.click(screen.getByRole('button', { name: /confirmar e ingresar stock/i }));

    await waitFor(() =>
      expect(mockConfirm).toHaveBeenCalledWith({
        id: 5,
        payload: {
          without_purchase: true,
          document_number: 'F-881',
          items: [
            {
              product_id: 1,
              quantity: 10,
              unit_price: 990,
              detected_name: 'Cable UTP Cat6',
            },
            {
              product_id: 2,
              quantity: 2,
              unit_price: 350000,
              detected_name: 'Osciloscopio Rigol',
              cajon_id: 7,
            },
          ],
        },
      }),
    );
  });

  it('muestra la carrera detectada con su presupuesto elegido y envía el cambio solo si se cambia', async () => {
    mockConfirm.mockResolvedValueOnce({ ...intake, status: 'confirmado', total_deducted: 0 });
    const user = userEvent.setup();
    render(
      <InvoiceReviewForm
        intake={{ ...intake, detected_career_id: 2 }}
        catalog={catalog}
        budget={budget}
        purchaseReserved={0}
      />,
    );

    const select = screen.getByLabelText('Presupuesto') as HTMLSelectElement;
    expect(select.value).toBe('3');
    expect(screen.getByText('Ingeniería en Informática')).toBeDefined();

    await user.selectOptions(select, '4');
    await user.selectOptions(screen.getByLabelText('Cajón del ítem 2'), '7');
    await user.click(screen.getByRole('button', { name: /confirmar e ingresar stock/i }));

    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0]?.[0].payload.annual_budget_id).toBe(4);
  });

  it('avisa si la carrera detectada no tiene presupuesto', () => {
    render(
      <InvoiceReviewForm
        intake={{ ...intake, annual_budget_id: null as unknown as number, detected_career_id: 2 }}
        catalog={catalog}
        budget={undefined}
        purchaseReserved={0}
      />,
    );
    expect(screen.getByText(/No tiene presupuesto este año/)).toBeDefined();
  });

  it('compra anterior: sin presupuesto, con motivo y sumando solo lo marcado', async () => {
    mockConfirm.mockResolvedValueOnce({ ...intake, status: 'confirmado', total_deducted: 0 });
    const user = userEvent.setup();
    render(<InvoiceReviewForm intake={intake} catalog={catalog} budget={budget} purchaseReserved={0} />);

    await user.click(screen.getByLabelText('Compra anterior: no descontar presupuesto'));
    expect(screen.queryByLabelText('Presupuesto')).toBeNull();
    await user.click(screen.getByRole('button', { name: /confirmar e ingresar stock/i }));
    expect(await screen.findByText('Indica el motivo (mínimo 5 caracteres).')).toBeDefined();

    await user.type(screen.getByLabelText('Motivo (queda en auditoría)'), 'Compra del año pasado');
    await user.click(screen.getByLabelText('Sumar al inventario el ítem 1'));
    await user.click(screen.getByRole('button', { name: /confirmar e ingresar stock/i }));

    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    const { payload } = mockConfirm.mock.calls[0]![0];
    expect(payload.historical).toBe(true);
    expect(payload.annual_budget_id).toBeUndefined();
    // El equipo no se suma, así que no exige cajón.
    expect(payload.items.map((i: { add_to_stock?: boolean }) => i.add_to_stock)).toEqual([true, false]);
  });

  it('avisa cuando el total supera el disponible', async () => {
    render(
      <InvoiceReviewForm
        intake={intake}
        catalog={catalog}
        budget={{ ...budget, free_amount: 100_000 }}
        purchaseReserved={0}
      />,
    );
    expect(await screen.findByRole('alert')).toBeDefined();
    expect(screen.getByRole('alert').textContent).toMatch(/supera lo libre/);
  });

  describe('exceso sobre el presupuesto (over_budget)', () => {
    const overBudgetError = () =>
      new ApiRequestError(422, {
        message: 'Excede',
        code: 'over_budget',
        over_by: '50000.00',
        free_amount: '100000.00',
        total: '150000.00',
      });
    const renderForm = () =>
      render(
        <InvoiceReviewForm
          intake={{
            ...intake,
            raw_ocr_payload: {
              ...intake.raw_ocr_payload,
              items: [{ name: 'Cable UTP Cat6', quantity: 10, unit_price: 990 }],
            },
          }}
          catalog={catalog}
          budget={budget}
          purchaseReserved={0}
        />,
      );
    const submit = (user: ReturnType<typeof userEvent.setup>) =>
      user.click(screen.getByRole('button', { name: /confirmar e ingresar stock/i }));

    it('DIR-01: alerta, luego cartel final y solo entonces reenvía con allow_over_budget', async () => {
      mockConfirm.mockRejectedValueOnce(overBudgetError());
      mockConfirm.mockResolvedValueOnce({ ...intake, status: 'confirmado', total_deducted: 150000 });
      const user = userEvent.setup();
      renderForm();
      await submit(user);

      await user.click(await screen.findByRole('button', { name: 'Continuar' }));
      // Tras el aviso 1 todavía no se reenvía.
      expect(mockConfirm).toHaveBeenCalledTimes(1);
      await user.click(
        await screen.findByRole('button', { name: 'Autorizar exceso y confirmar factura' }),
      );

      await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(2));
      expect(mockConfirm.mock.calls[1]?.[0].payload.allow_over_budget).toBe(true);
      expect(mockConfirm.mock.calls[0]?.[0].payload.allow_over_budget).toBeUndefined();
    });

    it('DIR-01: cancelar en el aviso 1 no reenvía', async () => {
      mockConfirm.mockRejectedValueOnce(overBudgetError());
      const user = userEvent.setup();
      renderForm();
      await submit(user);
      await user.click(await screen.findByRole('button', { name: 'Cancelar' }));
      expect(mockConfirm).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
    });

    it.each(['AD-01', 'PAN-01'])('%s: no ve la alerta y se le explica que solo DIR-01 autoriza', async (role) => {
      mockRole = role;
      mockConfirm.mockRejectedValueOnce(overBudgetError());
      const user = userEvent.setup();
      renderForm();
      await submit(user);
      expect(await screen.findByText(/Solo el director de carrera puede autorizar/)).toBeDefined();
      expect(screen.queryByRole('button', { name: 'Continuar' })).toBeNull();
      expect(mockConfirm).toHaveBeenCalledTimes(1);
    });
  });
});
