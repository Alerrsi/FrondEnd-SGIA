import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  downloadPurchaseRequestOrderFile,
  useScanPurchaseRequestOrder,
  useUploadPurchaseRequestOrder,
} from '@sgia/api-client';
import { PurchaseRequestStatus, type OrderScan, type PurchaseRequest } from '@sgia/types';
import { CircleCheck, CircleHelp, CircleX, FileDown, Loader2, ReceiptText, ShoppingCart, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCLP } from '@/features/compras/lib/format';
import { FileField } from '@/features/solicitudes-compra/components/file-field';
import { openBlob } from '@/features/solicitudes-compra/lib/open-blob';
import {
  ORDER_FILE_EXTENSIONS,
  orderUploadSchema,
  type OrderUploadValues,
  type OrderUploadParsed,
} from '@/features/solicitudes-compra/lib/quotation-upload-schema';
import { apiErrorToMessage, apiFieldErrors } from '@/lib/api-error';
import { toast } from '@/lib/toast';
import { SectionTitle } from '@/components/ui/section-title';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { FORM_CONTROL_CLASS } from '@/components/ui/form-control';
import { ButtonLink } from '@/components/shared/button-link';

const inputClasses = FORM_CONTROL_CLASS;

const errorClasses = 'text-xs text-danger';
const TERM_CLASS = 'text-zinc-500 dark:text-zinc-400';

interface OrderPanelProps {
  request: PurchaseRequest;
  canManage: boolean;
  /** DIR-01 registra facturas (`scanInvoice`). */
  canRegisterInvoice: boolean;
}

const EMPTY: OrderUploadValues = { order_number: '', file: null };

