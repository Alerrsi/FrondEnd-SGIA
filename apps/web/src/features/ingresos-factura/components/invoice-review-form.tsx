import { useMemo, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCajones, useConfirmInvoiceIntake, usePurchase, usePurchases } from '@sgia/api-client';
import type { AnnualBudget, InvoiceIntake, Producto } from '@sgia/types';
import { AlertTriangle, Check, ChevronRight, ClipboardCheck, Loader2, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useOptionalAuth } from '@/features/auth/context/auth-context';
import { canDo } from '@/features/auth/types/roles';
import { formatCLP } from '@/features/compras/lib/format';
import { DetectedCareer } from '@/features/ingresos-factura/components/detected-career';
import { BudgetFreeAmount } from '@/features/presupuestos/components/budget-free-amount';
import { BudgetSelect } from '@/features/presupuestos/components/budget-select';
import { QuickProductDialog } from '@/features/ingresos-factura/components/quick-product-dialog';
import {
  buildInvoiceReviewSchema,
  initialReviewValues,
  reviewTotal,
  suggestProducts,
  toConfirmPayload,
  type InvoiceReviewValues,
} from '@/features/ingresos-factura/lib/invoice-review-schema';
import { OrderComparisonPanel } from '@/features/ingresos-factura/components/order-comparison-panel';
import { compareWithOrder } from '@/features/ingresos-factura/lib/compare-with-order';
import { parseOverBudget, type OverBudgetInfo } from '@/features/ingresos-factura/lib/over-budget';
import { apiErrorToMessage, apiFieldErrors } from '@/lib/api-error';
import { ICON_BUTTON_CLASS } from '@/components/ui/table-styles';
import { cn } from '@/lib/cn';
import { toast } from '@/lib/toast';
import { SectionTitle } from '@/components/ui/section-title';
import { STATE_TEXT_CLASS, TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { FORM_CONTROL_CLASS } from '@/components/ui/form-control';

type ProductType = NonNullable<Producto['type']>;

const inputClasses =
  FORM_CONTROL_CLASS;
const errorClasses = 'mt-0.5 text-xs text-danger';
/** Rótulo de cada cifra cuando el ítem se ve como tarjeta (modal angosto); en la tabla lo da la cabecera. */
const STACKED_LABEL_CLASS = 'mb-1 block text-xs text-zinc-500 dark:text-zinc-400 @3xl:hidden';

const toNumber = (v: unknown) =>
  v === '' || v === null || v === undefined ? Number.NaN : Number(v);
const optionalId = (v: unknown) =>
  v === '' || v === null || v === undefined ? undefined : Number(v);
const productName = (p: Producto) => p.nombre ?? p.name ?? `Producto #${p.id}`;
/** Valor del selector de OC para la factura que llega directo. */
const DIRECT = 'directa';

interface InvoiceReviewFormProps {
  intake: InvoiceIntake;
  /** Catálogo ya cargado; el formulario se monta recién cuando está disponible. */
  catalog: Producto[];
  budget: AnnualBudget | undefined;
  /** Reserva vigente de la compra ligada: se libera al confirmar y cuenta como disponible. */
  purchaseReserved: number;
  onConfirmed?: (intake: InvoiceIntake) => void;
  /** OC elegida en el selector (para mostrar su archivo junto a la factura); `undefined` sin OC. */
  onPurchaseChange?: (purchaseId: number | undefined) => void;
}

/** Revisión del borrador: asociar productos, corregir cantidades/precios, elegir cajón y confirmar. */
export function InvoiceReviewForm({
  intake,
  catalog,
  budget,
  purchaseReserved,
  onConfirmed,
  onPurchaseChange,
}: InvoiceReviewFormProps) {
  const confirmIntake = useConfirmInvoiceIntake();
  const canAuthorize = canDo(useOptionalAuth()?.user?.rol, 'authorizeOverBudget');
  // Exceso detectado por el servidor: DIR-01 pasa por alerta → cartel final; el resto solo ve el aviso.
  const [overBudget, setOverBudget] = useState<{
    info: OverBudgetInfo;
    stage: 'alert' | 'final' | 'blocked';
    values: InvoiceReviewValues;
  } | null>(null);
  // '' = detectar automáticamente; DIRECT = factura directa, sin OC; si no, el id de la OC.
  const [purchaseId, setPurchaseId] = useState(
    intake.without_purchase ? DIRECT : intake.purchase_id ? String(intake.purchase_id) : '',
  );
  const direct = purchaseId === DIRECT;
  // OC puesta al subir (detectada o desde la solicitud): queda fija hasta que el usuario pida elegir otra.
  const presetPurchase = intake.purchase_id && !intake.without_purchase ? String(intake.purchase_id) : '';
  const [choosingPurchase, setChoosingPurchase] = useState(!presetPurchase);
  const pickPurchase = (value: string) => {
    setPurchaseId(value);
    setPurchaseError(null);
    onPurchaseChange?.(value && value !== DIRECT ? Number(value) : undefined);
  };
  const linkedPurchaseId = purchaseId && !direct ? Number(purchaseId) : undefined;
  const [purchaseError, setPurchaseError] = useState<string | null>(null);
  // Sin OC el selector está siempre visible, con el presupuesto de la carrera detectada ya elegido.
  const [budgetId, setBudgetId] = useState<number | undefined>(intake.annual_budget_id ?? undefined);
  const [pickedBudget, setPickedBudget] = useState<AnnualBudget | undefined>(undefined);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  // El backend lo exige (422) solo si tampoco puede asociar una OC por sí mismo.
  const [budgetRequired, setBudgetRequired] = useState(false);
  const showBudgetSelect = !linkedPurchaseId;
  const { data: linkable } = usePurchases({ linkable: true, per_page: 100 });
  const openPurchases = linkable?.data ?? [];
  const { data: cajonesPage } = useCajones({ per_page: 100 });
  const [created, setCreated] = useState<Producto[]>([]);
  const [quickFor, setQuickFor] = useState<{
    index: number;
    name: string;
  } | null>(null);

  // Paso previo a crear: muestra parecidos y exige confirmar la creación.
  const [suggestFor, setSuggestFor] = useState<{
    index: number;
    name: string;
  } | null>(null);

  const products = useMemo(() => {
    const extra = created.filter((c) => !catalog.some((b) => b.id === c.id));
    return [...extra, ...catalog];
  }, [catalog, created]);

  const suggestions = useMemo(
    () => (suggestFor ? suggestProducts(suggestFor.name, products) : []),
    [suggestFor, products],
  );

  const productTypes = useMemo(
    () => new Map<number, ProductType>(products.map((p) => [p.id, p.type ?? 'insumo'])),
    [products],
  );
  const schema = useMemo(() => buildInvoiceReviewSchema(productTypes), [productTypes]);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<InvoiceReviewValues>({
    resolver: zodResolver(schema),
    // El catálogo llega cargado: se asocia por nombre al iniciar, sin reset posterior.
    defaultValues: initialReviewValues(intake, catalog),
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const items = useWatch({ control, name: 'items' });
  const historical = Boolean(useWatch({ control, name: 'historical' }));
  const documentNumber = useWatch({ control, name: 'document_number' });

  const total = reviewTotal(items ?? []);
  const keptBudget = budgetId === (intake.annual_budget_id ?? undefined) ? budget : undefined;
  // Una compra anterior no toca ningún presupuesto.
  const activeBudget = historical ? undefined : showBudgetSelect ? (pickedBudget ?? keptBudget) : budget;
  // Solo se envía si el usuario lo cambió: así el backend conserva su lógica de asociación de OC.
  const changedBudget = budgetId !== (intake.annual_budget_id ?? undefined) ? budgetId : undefined;
  const available = (activeBudget?.free_amount ?? 0) + purchaseReserved;
  const exceeds = activeBudget !== undefined && total > available;
  const autoMatched = (items ?? []).filter((it) => Number.isFinite(it.product_id)).length;
  // Comparación con la OC elegida; una compra anterior no tiene OC.
  const { data: order } = usePurchase(historical ? undefined : linkedPurchaseId);
  const comparison = order
    ? compareWithOrder(
        (items ?? []).map((it) => {
          const product = products.find((p) => p.id === it.product_id);
          return { ...it, name: product ? productName(product) : (it.detected_name ?? 'Sin asociar') };
        }),
        order.items,
      )
    : undefined;
  const orderLabel = order ? (order.order_number ?? order.code ?? `#${order.id}`) : '';
  const purchaseSummary = historical
    ? 'Compra anterior, sin orden de compra'
    : direct
      ? 'Sin orden de compra (factura directa)'
      : linkedPurchaseId
        ? `${orderLabel || `#${linkedPurchaseId}`}${order?.supplier?.name ? ` · ${order.supplier.name}` : ''}`
        : 'Sin elegir';
  // Lo normal es que el OCR venga bien: la edición parte plegada salvo que falte algo, y se abre ante cualquier error.
  const [editing, setEditing] = useState(
    () => !purchaseId || fields.length === 0 || autoMatched < fields.length,
  );
  // Con diferencias, confirmar pide un sí antes de enviar.
  const [diffValues, setDiffValues] = useState<InvoiceReviewValues | null>(null);

  const submitConfirm = async (values: InvoiceReviewValues, allowOverBudget = false) => {
    setPurchaseError(null);
    setBudgetError(null);
    if (!values.historical && !purchaseId) {
      setPurchaseError('Elige la orden de compra o «Sin orden de compra (factura directa)».');
      setEditing(true);
      return;
    }
    if (!values.historical && showBudgetSelect && (budgetRequired || direct) && !budgetId) {
      setBudgetError('Selecciona el presupuesto al que se imputa la factura.');
      setEditing(true);
      return;
    }
    try {
      const confirmed = await confirmIntake.mutateAsync({
        id: intake.id,
        payload: {
          ...toConfirmPayload(values, productTypes),
          ...(!values.historical && linkedPurchaseId ? { purchase_id: linkedPurchaseId } : {}),
          // Siempre explícito: así un borrador subido como directo puede pasar a una OC, o al revés.
          ...(!values.historical ? { without_purchase: direct } : {}),
          ...(!values.historical && showBudgetSelect && changedBudget ? { annual_budget_id: changedBudget } : {}),
          ...(allowOverBudget ? { allow_over_budget: true } : {}),
        },
      });
      toast.success(
        values.historical ? 'Guardada como compra anterior, sin descontar presupuesto.' : `Stock ingresado. ${
          confirmed.purchase_id
            ? `Orden ${confirmed.purchase?.code ?? `#${confirmed.purchase_id}`} asociada; se descontaron ${formatCLP(confirmed.total_deducted)} del presupuesto.`
            : direct
              ? `Factura directa, sin orden de compra; se descontaron ${formatCLP(confirmed.total_deducted)} del presupuesto.`
              : 'Sin orden de compra asociada (no se pudo asociar automáticamente).'
        }`,
      );
      onConfirmed?.(confirmed);
      setOverBudget(null);
    } catch (error) {
      const over = parseOverBudget(error);
      if (over) {
        setOverBudget({ info: over, stage: canAuthorize ? 'alert' : 'blocked', values });
        return;
      }
      setOverBudget(null);
      const fieldErrors = apiFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) setEditing(true);
      for (const [field, message] of Object.entries(fieldErrors)) {
        const match = /^items\.(\d+)\.(product_id|quantity|unit_price|cajon_id)$/.exec(field);
        if (match) {
          setError(
            `items.${Number(match[1])}.${match[2] as 'product_id' | 'quantity' | 'unit_price' | 'cajon_id'}`,
            {
              message,
            },
          );
        } else if (field === 'purchase_id') {
          setPurchaseError(message);
        } else if (field === 'annual_budget_id') {
          setBudgetRequired(true);
          setBudgetError(message);
        } else if (field === 'document_number') {
          setError('document_number', { message });
        }
      }
      toast.error(apiErrorToMessage(error));
    }
  };
  const onSubmit = handleSubmit(
    (values) =>
      comparison && comparison.differences > 0 && !values.historical
        ? setDiffValues(values)
        : submitConfirm(values),
    () => setEditing(true),
  );

  const pending = confirmIntake.isPending;

  return (
    <>
      {comparison && <OrderComparisonPanel comparison={comparison} orderLabel={orderLabel} />}
      <section className="min-w-0 rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <header className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <SectionTitle icon={ClipboardCheck}>Revisión e ingreso de stock</SectionTitle>
      </header>
      <form onSubmit={onSubmit} className="flex flex-col gap-3 p-4" noValidate>
        {!intake.raw_ocr_payload.ocr_available && (
          <p className="flex items-center gap-2 rounded-md bg-warn-bg p-2.5 text-[13px] text-warn">
            <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
            El OCR no estuvo disponible: agrega los ítems de la factura a mano.
          </p>
        )}
        {intake.raw_ocr_payload.ocr_available && intake.raw_ocr_payload.items.length > 0 && (
          <p className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            {intake.raw_ocr_payload.items.length} ítem(s) detectados · {autoMatched} asociados
            automáticamente por nombre.
            {intake.raw_ocr_payload.supplier_name &&
              ` Proveedor: ${intake.raw_ocr_payload.supplier_name}.`}
          </p>
        )}

        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[13px]">
          <dt className="text-zinc-500 dark:text-zinc-400">N° de factura</dt>
          <dd className="font-code text-zinc-900 dark:text-zinc-100">{documentNumber || '—'}</dd>
          <dt className="text-zinc-500 dark:text-zinc-400">Orden de compra</dt>
          <dd className="text-zinc-900 dark:text-zinc-100">{purchaseSummary}</dd>
        </dl>

        <details
          open={editing}
          onToggle={(e) => setEditing(e.currentTarget.open)}
          className="group rounded-lg border border-zinc-200 dark:border-zinc-800"
        >
          <summary className="flex cursor-pointer list-none items-center gap-1.5 px-3 py-2 text-[13px] font-medium text-zinc-700 select-none hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100 pointer-coarse:py-3">
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform group-open:rotate-90" />
            Editar datos de la factura
          </summary>
          <div className="flex flex-col gap-3 border-t border-zinc-200 p-3 dark:border-zinc-800">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="ii-document"
            className={FIELD_LABEL_CLASS}
          >
            N° de factura
          </label>
          <input
            id="ii-document"
            {...register('document_number')}
            translate="no"
            spellCheck={false}
            autoComplete="off"
            aria-invalid={Boolean(errors.document_number) || undefined}
            disabled={pending}
            className={cn(inputClasses, 'sm:max-w-xs')}
          />
          {errors.document_number && (
            <p className={errorClasses}>{errors.document_number.message}</p>
          )}
        </div>

        {/* Una factura ligada a una orden de compra no puede ser una compra anterior. */}
        {!intake.purchase_id && (
          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-2 text-[13px] text-zinc-800 dark:text-zinc-200">
              <input type="checkbox" {...register('historical')} disabled={pending} />
              Compra anterior: no descontar presupuesto
            </label>
            {historical && (
              <>
                <label htmlFor="ii-reason" className={FIELD_LABEL_CLASS}>
                  Motivo (queda en auditoría)
                </label>
                <textarea id="ii-reason" rows={2} {...register('historical_reason')} disabled={pending} className={inputClasses} />
                {errors.historical_reason && <p className={errorClasses}>{errors.historical_reason.message}</p>}
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Se guarda como documento. Solo suman al inventario los ítems que marques.
                </p>
              </>
            )}
          </div>
        )}

        {!historical && (
        <div className="flex flex-col gap-1 sm:max-w-sm">
          <div className="flex items-center justify-between">
            <label htmlFor="ii-purchase" className={FIELD_LABEL_CLASS}>
              Orden de compra
            </label>
            {presetPurchase && (
              <button
                type="button"
                onClick={() => {
                  if (choosingPurchase) pickPurchase(presetPurchase);
                  setChoosingPurchase(!choosingPurchase);
                }}
                disabled={pending}
                className="mb-1 flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                {choosingPurchase ? (
                  <Sparkles aria-hidden="true" className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
                ) : (
                  <Pencil aria-hidden="true" className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
                )}
                <span>
                  {choosingPurchase
                    ? intake.raw_ocr_payload.purchase_detected
                      ? 'Usar la detectada'
                      : 'Usar la ligada'
                    : 'Elegir otra'}
                </span>
              </button>
            )}
          </div>
          <select
            id="ii-purchase"
            value={purchaseId}
            onChange={(e) => pickPurchase(e.target.value)}
            disabled={pending || !choosingPurchase}
            aria-invalid={Boolean(purchaseError) || undefined}
            className={cn(inputClasses, !choosingPurchase && 'opacity-60')}
          >
            <option value="">Elige una orden de compra…</option>
            <option value={DIRECT}>Sin orden de compra (factura directa)</option>
            {/* La OC ya ligada al borrador no viene en `linkable` (su propio ingreso la excluye). */}
            {intake.purchase_id && !openPurchases.some((p) => p.id === intake.purchase_id) && (
              <option value={intake.purchase_id}>
                {order?.id === intake.purchase_id
                  ? `${order.order_number ?? order.code ?? `#${order.id}`}${order.supplier?.name ? ` · ${order.supplier.name}` : ''}`
                  : (intake.purchase?.code ?? `#${intake.purchase_id}`)}
              </option>
            )}
            {openPurchases.map((p) => (
              <option key={p.id} value={p.id}>
                {p.order_number ?? p.code ?? `#${p.id}`}
                {p.supplier?.name ? ` · ${p.supplier.name}` : ''}
              </option>
            ))}
          </select>
          {purchaseError && <p className={errorClasses}>{purchaseError}</p>}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {!choosingPurchase
              ? intake.raw_ocr_payload.purchase_detected
                ? 'Detectada al leer la factura: es la orden de compra pendiente de este proveedor.'
                : 'Ligada al subir la factura.'
              : direct
                ? 'La factura llegó sin orden de compra: se descuenta del presupuesto que elijas, sin tocar las OC pendientes.'
                : 'Al confirmar, la orden queda completa y se descuenta del presupuesto el total de la factura.'}
          </p>
        </div>
        )}

        {showBudgetSelect && !historical && (
          <div className="flex flex-col gap-1">
            <label
              htmlFor="ii-budget"
              className={FIELD_LABEL_CLASS}
            >
              Presupuesto
            </label>
            <BudgetSelect
              id="ii-budget"
              value={budgetId}
              onChange={(id, selected) => {
                setBudgetId(id);
                setPickedBudget(selected);
              }}
              invalid={Boolean(budgetError)}
              disabled={pending}
              className={cn(inputClasses, 'sm:max-w-xs')}
            />
            {budgetError && <p className={errorClasses}>{budgetError}</p>}
            {intake.detected_career_id != null && (
              <DetectedCareer careerId={intake.detected_career_id} hasBudget={intake.annual_budget_id != null} />
            )}
            {pickedBudget && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Inicial <span className="font-mono">{formatCLP(pickedBudget.initial_amount)}</span>
                {' · '}reservado{' '}
                <span className="font-mono">{formatCLP(pickedBudget.reserved_amount)}</span>
                {' · '}consumido{' '}
                <span className="font-mono">{formatCLP(pickedBudget.consumed_amount)}</span>
                {' · '}libre <BudgetFreeAmount amount={pickedBudget.free_amount} />
              </p>
            )}
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {direct
                ? 'Presupuesto que paga la factura directa.'
                : 'Sin orden de compra elegida: el presupuesto al que se descuenta si no se asocia ninguna.'}
            </p>
          </div>
        )}

        {/* Bajo 48rem de ancho disponible cada ítem es una tarjeta (producto, cajón y cifras apiladas, con su
            rótulo); desde ahí, tabla. Container query: depende del ancho del modal, no de la ventana. */}
        <div className="@container rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <table className="block w-full border-collapse text-left text-sm @3xl:table">
            <thead className={cn(TABLE_HEAD_CLASS, 'hidden @3xl:table-header-group')}>
              <tr>
                <th className="min-w-56 p-2 font-medium">Producto</th>
                <th className="w-36 p-2 font-medium">Cajón</th>
                <th className="w-24 p-2 font-medium">Cant.</th>
                <th className="w-32 p-2 font-medium">P. unit.</th>
                <th className="w-28 p-2 text-right font-medium">Subtotal</th>
                <th className="w-8 p-2" />
              </tr>
            </thead>
            <tbody className="block divide-y divide-zinc-200 dark:divide-zinc-800 @3xl:table-row-group">
              {fields.map((field, index) => {
                const item = items?.[index];
                const type = item ? productTypes.get(item.product_id) : undefined;
                const needsCajon = type === 'equipo' || type === 'maqueta';
                const rowErrors = errors.items?.[index];
                const subtotal = item ? reviewTotal([item]) : 0;
                return (
                  <tr
                    key={field.id}
                    className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-2 gap-y-2 p-3 align-top @3xl:table-row @3xl:p-0"
                  >
                    <td className="col-span-2 min-w-0 @3xl:p-2">
                      {item?.detected_name && (
                        <div
                          className="mb-1 truncate text-xs text-zinc-500 dark:text-zinc-400"
                          title={item.detected_name}
                        >
                          OCR: {item.detected_name}
                        </div>
                      )}
                      <div className="flex gap-1">
                        <Controller
                          control={control}
                          name={`items.${index}.product_id`}
                          render={({ field: productField }) => (
                            <select
                              aria-label={`Producto del ítem ${index + 1}`}
                              name={productField.name}
                              ref={productField.ref}
                              value={
                                Number.isFinite(productField.value)
                                  ? String(productField.value)
                                  : ''
                              }
                              onChange={(e) => productField.onChange(toNumber(e.target.value))}
                              onBlur={productField.onBlur}
                              aria-invalid={Boolean(rowErrors?.product_id) || undefined}
                              disabled={pending}
                              className={inputClasses}
                            >
                              <option value="">Asociar producto…</option>
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {productName(p)}
                                  {p.type && p.type !== 'insumo' ? ` (${p.type})` : ''}
                                </option>
                              ))}
                            </select>
                          )}
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          title="Crear producto nuevo"
                          aria-label={`Crear producto nuevo para el ítem ${index + 1}`}
                          disabled={pending}
                          onClick={() =>
                            setSuggestFor({
                              index,
                              name: item?.detected_name ?? '',
                            })
                          }
                          className="shrink-0 px-2"
                        >
                          <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      {suggestFor?.index === index && (
                        <div className="mt-1 space-y-1 rounded border border-zinc-200 dark:border-zinc-800 p-2 text-xs">
                          {suggestions.length > 0 ? (
                            <>
                              <p className="text-zinc-500">¿Es alguno de estos productos?</p>
                              {suggestions.map((p) => (
                                <Button
                                  key={p.id}
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  className="mr-1"
                                  onClick={() => {
                                    setValue(`items.${index}.product_id`, p.id, {
                                      shouldValidate: true,
                                    });
                                    setSuggestFor(null);
                                  }}
                                >
                                  {productName(p)}
                                </Button>
                              ))}
                            </>
                          ) : (
                            <p className="text-zinc-500">
                              No existe un producto parecido; se creará uno nuevo.
                            </p>
                          )}
                          <div className="flex gap-1">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                setQuickFor(suggestFor);
                                setSuggestFor(null);
                              }}
                            >
                              {suggestions.length > 0
                                ? 'Ninguno, crear producto nuevo'
                                : 'Crear producto nuevo'}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setSuggestFor(null)}
                            >
                              Cancelar
                            </Button>
                          </div>
                        </div>
                      )}
                      {rowErrors?.product_id && (
                        <p className={errorClasses}>{rowErrors.product_id.message}</p>
                      )}
                    </td>
                    <td className="col-span-3 @3xl:p-2">
                      <span className={STACKED_LABEL_CLASS}>Cajón</span>
                      {historical && (
                        <label className="mb-1 flex items-center gap-1.5 text-xs">
                          <input type="checkbox" aria-label={`Sumar al inventario el ítem ${index + 1}`} {...register(`items.${index}.add_to_stock`)} disabled={pending} />
                          Sumar al inventario
                        </label>
                      )}
                      {needsCajon && (!historical || items?.[index]?.add_to_stock) ? (
                        <>
                          <select
                            aria-label={`Cajón del ítem ${index + 1}`}
                            {...register(`items.${index}.cajon_id`, {
                              setValueAs: optionalId,
                            })}
                            aria-invalid={Boolean(rowErrors?.cajon_id) || undefined}
                            disabled={pending}
                            className={inputClasses}
                          >
                            <option value="">Cajón…</option>
                            {(cajonesPage?.data ?? []).map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.codigo}
                                {c.location?.nombre ? ` · ${c.location.nombre}` : ''}
                              </option>
                            ))}
                          </select>
                          {rowErrors?.cajon_id && (
                            <p className={errorClasses}>{rowErrors.cajon_id.message}</p>
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                          {historical ? '—' : type === 'insumo' ? 'Suma al stock' : '—'}
                        </span>
                      )}
                    </td>
                    <td className="@3xl:p-2">
                      <span className={STACKED_LABEL_CLASS}>Cant.</span>
                      <input
                        aria-label={`Cantidad del ítem ${index + 1}`}
                        type="number"
                        min={1}
                        {...register(`items.${index}.quantity`, {
                          setValueAs: toNumber,
                        })}
                        aria-invalid={Boolean(rowErrors?.quantity) || undefined}
                        disabled={pending}
                        className={inputClasses}
                      />
                      {rowErrors?.quantity && (
                        <p className={errorClasses}>{rowErrors.quantity.message}</p>
                      )}
                    </td>
                    <td className="@3xl:p-2">
                      <span className={STACKED_LABEL_CLASS}>P. unit.</span>
                      <input
                        aria-label={`Precio unitario del ítem ${index + 1}`}
                        type="number"
                        min={0}
                        {...register(`items.${index}.unit_price`, {
                          setValueAs: toNumber,
                        })}
                        aria-invalid={Boolean(rowErrors?.unit_price) || undefined}
                        disabled={pending}
                        className={cn(inputClasses, 'text-right')}
                      />
                      {rowErrors?.unit_price && (
                        <p className={errorClasses}>{rowErrors.unit_price.message}</p>
                      )}
                    </td>
                    <td className="self-end whitespace-nowrap pb-2 text-right font-mono @3xl:p-2 @3xl:pt-4">
                      <span className={STACKED_LABEL_CLASS}>Subtotal</span>
                      {formatCLP(subtotal)}
                    </td>
                    <td className="col-start-3 row-start-1 justify-self-end @3xl:p-2 @3xl:pt-3">
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        disabled={pending}
                        aria-label={`Quitar ítem ${index + 1}`}
                        className={ICON_BUTTON_CLASS}
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {fields.length === 0 && (
                <tr className="block @3xl:table-row">
                  <td colSpan={6} className={`block p-6 @3xl:table-cell ${STATE_TEXT_CLASS}`}>
                    Sin ítems. Agrega los productos de la factura.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {errors.items?.message && <p className={errorClasses}>{errors.items.message}</p>}

          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="self-start"
            disabled={pending}
            onClick={() =>
              append({
                product_id: Number.NaN,
                detected_name: null,
                quantity: 1,
                unit_price: Number.NaN,
                cajon_id: undefined,
              })
            }
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Agregar ítem
          </Button>
          </div>
        </details>

          <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
            <span className="text-zinc-500 dark:text-zinc-400">
              Libre
              {purchaseReserved > 0 ? ' (+ reserva de la compra)' : ''}:{' '}
              <span className="font-mono text-zinc-800 dark:text-zinc-200">
                {activeBudget ? formatCLP(available) : '—'}
              </span>
            </span>
            <span
              className={cn(
                'font-mono font-semibold',
                exceeds ? 'text-danger' : 'text-zinc-900 dark:text-zinc-100',
              )}
            >
              Total {formatCLP(total)}
            </span>
          </div>
        {exceeds && (
          <p
            role="alert"
            className="flex items-center gap-1.5 text-xs text-danger"
          >
            <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />
            El total supera lo libre del presupuesto; el servidor lo rechazará, salvo que el director de carrera autorice el exceso.
          </p>
        )}

        {overBudget?.stage === 'blocked' && (
          <p
            role="alert"
            className="flex items-start gap-1.5 text-xs text-danger"
          >
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            La factura supera lo libre del presupuesto por {formatCLP(overBudget.info.overBy)}. Solo
            el director de carrera puede autorizar el exceso; pídele que confirme esta factura.
          </p>
        )}

        <div className="flex justify-end border-t border-zinc-200 dark:border-zinc-800 pt-3">
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Check aria-hidden="true" className="h-4 w-4" />}
            Confirmar e ingresar stock
          </Button>
        </div>
      </form>
      </section>
      <ConfirmDialog
        open={diffValues !== null}
        title="¿Confirmar con diferencias?"
        description={`La factura tiene ${comparison?.differences ?? 0} diferencia(s) con la OC ${orderLabel}: total factura ${formatCLP(total)}, total OC ${formatCLP(comparison?.orderTotal)}. Revisa la comparación o confirma igual.`}
        confirmLabel="Confirmar igual"
        cancelLabel="Volver"
        loading={pending}
        onConfirm={() => {
          const values = diffValues;
          setDiffValues(null);
          if (values) void submitConfirm(values);
        }}
        onCancel={() => setDiffValues(null)}
      />
      <ConfirmDialog
        open={overBudget?.stage === 'alert'}
        title="La factura supera el presupuesto"
        description={`El total de la factura (${formatCLP(overBudget?.info.total)}) excede lo libre del presupuesto (${formatCLP(overBudget?.info.freeAmount)}) por ${formatCLP(overBudget?.info.overBy)}. Como director de carrera puedes autorizar el exceso.`}
        confirmLabel="Continuar"
        variant="danger"
        onConfirm={() => setOverBudget((o) => (o ? { ...o, stage: 'final' } : o))}
        onCancel={() => setOverBudget(null)}
      />
      <ConfirmDialog
        open={overBudget?.stage === 'final'}
        title="Confirmación final: autorizar exceso"
        description={`Vas a sobrepasar el presupuesto en ${formatCLP(overBudget?.info.overBy)}. Quedará registrado a tu nombre en la auditoría y el presupuesto quedará con saldo libre negativo. Esta acción no se puede deshacer.`}
        confirmLabel="Autorizar exceso y confirmar factura"
        variant="danger"
        loading={pending}
        onConfirm={() => overBudget && void submitConfirm(overBudget.values, true)}
        onCancel={() => setOverBudget(null)}
      />
      <QuickProductDialog
        open={quickFor !== null}
        onClose={() => setQuickFor(null)}
        initialName={quickFor?.name ?? ''}
        onCreated={(product) => {
          setCreated((prev) => [product, ...prev]);
          if (quickFor)
            setValue(`items.${quickFor.index}.product_id`, product.id, {
              shouldValidate: true,
            });
        }}
      />
    </>
  );
}

