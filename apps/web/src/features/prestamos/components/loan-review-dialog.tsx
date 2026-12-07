import { useState } from 'react';
import { ApiRequestError, useAprobarPrestamo, useDeliverLoan, useLoanReview } from '@sgia/api-client';
import type { LoanReview, Prestamo } from '@sgia/types';
import { AlertTriangle, Ban, Check, Loader2, MapPin, RefreshCw, RotateCcw, ScanLine, Send } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { formatDateOnly } from '@/features/compras/lib/format';
import { LoanReviewScanPanel } from '@/features/prestamos/components/loan-review-scan-panel';
import { LoanReviewUnitRow } from '@/features/prestamos/components/loan-review-unit-row';
import {
  loanCareer,
  loanLaboratory,
  loanSchedule,
  loanStoreroom,
  loanSubject,
  loanTeacher,
} from '@/features/prestamos/lib/loan-display';
import {
  buildApprovePayload,
  initialSelection,
  isSelectionChanged,
  isUnitChanged,
  selectedUnits,
  type ReviewSelection,
} from '@/features/prestamos/lib/loan-review-selection';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';

interface LoanReviewDialogProps {
  /** Solicitud en revisión; `null` mantiene el diálogo cerrado. */
  loan: Prestamo | null;
  onClose: () => void;
  /** Solo en `approve`: en la entrega no se rechaza. */
  onReject?: (loan: Prestamo) => void;
  /** `deliver`: préstamo ya aprobado; muestra lo asignado y lo entrega con los cambios de último minuto. */
  mode?: 'approve' | 'deliver';
}

