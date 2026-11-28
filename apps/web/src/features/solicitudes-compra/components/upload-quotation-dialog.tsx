import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useScanPurchaseRequestQuotation, useUploadPurchaseRequestQuotation } from '@sgia/api-client';
import type { PurchaseRequest } from '@sgia/types';
import { Calculator, Loader2, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { formatCLP } from '@/features/compras/lib/format';
import { todayIso } from '@/features/profesor/lib/dates';
import { FileField } from '@/features/solicitudes-compra/components/file-field';
import {
  itemsSubtotal,
  QUOTATION_FILE_EXTENSIONS,
  quotationUploadSchema,
  type QuotationUploadValues,
  type QuotationUploadParsed,
} from '@/features/solicitudes-compra/lib/quotation-upload-schema';
import { apiErrorToMessage, apiFieldErrors } from '@/lib/api-error';
import { toast } from '@/lib/toast';
import { FIELD_LABEL_CLASS, TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { FILTER_CONTROL_CLASS, FORM_CONTROL_CLASS } from '@/components/ui/form-control';
import { TD_COMPACT_CLASS, TH_CLASS } from '@/components/ui/table-styles';

const inputClasses = FORM_CONTROL_CLASS;
const thCompact = TH_CLASS.replace('px-4 py-2.5', 'px-3 py-2');

const labelClasses = FIELD_LABEL_CLASS;

const errorClasses = 'text-xs text-danger';

interface UploadQuotationDialogProps {
  open: boolean;
  onClose: () => void;
  request: PurchaseRequest;
}

function defaults(request: PurchaseRequest): QuotationUploadValues {
  return {
    supplier_id: Number.NaN,
    file: null,
    total: Number.NaN,
    received_at: '',
    items: request.items.map((i) => ({ purchase_request_item_id: i.id, unit_price: Number.NaN })),
  };
}

/** Sube a mano una cotización recibida por correo: proveedor contactado, archivo, total y precios. */
export function UploadQuotationDialog({ open, onClose, request }: UploadQuotationDialogProps) {
  const upload = useUploadPurchaseRequestQuotation();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isDirty },
  } = useForm<QuotationUploadValues, unknown, QuotationUploadParsed>({
    resolver: zodResolver(quotationUploadSchema),
    defaultValues: defaults(request),
  });
  const items = useWatch({ control, name: 'items' });

  const scan = useScanPurchaseRequestQuotation();
  const [queue, setQueue] = useState<File[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const currentFile = useRef<File | null>(null);
  const wasOpen = useRef(false);

  // Solo al abrir: tras guardar una cotización `request` cambia y no debe borrar la siguiente en cola.
  useEffect(() => {
    if (open && !wasOpen.current) {
      reset(defaults(request));
      setQueue([]);
      setWarnings([]);
      currentFile.current = null;
    }
    wasOpen.current = open;
  }, [open, request, reset]);

  /** Lee el archivo y propone los datos; el usuario los revisa antes de guardar. */
  const readFile = async (file: File | null, source: PurchaseRequest) => {
    currentFile.current = file;
    setWarnings([]);
    if (!file) return;
    try {
      const result = await scan.mutateAsync({ id: source.id, file });
      if (currentFile.current !== file) return;
      const options = { shouldDirty: true };
      const taken = new Set(source.quotations.map((q) => q.supplier_id));
      if (result.supplier_id && !taken.has(result.supplier_id)) setValue('supplier_id', result.supplier_id, options);
      if (result.total) setValue('total', result.total, options);
      if (result.received_at) setValue('received_at', result.received_at, options);
      source.items.forEach((item, index) => {
        const found = result.items.find((i) => i.purchase_request_item_id === item.id);
        if (found) setValue(`items.${index}.unit_price`, found.unit_price, options);
      });
      setWarnings(result.warnings);
    } catch (error) {
      setWarnings([`No se pudo leer automáticamente: ${apiErrorToMessage(error)}`]);
    }
  };

  // Solo proveedores contactados que aún no tienen cotización subida (unique por proveedor).
  const quoted = useMemo(() => new Set(request.quotations.map((q) => q.supplier_id)), [request]);
  const candidates = request.suppliers.filter((s) => !quoted.has(s.supplier_id));
  const quantities = useMemo(
    () => new Map(request.items.map((i) => [i.id, i.quantity])),
    [request.items],
  );
  const subtotal = itemsSubtotal(items ?? [], quantities);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const updated = await upload.mutateAsync({
        id: request.id,
        payload: {
          supplier_id: values.supplier_id,
          file: values.file,
          total: values.total,
          received_at: values.received_at || undefined,
          // Los renglones vacíos no se envían: quedan como «Falla» en la comparación.
          items: values.items.filter((i) => Number.isFinite(i.unit_price)),
        },
      });
      toast.success(
        `Cotización registrada: ${updated.quotations_count} de ${request.min_quotations} mínimas.`,
      );
      const [next, ...rest] = queue;
      if (!next) {
        onClose();
        return;
      }
      setQueue(rest);
      reset({ ...defaults(updated), file: next });
      void readFile(next, updated);
    } catch (error) {
      for (const [field, message] of Object.entries(apiFieldErrors(error))) {
        const match = /^items\.(\d+)\.(unit_price|purchase_request_item_id)$/.exec(field);
        if (match) toast.error(message);
        else if (
          field === 'supplier_id' ||
          field === 'file' ||
          field === 'total' ||
          field === 'received_at'
        )
          setError(field, { message });
        else if (field === 'items') toast.error(message);
      }
      toast.error(apiErrorToMessage(error));
    }
  });

  const pending = upload.isPending;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      hasUnsavedChanges={isDirty}
      title={`Subir cotización · ${request.code}`}
      description="Las cotizaciones no entran solas: sube el archivo que respondió el proveedor y digita el total y los precios unitarios."
      size="lg"
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q-supplier" className={labelClasses}>
            Proveedor contactado
          </label>
          <select
            id="q-supplier"
            {...register('supplier_id', { valueAsNumber: true })}
            aria-invalid={Boolean(errors.supplier_id) || undefined}
            disabled={pending}
            className={inputClasses}
          >
            <option value="">Selecciona un proveedor…</option>
            {candidates.map((s) => (
              <option key={s.supplier_id} value={s.supplier_id}>
                {s.supplier?.name ?? `Proveedor #${s.supplier_id}`}
              </option>
            ))}
          </select>
          {candidates.length === 0 && (
            <p className="text-xs text-zinc-500">
              Todos los proveedores contactados ya tienen cotización subida.
            </p>
          )}
          {errors.supplier_id && <p className={errorClasses}>{errors.supplier_id.message}</p>}
        </div>

        <div className="flex flex-col gap-1.5">
          <span className={labelClasses}>Archivo de la cotización</span>
          <Controller
            control={control}
            name="file"
            render={({ field }) => (
              <FileField
                label="Archivo de la cotización"
                extensions={QUOTATION_FILE_EXTENSIONS}
                hint="PDF o imagen se leen solos; Word y Excel no · máx. 10 MB · puedes elegir varios"
                file={field.value}
                onChange={(file) => {
                  field.onChange(file);
                  void readFile(file, request);
                }}
                onExtraFiles={setQueue}
                disabled={pending}
                invalid={Boolean(errors.file)}
              />
            )}
          />
          {errors.file && <p className={errorClasses}>{errors.file.message}</p>}
          {queue.length > 0 && <p className="text-xs text-zinc-500">En espera: {queue.length} archivo(s) más.</p>}
          {scan.isPending && <p className="text-[13px] text-zinc-500">Leyendo el archivo…</p>}
          {warnings.length > 0 && (
            <ul className="rounded-md bg-warn-bg p-2.5 text-[13px] text-warn">
              {warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Revisa siempre lo leído antes de guardar.</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="q-received" className={labelClasses}>
            Fecha de recepción (opcional)
          </label>
          <input
            id="q-received"
            type="date"
            max={todayIso()}
            {...register('received_at')}
            aria-invalid={Boolean(errors.received_at) || undefined}
            disabled={pending}
            className={`${inputClasses} max-w-xs`}
          />
          {errors.received_at && <p className={errorClasses}>{errors.received_at.message}</p>}
        </div>

        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
          Indica el precio unitario de cada producto. Si el proveedor no cotizó alguno, déjalo vacío.
        </p>
        {errors.items?.root?.message && <p className={errorClasses}>{errors.items.root.message}</p>}
        {errors.items?.message && <p className={errorClasses}>{errors.items.message}</p>}
        <div className="overflow-x-auto rounded-md border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left">
            <thead className={TABLE_HEAD_CLASS}>
              <tr>
                <th className={thCompact}>Producto</th>
                <th className={`${thCompact} text-right`}>Cant.</th>
                <th className={`${thCompact} text-right`}>Precio unit.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {request.items.map((item, index) => {
                const priceError = errors.items?.[index]?.unit_price?.message;
                return (
                  <tr key={item.id}>
                    <td className={`${TD_COMPACT_CLASS} text-zinc-800 dark:text-zinc-200`}>
                      {item.product_name}
                    </td>
                    <td className={`${TD_COMPACT_CLASS} text-right font-mono`}>{item.quantity}</td>
                    <td className={`${TD_COMPACT_CLASS} text-right`}>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        aria-label={`Precio unitario de ${item.product_name}`}
                        aria-invalid={Boolean(priceError) || undefined}
                        disabled={pending}
                        {...register(`items.${index}.unit_price`, { valueAsNumber: true })}
                        className={`${FILTER_CONTROL_CLASS} w-28 text-right font-mono`}
                      />
                      {priceError && <p className={errorClasses}>{priceError}</p>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="q-total" className={labelClasses}>
            Total de la cotización (CLP)
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="q-total"
              type="number"
              min={0}
              step="1"
              {...register('total', { valueAsNumber: true })}
              aria-invalid={Boolean(errors.total) || undefined}
              disabled={pending}
              className={`${inputClasses} max-w-xs`}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending || subtotal <= 0}
              onClick={() => setValue('total', subtotal, { shouldDirty: true, shouldValidate: true })}
            >
              <Calculator aria-hidden="true" className="h-3.5 w-3.5" />
              Usar suma ({formatCLP(subtotal)})
            </Button>
          </div>
          {errors.total && <p className={errorClasses}>{errors.total.message}</p>}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Este total es lo que se reserva del presupuesto si eliges esta cotización (puede incluir
            despacho o impuestos).
          </p>
        </div>

        <DialogFooter>
          <DialogCloseButton disabled={pending}>Cancelar</DialogCloseButton>
          <Button type="submit" size="sm" disabled={pending || candidates.length === 0}>
            {pending ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Upload aria-hidden="true" className="h-4 w-4" />}
            Subir cotización
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