/** OC emitida fuera del sistema: se sube su archivo (reserva el total elegido) y luego se factura. */
export function OrderPanel({ request, canManage, canRegisterInvoice }: OrderPanelProps) {
  const upload = useUploadPurchaseRequestOrder();
  const scan = useScanPurchaseRequestOrder();
  /** Lectura del archivo elegido; null mientras no hay archivo leído. */
  const [scanned, setScanned] = useState<OrderScan | null>(null);
  /** Con diferencias, el director confirma que el archivo es la OC de esta solicitud. */
  const [confirmed, setConfirmed] = useState(false);
  const detected = Boolean(scanned?.order_number);
  const currentFile = useRef<File | null>(null);
  const selected = request.quotations.find((q) => q.id === request.selected_quotation_id);
  const order = request.order;
  const canUpload = canManage && order === null && request.actions.can_issue_order;
  const canInvoice = canRegisterInvoice && request.status === PurchaseRequestStatus.CON_OC;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors },
  } = useForm<OrderUploadValues, unknown, OrderUploadParsed>({ resolver: zodResolver(orderUploadSchema), defaultValues: EMPTY });

  useEffect(() => {
    reset(EMPTY);
    setScanned(null);
    setConfirmed(false);
    currentFile.current = null;
  }, [request.selected_quotation_id, reset]);

  const handleFile = async (file: File | null, onChange: (file: File | null) => void) => {
    onChange(file);
    currentFile.current = file;
    setValue('order_number', '');
    setScanned(null);
    setConfirmed(false);
    if (!file) return;
    let result: OrderScan;
    try {
      result = await scan.mutateAsync({ id: request.id, file });
    } catch {
      // Si la lectura falla, el N° se digita y la OC se revisa a mano.
      result = {
        order_number: null,
        readable: false,
        supplier: { expected: selected?.supplier?.name ?? null, detected: null, matches: null },
        items: [],
        matches: false,
      };
    }
    if (currentFile.current !== file) return;
    if (result.order_number) setValue('order_number', result.order_number, { shouldValidate: true });
    setScanned(result);
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      const updated = await upload.mutateAsync({
        id: request.id,
        payload: { file: values.file, order_number: values.order_number },
      });
      toast.success(
        `OC registrada. Se reservaron ${formatCLP(updated.order?.reserved_amount ?? selected?.total)} del presupuesto.`,
      );
    } catch (error) {
      const fieldErrors = apiFieldErrors(error);
      if (fieldErrors.order_number) setError('order_number', { message: fieldErrors.order_number });
      if (fieldErrors.file) setError('file', { message: fieldErrors.file });
      // 422 por presupuesto insuficiente u otra regla: el mensaje del backend manda.
      toast.error(apiErrorToMessage(error));
    }
  });

  const handleDownload = async () => {
    try {
      openBlob(await downloadPurchaseRequestOrderFile(request.id));
    } catch (error) {
      toast.error(apiErrorToMessage(error));
    }
  };

  const pending = upload.isPending;

  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <header className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <SectionTitle icon={ShoppingCart}>Orden de compra y factura</SectionTitle>
        <p className="mt-0.5 text-[13px] text-zinc-500 dark:text-zinc-400">
          La OC se emite fuera del sistema; aquí se sube su archivo ligado a {request.code}.
        </p>
      </header>

      <div className="flex flex-col gap-3 p-4 text-[13px] text-zinc-700 dark:text-zinc-300">
        {selected && (
          <p className="text-zinc-600 dark:text-zinc-400">
            Cotización elegida:{' '}
            <span className="font-medium text-zinc-900 dark:text-zinc-100">
              {selected.supplier?.name ?? `Proveedor #${selected.supplier_id}`}
            </span>{' '}
            · <span className="font-mono">{formatCLP(selected.total)}</span>
          </p>
        )}

        {order ? (
          <dl className="grid grid-cols-1 gap-3 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800 min-[400px]:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className={TERM_CLASS}>Código</dt>
              <dd className="font-code text-xs">{order.code ?? `#${order.id}`}</dd>
            </div>
            <div>
              <dt className={TERM_CLASS}>N° OC</dt>
              <dd className="font-code text-xs">{order.order_number ?? '—'}</dd>
            </div>
            <div>
              <dt className={TERM_CLASS}>Proveedor</dt>
              <dd>{order.supplier_name ?? '—'}</dd>
            </div>
            <div>
              <dt className={TERM_CLASS}>Estado OC</dt>
              <dd>{order.status}</dd>
            </div>
            <div>
              <dt className={TERM_CLASS}>Total</dt>
              <dd className="font-mono">{formatCLP(order.total_amount)}</dd>
            </div>
            <div>
              <dt className={TERM_CLASS}>Reservado</dt>
              <dd className="font-mono">{formatCLP(order.reserved_amount)}</dd>
            </div>
            <div className="flex flex-wrap items-center gap-3 min-[400px]:col-span-2 lg:col-span-4">
              {order.has_order_file && (
                <Button size="sm" variant="secondary" onClick={handleDownload}>
                  <FileDown aria-hidden="true" className="h-3.5 w-3.5" />
                  Ver archivo de la OC
                </Button>
              )}
              <Link
                to={`/compras/ordenes/${order.id}/trazabilidad`}
                className="text-[13px] font-medium text-accent underline underline-offset-2 hover:no-underline"
              >
                Ver trazabilidad
              </Link>
            </div>
          </dl>
        ) : canUpload ? (
          <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
            <Controller
              control={control}
              name="file"
              render={({ field }) => (
                <FileField
                  label="Archivo de la orden de compra"
                  extensions={ORDER_FILE_EXTENSIONS}
                  hint="PDF, PNG, JPG o WEBP · máx. 10 MB"
                  file={field.value}
                  onChange={(file) => void handleFile(file, field.onChange)}
                  disabled={pending || scan.isPending}
                  invalid={Boolean(errors.file)}
                />
              )}
            />
            {errors.file && <p className={errorClasses}>{errors.file.message}</p>}
            {scan.isPending && (
              <p className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400" role="status">
                <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                Leyendo el N° de la orden de compra…
              </p>
            )}
            {scanned !== null && (
              <div className="flex flex-col gap-1">
                <label htmlFor="oc-number" className={FIELD_LABEL_CLASS}>
                  N° de la orden de compra
                </label>
                <input
                  id="oc-number"
                  {...register('order_number')}
                  readOnly={detected}
                  aria-describedby="oc-number-hint"
                  aria-invalid={Boolean(errors.order_number) || undefined}
                  disabled={pending}
                  className={`${inputClasses} sm:max-w-xs${detected ? ' bg-zinc-50 font-code dark:bg-zinc-800/60' : ''}`}
                />
                <p id="oc-number-hint" className="text-xs text-zinc-500 dark:text-zinc-400">
                  {detected
                    ? 'Leído del archivo. Si no corresponde, elige el archivo correcto.'
                    : 'No se pudo leer el número del archivo: escríbelo tal como aparece en la OC.'}
                </p>
                {errors.order_number && <p className={errorClasses}>{errors.order_number.message}</p>}
              </div>
            )}
            {scanned !== null && (
              <OrderComparison scan={scanned} code={request.code} confirmed={confirmed} onConfirm={setConfirmed} disabled={pending} />
            )}
            <div>
              <Button type="submit" size="sm" disabled={pending || scanned === null || (!scanned.matches && !confirmed)}>
                {pending ? (
                  <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                )}
                Subir OC y reservar presupuesto
              </Button>
            </div>
          </form>
        ) : (
          <p className="text-zinc-500 dark:text-zinc-400">
            {request.selected_quotation_id === null
              ? 'Primero elige una cotización.'
              : 'Sin orden de compra registrada.'}
          </p>
        )}

        {request.invoices.length > 0 && (
          <ul className="flex flex-col gap-1.5 border-t border-zinc-200 pt-3 dark:border-zinc-800">
            {request.invoices.map((inv) => (
              <li key={inv.id} className="flex flex-wrap items-center gap-2">
                <ReceiptText aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
                <span>
                  Factura <span className="font-code text-xs">{inv.document_number ?? `#${inv.id}`}</span>
                </span>
                <Badge
                  tone={
                    inv.status === 'confirmado'
                      ? 'success'
                      : inv.status === 'anulado'
                        ? 'retired'
                        : 'warning'
                  }
                  dot
                >
                  {inv.status}
                </Badge>
                {inv.total_deducted > 0 && (
                  <span className="font-mono text-zinc-500 dark:text-zinc-400">{formatCLP(inv.total_deducted)}</span>
                )}
              </li>
            ))}
          </ul>
        )}

        {request.status === PurchaseRequestStatus.FACTURADA && (
          <p className="text-zinc-500 dark:text-zinc-400">
            Si se anula la factura, la solicitud vuelve a «Con OC» y se puede registrar otra.
          </p>
        )}

        {canInvoice && (
          <div>
            <ButtonLink
              variant="primary"
              size="sm"
              to={`/compras/facturas?solicitud=${encodeURIComponent(request.code)}`}
            >
              <ReceiptText aria-hidden="true" className="h-3.5 w-3.5" />
              Registrar factura
            </ButtonLink>
          </div>
        )}
      </div>
    </section>
  );
}