export function LoanReviewDialog({ loan, onClose, onReject, mode = 'approve' }: LoanReviewDialogProps) {
  const delivering = mode === 'deliver';
  const { data: review, error, isLoading, isFetching, refetch } = useLoanReview(loan?.id);
  const aprobarMutation = useAprobarPrestamo();
  const deliverMutation = useDeliverLoan();
  const mutation = delivering ? deliverMutation : aprobarMutation;

  const [selection, setSelection] = useState<ReviewSelection>({});
  const [loadedReview, setLoadedReview] = useState<LoanReview | undefined>(undefined);
  const [approveNotice, setApproveNotice] = useState<string | null>(null);
  const [scanningItemId, setScanningItemId] = useState<number | null>(null);

  // Cada revisión nueva del servidor reinicia la selección con su propuesta.
  if (review !== loadedReview) {
    setLoadedReview(review);
    setSelection(review ? initialSelection(review) : {});
    setScanningItemId(null);
  }

  const changed = review ? isSelectionChanged(review, selection) : false;
  const canApprove =
    review?.can_approve === true &&
    scanningItemId === null &&
    !isFetching &&
    !mutation.isPending;

  const handleApprove = async () => {
    if (!loan || !review) return;
    setApproveNotice(null);
    try {
      const payload = buildApprovePayload(review, selection);
      if (delivering) {
        await deliverMutation.mutateAsync({ id: loan.id, payload });
        toast.success(`Préstamo ${review.code} entregado`);
      } else {
        await aprobarMutation.mutateAsync({ id: loan.id, payload });
        toast.success(`Solicitud ${review.code} aprobada`);
      }
      onClose();
    } catch (err) {
      const message = apiErrorToMessage(err);
      toast.error(message);
      if (err instanceof ApiRequestError && err.status === 422) {
        setApproveNotice(`${message} La propuesta pudo cambiar: revísala antes de continuar.`);
        void refetch();
      } else {
        setApproveNotice(message);
      }
    }
  };

  const activity = loan
    ? [
        loan.loan_date ? formatDateOnly(loan.loan_date) : null,
        loanSchedule(loan) !== '—' ? loanSchedule(loan) : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  const facts = loan
    ? [
        { label: 'Docente', value: loanTeacher(loan) },
        { label: 'RUN', value: loan.solicitanteRun || '—', mono: true },
        { label: 'Asignatura', value: loanSubject(loan) },
        { label: 'Carrera', value: loanCareer(loan) },
        { label: 'Actividad', value: activity || 'Horario no informado', mono: true },
        { label: 'Laboratorio', value: loanLaboratory(loan) },
        { label: 'Pañol', value: review?.storeroom?.name ?? loanStoreroom(loan) },
        ...(loan.observaciones ? [{ label: 'Nota del docente', value: loan.observaciones }] : []),
      ]
    : [];

  return (
    <Dialog
      open={loan !== null}
      onClose={onClose}
      title={`${delivering ? 'Entregar préstamo' : 'Revisar solicitud'} ${loan?.codigo ?? (loan ? `#${loan.id}` : '')}`}
      description={
        delivering
          ? 'Comprueba los elementos preparados y dónde están. Si a última hora debes entregar otras unidades, usa Cambiar elementos y escanéalas.'
          : 'El sistema propone las unidades disponibles del pañol. Si prefieres entregar otras, usa Cambiar elementos y escanéalas.'
      }
      size="xl"
      hasUnsavedChanges={changed || scanningItemId !== null}
      confirmExitTitle="¿Descartar los cambios de unidades?"
      confirmExitDescription="Cambiaste unidades de la propuesta del sistema. Si sales ahora, esos cambios se perderán."
    >
      <div className="flex flex-col gap-4">
        {loan && (
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1 rounded-md bg-zinc-50 p-2.5 text-[13px] text-zinc-600 dark:bg-zinc-950/60 dark:text-zinc-400 sm:grid-cols-2">
            {facts.map(({ label, value, mono }) => (
              <div key={label} className="flex min-w-0 gap-1.5">
                <dt className="shrink-0 font-medium text-zinc-700 dark:text-zinc-300">{label}:</dt>
                <dd className={mono ? 'min-w-0 font-mono' : 'min-w-0'}>{value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="flex flex-col gap-3">
          {isLoading && (
            <div className="flex h-24 items-center justify-center text-[13px] text-zinc-500 dark:text-zinc-400" role="status">
              <RefreshCw aria-hidden="true" className="mr-2 h-4 w-4 animate-spin text-zinc-400" />
              <span>Buscando unidades disponibles…</span>
            </div>
          )}

          {!isLoading && !review && error && (
            <div
              role="alert"
              className="flex flex-col items-start gap-2 rounded-md bg-danger-bg p-2.5 text-[13px] font-medium text-danger"
            >
              <span>{apiErrorToMessage(error)}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
                Reintentar
              </Button>
            </div>
          )}

          {approveNotice && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-warn-bg p-2.5 text-[13px] text-warn"
            >
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{approveNotice}</span>
            </div>
          )}

          {review?.items.map((item) => (
            <section
              key={item.item_id}
              aria-label={item.name}
              className="rounded-md border border-zinc-200 dark:border-zinc-800 p-2.5"
            >
              <header className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{item.name}</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[13px] text-zinc-600 dark:text-zinc-400">
                    {delivering
                      ? `A entregar: ${item.quantity}`
                      : `Solicitado: ${item.quantity} · Disponible: ${item.available_quantity}`}
                  </span>
                  {item.has_units && scanningItemId !== item.item_id && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setScanningItemId(item.item_id)}
                      disabled={item.available_quantity <= item.quantity}
                      title={
                        item.available_quantity <= item.quantity
                          ? 'No hay otras unidades disponibles en este pañol.'
                          : undefined
                      }
                      aria-label={`Cambiar elementos de ${item.name}`}
                    >
                      <ScanLine aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>Cambiar elementos</span>
                    </Button>
                  )}
                </div>
              </header>

              {item.shortage > 0 && (
                <p
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-danger"
                >
                  <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {item.has_units
                      ? `Faltan ${item.shortage} unidad(es) en este pañol.`
                      : `Faltan ${item.shortage} en stock.`}
                  </span>
                </p>
              )}

              {(item.missing_units ?? []).length > 0 && (
                <p
                  role="status"
                  className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-warn"
                >
                  <AlertTriangle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    Aún no vuelve al pañol:{' '}
                    <span className="font-code">{item.missing_units?.map((unit) => unit.code).join(', ')}</span>.
                    {item.shortage > 0 ? '' : ' Se propone otra unidad disponible en su lugar.'}
                  </span>
                </p>
              )}

              {item.has_units ? (
                <>
                  {scanningItemId === item.item_id && (
                    <LoanReviewScanPanel
                      item={item}
                      selection={selection}
                      onComplete={(unitIds) => {
                        setSelection({ ...selection, [item.item_id]: unitIds });
                        setScanningItemId(null);
                      }}
                      onCancel={() => setScanningItemId(null)}
                    />
                  )}
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {selectedUnits(item, selection).map((unit) => (
                      <LoanReviewUnitRow
                        key={unit.id}
                        unit={unit}
                        changed={isUnitChanged(item, unit.id)}
                      />
                    ))}
                  </ul>
                </>
              ) : (
                <p className="mt-1.5 flex items-center gap-1 text-[13px] text-zinc-700 dark:text-zinc-300">
                  <MapPin aria-hidden="true" className="h-3 w-3 shrink-0 text-zinc-400" />
                  <span>
                    {item.location?.nombre ?? 'Sala sin registrar'} ·{' '}
                    <span className="font-code text-xs">{item.cajon?.codigo ?? 'Cajón sin registrar'}</span>
                  </span>
                </p>
              )}
            </section>
          ))}
        </div>

        <DialogFooter className="sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {onReject && (
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => loan && onReject(loan)}
                disabled={mutation.isPending}
              >
                <Ban aria-hidden="true" className="h-3.5 w-3.5" />
                Rechazar
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => review && setSelection(initialSelection(review))}
              disabled={!changed}
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              {delivering ? 'Restablecer preparación' : 'Restablecer propuesta'}
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DialogCloseButton disabled={mutation.isPending}>Cerrar</DialogCloseButton>
            <Button type="button" size="sm" onClick={handleApprove} disabled={!canApprove}>
              {mutation.isPending ? (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              ) : delivering ? (
                <Send aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <Check aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              {delivering ? 'Entregar préstamo' : 'Aprobar'}
            </Button>
          </div>
        </DialogFooter>
      </div>
    </Dialog>
  );
}
