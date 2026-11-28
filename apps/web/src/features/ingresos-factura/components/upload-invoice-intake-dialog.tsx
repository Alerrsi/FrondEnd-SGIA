import { useEffect, useState } from 'react';
import { FilePicker } from '@/components/ui/file-picker';
import { ApiRequestError, useUploadInvoiceIntake } from '@sgia/api-client';
import type { InvoiceIntake } from '@sgia/types';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PurchaseRequestCodeField } from '@/features/ingresos-factura/components/purchase-request-code-field';
import {
  isPurchaseRequestCode,
  normalizePurchaseRequestCode,
} from '@/features/solicitudes-compra/lib/purchase-request-code';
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
 * Paso 1: el archivo y, opcionalmente, el código de la solicitud (`purchase_request_code`) o la OC
 * de origen (`purchase_id` + `annual_budget_id`, desde `?compra=`) para ligar la factura.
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
  const [requestCode, setRequestCode] = useState(initialRequestCode);

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setErrors({});
    setRequestCode(initialRequestCode);
  }, [open, initialRequestCode]);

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
    const code = normalizePurchaseRequestCode(requestCode);
    const nextErrors: Record<string, string> = {};
    if (!file) nextErrors.file = 'Selecciona el archivo de la factura.';
    if (code && !isPurchaseRequestCode(code)) {
      nextErrors.purchase_request_code = 'El código debe tener el formato SC-AAAA-NNNN.';
    }
    setErrors(nextErrors);
    if (!file || Object.keys(nextErrors).length > 0) return;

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
      setErrors(apiFieldErrors(error));
      toast.error(apiErrorToMessage(error));
    }
  };

  const pending = upload.isPending;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      hasUnsavedChanges={(Boolean(file) || requestCode !== initialRequestCode) && !pending}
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

        <PurchaseRequestCodeField
          value={requestCode}
          onChange={(v) => {
            setRequestCode(v);
            setErrors(({ purchase_request_code: _omit, ...rest }) => rest);
          }}
          disabled={pending}
          error={errors.purchase_request_code}
        />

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
