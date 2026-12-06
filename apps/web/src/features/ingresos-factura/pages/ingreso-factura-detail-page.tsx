import { useState } from 'react';
import {
  useBudget,
  useInvoiceIntake,
  useInvoiceIntakeFile,
  useProducts,
  usePurchase,
  usePurchaseRequestOrderFile,
} from '@sgia/api-client';
import { InvoiceIntakeStatus } from '@sgia/types';
import { ArrowLeft, Ban, FileText, Loader2, Maximize2, ReceiptText, ShoppingCart } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { PageHeader } from '@/components/ui/page-header';
import { SectionTitle } from '@/components/ui/section-title';
import { Skeleton } from '@/components/ui/skeleton';
import { ICON_BUTTON_CLASS } from '@/components/ui/table-styles';
import { STATE_TEXT_CLASS, TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { formatCLP, formatDate } from '@/features/compras/lib/format';
import { CancelInvoiceIntakeDialog } from '@/features/ingresos-factura/components/cancel-invoice-intake-dialog';
import { FilePreview } from '@/features/ingresos-factura/components/file-preview';
import { InvoiceIntakeStatusBadge } from '@/features/ingresos-factura/components/invoice-intake-status-badge';
import { InvoiceReviewForm } from '@/features/ingresos-factura/components/invoice-review-form';
import { OrderComparisonPanel } from '@/features/ingresos-factura/components/order-comparison-panel';
import { compareWithOrder } from '@/features/ingresos-factura/lib/compare-with-order';
import { careerLabel } from '@/features/presupuestos/lib/budget-label';

const BACK_LINK_CLASS =
  'inline-flex w-fit items-center gap-1 rounded text-[13px] text-zinc-500 transition-colors duration-150 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100';
const CARD_CLASS =
  'flex min-w-0 flex-col rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900';
const CARD_HEADER_CLASS = 'border-b border-zinc-200 px-4 py-3 dark:border-zinc-800';
const CARD_HEADER_ROW_CLASS = `${CARD_HEADER_CLASS} flex items-center justify-between gap-2`;
const EMPTY_DOC_CLASS =
  'flex min-h-48 flex-1 items-center justify-center rounded-lg border border-dashed border-zinc-300 p-6 text-center text-[13px] text-zinc-500 dark:border-zinc-700 dark:text-zinc-400';

/**
 * Detalle de una factura: la comparación con la OC y la revisión a la izquierda; la factura y su OC en una
 * columna lateral fija (se agrandan en un diálogo).
 */
export default function IngresoFacturaDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const validId = Number.isInteger(id) && id > 0 ? id : undefined;

  const { data: intake, isLoading, isError } = useInvoiceIntake(validId);
  const { data: budget } = useBudget(intake?.annual_budget_id ?? undefined);
  // La OC elegida en la revisión manda; mientras no se toque, la ligada al subir.
  const [picked, setPicked] = useState<{ id: number | undefined } | null>(null);
  const purchaseId = picked ? picked.id : (intake?.purchase_id ?? undefined);
  const { data: purchase } = usePurchase(purchaseId);
  const invoiceFile = useInvoiceIntakeFile(intake?.id, Boolean(intake?.has_file));
  const orderRequestId = purchase?.has_order_file ? purchase.purchase_request_id : null;
  const orderFile = usePurchaseRequestOrderFile(orderRequestId);
  // El catálogo se carga antes de montar la revisión para asociar los ítems del OCR por nombre.
  const { data: catalog, isSuccess: catalogReady } = useProducts({ page: 1, per_page: 100 });
  const [cancelling, setCancelling] = useState(false);
  const [expanded, setExpanded] = useState<'factura' | 'orden' | null>(null);

  if (isLoading) {
    return (
      <div role="status" className="flex flex-col gap-6">
        <span className="sr-only">Cargando factura…</span>
        <Skeleton className="h-8 w-72" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (isError || !intake) {
    return (
      <div className="flex flex-col gap-3">
        <Link to="/compras/facturas" className={BACK_LINK_CLASS}>
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          Volver a facturas
        </Link>
        <ErrorState>No se encontró la factura.</ErrorState>
      </div>
    );
  }

  const isDraft = intake.status === InvoiceIntakeStatus.BORRADOR;
  const canCancel = intake.status !== InvoiceIntakeStatus.ANULADO;
  const orderLabel = purchase ? (purchase.order_number ?? purchase.code ?? `#${purchase.id}`) : '';
  const confirmedComparison =
    !isDraft && purchase
      ? compareWithOrder(
          intake.items.map((it) => ({
            product_id: it.product_id,
            name: it.product?.nombre ?? it.product?.name ?? it.detected_name ?? `Producto #${it.product_id}`,
            quantity: it.quantity,
            unit_price: it.unit_price,
          })),
          purchase.items,
        )
      : undefined;

  return (
    <div className="flex flex-col gap-6">
      <Link to="/compras/facturas" className={`${BACK_LINK_CLASS} -mb-3`}>
        <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
        Facturas
      </Link>

      <PageHeader
        icon={ReceiptText}
        title={
          <span className="font-code text-lg sm:text-xl">
            {intake.document_number ?? `Ingreso #${intake.id}`}
          </span>
        }
        aside={<InvoiceIntakeStatusBadge status={intake.status} />}
        description={
          <>
            Recibida {formatDate(intake.received_at ?? intake.created_at)}
            {intake.raw_ocr_payload.supplier_name && ` · ${intake.raw_ocr_payload.supplier_name}`}
            {budget
              ? ` · ${careerLabel(budget)} · ${budget.year}`
              : intake.is_historical
                ? ` · Compra anterior, sin presupuesto. Motivo: ${intake.historical_reason}`
                : ''}
            {intake.without_purchase && !purchase && ' · Factura directa, sin orden de compra'}
            {intake.cancellation_reason && ` · Anulada. Razón: ${intake.cancellation_reason}`}
            {purchase?.purchase_request && (
              <>
                {' · '}
                <Link
                  to={`/compras/solicitudes/${purchase.purchase_request.id}`}
                  className="font-code underline-offset-2 hover:underline"
                >
                  {purchase.purchase_request.code}
                </Link>
              </>
            )}
          </>
        }
        actions={
          canCancel && (
            <Button variant="secondary" onClick={() => setCancelling(true)}>
              <Ban aria-hidden="true" className="h-3.5 w-3.5" />
              {isDraft ? 'Anular borrador' : 'Anular factura'}
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <aside aria-label="Documentos" className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:order-2">
        <section className={CARD_CLASS}>
          <header className={CARD_HEADER_ROW_CLASS}>
            <SectionTitle icon={FileText}>Factura</SectionTitle>
            {intake.has_file && (
              <button type="button" onClick={() => setExpanded('factura')} aria-label="Agrandar la factura" title="Agrandar" className={ICON_BUTTON_CLASS}>
                <Maximize2 aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            )}
          </header>
          <div className="flex flex-col p-3">
            <FilePreview
              blob={invoiceFile.data}
              isLoading={invoiceFile.isLoading}
              isError={invoiceFile.isError}
              hasFile={intake.has_file}
              label="factura"
              size="compact"
            />
          </div>
        </section>
        <section className={CARD_CLASS}>
          <header className={CARD_HEADER_ROW_CLASS}>
            <div className="min-w-0">
              <SectionTitle icon={ShoppingCart}>Orden de compra {orderLabel}</SectionTitle>
              {purchase?.supplier?.name && (
                <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400" title={purchase.supplier.name}>
                  {purchase.supplier.name}
                </p>
              )}
            </div>
            {orderRequestId != null && (
              <button type="button" onClick={() => setExpanded('orden')} aria-label="Agrandar la orden de compra" title="Agrandar" className={ICON_BUTTON_CLASS}>
                <Maximize2 aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            )}
          </header>
          <div className="flex flex-col p-3">
            {orderRequestId != null ? (
              <FilePreview
                blob={orderFile.data}
                isLoading={orderFile.isLoading}
                isError={orderFile.isError}
                hasFile
                label="orden de compra"
                size="compact"
              />
            ) : (
              <p className={EMPTY_DOC_CLASS}>
                {purchase
                  ? 'Sin archivo subido; la comparación usa sus productos.'
                  : intake.without_purchase
                    ? 'Factura directa: llegó sin orden de compra.'
                    : 'Sin orden de compra asociada.'}
              </p>
            )}
          </div>
        </section>
        </aside>
        <div className="flex min-w-0 flex-col gap-4 lg:order-1">
        {isDraft ? (
          catalogReady ? (
            <InvoiceReviewForm
              key={intake.id}
              intake={intake}
              catalog={catalog?.data ?? []}
              budget={budget}
              purchaseReserved={purchase?.reserved_amount ?? 0}
              onPurchaseChange={(next) => setPicked({ id: next })}
            />
          ) : (
            <div className={`flex items-center justify-center py-10 ${STATE_TEXT_CLASS}`}>
              <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
              Cargando catálogo de productos…
            </div>
          )
        ) : (
          <>
            {confirmedComparison && (
              <OrderComparisonPanel comparison={confirmedComparison} orderLabel={orderLabel} />
            )}
            <section className={CARD_CLASS}>
              <header className={CARD_HEADER_CLASS}>
                <SectionTitle icon={ReceiptText}>Ítems ingresados ({intake.items.length})</SectionTitle>
              </header>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px] text-zinc-700 dark:text-zinc-300">
                  <thead className={TABLE_HEAD_CLASS}>
                    <tr>
                      <th className="px-4 py-2 font-medium">Producto</th>
                      <th className="px-4 py-2 text-right font-medium">Cant.</th>
                      <th className="px-4 py-2 text-right font-medium">P. unit.</th>
                      <th className="px-4 py-2 text-right font-medium">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {intake.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-2">
                          <div className="text-zinc-800 dark:text-zinc-200">
                            {item.product?.nombre ?? item.product?.name ?? `Producto #${item.product_id}`}
                          </div>
                          {item.detected_name && (
                            <div className="text-xs text-zinc-500 dark:text-zinc-400">OCR: {item.detected_name}</div>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 text-right font-mono">{item.quantity}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-right font-mono">{formatCLP(item.unit_price)}</td>
                        <td className="whitespace-nowrap px-4 py-2 text-right font-mono">{formatCLP(item.subtotal)}</td>
                      </tr>
                    ))}
                    {intake.items.length === 0 && (
                      <tr>
                        <td colSpan={4} className={`px-4 py-6 ${STATE_TEXT_CLASS}`}>
                          Sin ítems registrados.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-zinc-200 font-medium text-zinc-900 dark:border-zinc-800 dark:text-zinc-100">
                      <td className="px-4 py-2" colSpan={3}>
                        Total descontado
                      </td>
                      <td className="whitespace-nowrap px-4 py-2 text-right font-mono">
                        {formatCLP(intake.total_deducted)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          </>
        )}
        </div>
      </div>

      <Dialog
        open={expanded !== null}
        onClose={() => setExpanded(null)}
        title={expanded === 'orden' ? `Orden de compra ${orderLabel}` : `Factura ${intake.document_number ?? ''}`.trim()}
        size="2xl"
      >
        {expanded === 'orden' ? (
          <FilePreview blob={orderFile.data} isLoading={orderFile.isLoading} isError={orderFile.isError} hasFile label="orden de compra" />
        ) : (
          <FilePreview
            blob={invoiceFile.data}
            isLoading={invoiceFile.isLoading}
            isError={invoiceFile.isError}
            hasFile={intake.has_file}
            label="factura"
          />
        )}
      </Dialog>

      {cancelling && <CancelInvoiceIntakeDialog intake={intake} onClose={() => setCancelling(false)} />}
    </div>
  );
}
