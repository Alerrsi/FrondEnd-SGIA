import { useEffect, useState } from 'react';
import { useCancelInvoiceIntake } from '@sgia/api-client';
import { InvoiceIntakeStatus, type InvoiceIntake } from '@sgia/types';
import { AlertTriangle, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { FORM_CONTROL_BASE_CLASS } from '@/components/ui/form-control';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { formatCLP } from '@/features/compras/lib/format';
import { apiErrorToMessage, apiFieldErrors } from '@/lib/api-error';
import { toast } from '@/lib/toast';

interface CancelInvoiceIntakeDialogProps {
  intake: InvoiceIntake | null;
  onClose: () => void;
  onCancelled?: (intake: InvoiceIntake) => void;
}

/**
 * Anular un borrador no tiene efecto; anular uno confirmado revierte todo (stock, unidades y monto)
 * o nada: si la reversa no es posible el backend responde 422 en `items` y se muestra aquí.
 */
export function CancelInvoiceIntakeDialog({
  intake,
  onClose,
  onCancelled,
}: CancelInvoiceIntakeDialogProps) {
  const cancelIntake = useCancelInvoiceIntake();
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  useEffect(() => {
    setBlockedReason(null);
    setReason('');
    setReasonError(null);
  }, [intake?.id]);

  if (!intake) return null;
  const confirmed = intake.status === InvoiceIntakeStatus.CONFIRMADO;
  const label = intake.document_number ?? `#${intake.id}`;

  const handleCancel = async () => {
    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      setReasonError('Indica la razón de la anulación (mínimo 5 caracteres).');
      return;
    }
    setReasonError(null);
    try {
      const result = await cancelIntake.mutateAsync({ id: intake.id, reason: trimmed });
      toast.success(
        confirmed
          ? `Factura ${label} anulada: se revirtió el stock y se repusieron ${formatCLP(intake.total_deducted)}.`
          : `Borrador ${label} anulado.`,
      );
      onCancelled?.(result);
      onClose();
    } catch (error) {
      const fields = apiFieldErrors(error);
      if (fields.reason) {
        setReasonError(fields.reason);
        return;
      }
      const message = fields.items ?? fields.status ?? apiErrorToMessage(error);
      setBlockedReason(message);
      toast.error(message);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={confirmed ? `Anular factura ${label}` : `Anular borrador ${label}`}
      size="sm"
    >
      <div className="flex flex-col gap-4 text-xs text-zinc-700 dark:text-zinc-300">
        {confirmed ? (
          <>
            <p>La anulación revierte la factura completa, todo o nada:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Resta del stock la cantidad ingresada de cada insumo.</li>
              <li>Da de baja las unidades de equipo o maqueta que creó.</li>
              <li>
                Repone <span className="font-mono">{formatCLP(intake.total_deducted)}</span> al
                presupuesto (movimiento de reposición).
              </li>
            </ul>
            <p className="text-zinc-500 dark:text-zinc-400">La compra ligada no cambia de estado.</p>
          </>
        ) : (
          <p>El borrador quedará anulado. No se modifica stock ni presupuesto.</p>
        )}

        <div>
          <label htmlFor="cancel-intake-reason" className={FIELD_LABEL_CLASS}>
            Razón de la anulación
          </label>
          <textarea
            id="cancel-intake-reason"
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={cancelIntake.isPending}
            aria-invalid={reasonError ? true : undefined}
            aria-describedby={reasonError ? 'cancel-intake-reason-error' : undefined}
            className={`${FORM_CONTROL_BASE_CLASS} py-2`}
          />
          {reasonError && (
            <p id="cancel-intake-reason-error" className="mt-0.5 text-xs text-danger">
              {reasonError}
            </p>
          )}
        </div>

        {blockedReason && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-md bg-danger-bg p-2.5 text-danger"
          >
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {blockedReason}
          </p>
        )}

        <DialogFooter>
          <DialogCloseButton disabled={cancelIntake.isPending}>Volver</DialogCloseButton>
          <Button
            variant="danger"
            size="sm"
            onClick={handleCancel}
            disabled={cancelIntake.isPending}
          >
            {cancelIntake.isPending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            {confirmed ? 'Anular y revertir' : 'Anular borrador'}
          </Button>
        </DialogFooter>
      </div>
    </Dialog>
  );
}
