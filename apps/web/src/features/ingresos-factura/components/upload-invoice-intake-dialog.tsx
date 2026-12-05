import { useEffect, useState } from 'react';
import { FilePicker } from '@/components/ui/file-picker';
import { ApiRequestError, useUploadInvoiceIntake } from '@sgia/api-client';
import type { InvoiceIntake } from '@sgia/types';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { normalizePurchaseRequestCode } from '@/features/solicitudes-compra/lib/purchase-request-code';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { apiErrorToMessage, apiFieldErrors } from '@/lib/api-error';
import { toast } from '@/lib/toast';

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];

const errorClasses = 'mt-1 text-xs text-danger';

interface UploadInvoiceIntakeDialogProps {
  open: boolean;
  onClose: () => void;
  onUploaded: (intake: InvoiceIntake) => void;
  /** Código `SC-AAAA-NNNN` precargado (desde el detalle de la solicitud). */
  initialRequestCode?: string;
  /** Desde una OC (`?compra=`): se envía `purchase_id` para ligar la factura. */
  initialPurchaseId?: number;
  /** Presupuesto de esa OC (`?presupuesto=`). */
  initialBudgetId?: number;
}

/**
 * Paso 1: solo el archivo. La OC (o que llegó directo) se elige después, en la página de la factura.
 * Desde una solicitud (`?solicitud=`) o una OC (`?compra=`) se liga sola, sin preguntar.
 * El backend corre el OCR y crea el borrador.
 */
export function UploadInvoiceIntakeDialog({
  open,
  onClose,
  onUploaded,
  initialRequestCode = '',
  initialPurchaseId,
  initialBudgetId,
}: UploadInvoiceIntakeDialogProps) {
  const upload = useUploadInvoiceIntake();
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setErrors({});
  }, [open]);

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_BYTES) {
      setErrors((e) => ({ ...e, file: 'El archivo no puede superar 10 MB.' }));
      return;
    }
    if (!ACCEPTED.includes(f.type)) {
      setErrors((e) => ({
        ...e,
        file: 'Formato no soportado: usa PDF, PNG, JPG o WEBP.',
      }));
      return;
    }
    setErrors(({ file: _omit, ...rest }) => rest);
    setFile(f);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrors({ file: 'Selecciona el archivo de la factura.' });
      return;
    }
    const code = normalizePurchaseRequestCode(initialRequestCode);

    try {
      const intake = await upload.mutateAsync({
        file,
        ...(code ? { purchase_request_code: code } : {}),
        // El código de solicitud ya resuelve la OC; si no viene, se respeta la OC de origen.
        ...(!code && initialPurchaseId ? { purchase_id: initialPurchaseId } : {}),
        ...(!code && initialBudgetId ? { annual_budget_id: initialBudgetId } : {}),
      });
      toast.success(
        intake.raw_ocr_payload.ocr_available
          ? `Borrador creado: ${intake.raw_ocr_payload.items.length} ítem(s) detectados para revisar.`
          : 'Borrador creado sin lectura OCR: carga los ítems a mano.',
      );
      onUploaded(intake);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 429) {
        toast.error('Demasiadas facturas en poco tiempo. Espera un minuto e inténtalo de nuevo.');
        return;
      }
      // Un error del código o la OC de origen se muestra junto al archivo: es lo único en pantalla.
      const fieldErrors = apiFieldErrors(error);
      setErrors({ file: fieldErrors.file ?? fieldErrors.purchase_request_code ?? fieldErrors.purchase_id ?? '' });
      toast.error(apiErrorToMessage(error));
    }
  };

  const pending = upload.isPending;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      hasUnsavedChanges={Boolean(file) && !pending}
      title="Subir factura"
      description="Se guarda el archivo, se lee con OCR y se crea un borrador. Nada se descuenta hasta que lo confirmes."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <FilePicker
          label="Archivo de factura"
          buttonText="Elegir factura"
          hint="PDF o foto · máx. 10 MB"
          accept=".pdf,.png,.jpg,.jpeg,.webp"
          file={file}
          loading={pending}
          loadingText="Leyendo la factura con OCR…"
          onFiles={(files) => pickFile(files[0])}
          onClear={() => setFile(null)}
        />
        {errors.file && <p className={errorClasses}>{errors.file}</p>}
        {initialRequestCode && (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Se ligará a la orden de compra de la solicitud <span className="font-code">{initialRequestCode}</span>.
          </p>
        )}

        <DialogFooter>
          <DialogCloseButton disabled={pending}>Cancelar</DialogCloseButton>
          <Button type="submit" size="sm" disabled={pending}>
            {pending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            Subir y leer factura
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