interface OrderComparisonProps {
  scan: OrderScan;
  code: string;
  confirmed: boolean;
  onConfirm: (value: boolean) => void;
  disabled: boolean;
}

/** Proveedor y productos de la cotización elegida frente a lo leído en la OC. */
export function OrderComparison({ scan, code, confirmed, onConfirm, disabled }: OrderComparisonProps) {
  const supplierLabel =
    scan.supplier.matches === null
      ? 'No se reconoció al proveedor en la OC'
      : scan.supplier.matches
        ? `Proveedor: ${scan.supplier.expected ?? '—'}`
        : `La OC es de ${scan.supplier.detected ?? 'otro proveedor'}, no de ${scan.supplier.expected ?? 'la cotización elegida'}`;

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
      <p className={FIELD_LABEL_CLASS}>Comparación con la cotización elegida</p>
      {!scan.readable ? (
        <p className="text-zinc-500 dark:text-zinc-400">No se pudo leer el archivo: revisa a mano que sea la OC de {code}.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          <ComparisonRow ok={scan.supplier.matches} label={supplierLabel} />
          {scan.items.map((item) => (
            <ComparisonRow
              key={item.purchase_request_item_id}
              ok={item.detected_name !== null}
              label={item.product_name}
              detail={item.detected_name ?? 'No aparece en la OC'}
            />
          ))}
        </ul>
      )}
      {scan.matches ? (
        <p className="text-ok">La OC corresponde a {code}.</p>
      ) : (
        <div className="flex flex-col gap-2 rounded-md bg-warn-bg p-2.5 text-warn">
          <p>
            {scan.readable
              ? `La OC no coincide del todo con ${code}. Revisa que sea el archivo correcto antes de subirlo.`
              : 'Sin lectura no se puede comprobar la OC.'}
          </p>
          <label className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
            <input type="checkbox" checked={confirmed} onChange={(e) => onConfirm(e.target.checked)} disabled={disabled} />
            Revisé el archivo y es la OC de {code}
          </label>
        </div>
      )}
    </div>
  );
}

function ComparisonRow({ ok, label, detail }: { ok: boolean | null; label: string; detail?: string }) {
  const Icon = ok === null ? CircleHelp : ok ? CircleCheck : CircleX;
  const tone = ok === null ? 'text-zinc-400' : ok ? 'text-ok' : 'text-danger';
  return (
    <li className="flex items-start gap-2">
      <Icon aria-label={ok === null ? 'Sin reconocer' : ok ? 'Coincide' : 'No coincide'} className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${tone}`} />
      <span className="min-w-0">
        {label}
        {detail && <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">{detail}</span>}
      </span>
    </li>
  );
}
