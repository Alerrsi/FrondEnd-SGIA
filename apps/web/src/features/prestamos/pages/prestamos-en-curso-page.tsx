import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLoans, usePendingLoans, useRechazarPrestamo } from '@sgia/api-client';
import { LoanStatus, type Prestamo } from '@sgia/types';
import { Ban, ClipboardCheck, History, Loader2, Package, Plus, RefreshCw, RotateCcw, Send } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { LoanCheckinPanel } from '@/features/prestamos/components/loan-checkin-panel';
import { LoanReviewDialog } from '@/features/prestamos/components/loan-review-dialog';
import { LoanQueueCard } from '@/features/prestamos/components/loan-queue-card';
import { loanLaboratory, loanTeacher } from '@/features/prestamos/lib/loan-display';
import { apiErrorToMessage } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { toast } from '@/lib/toast';
import { EmptyState } from '@/components/ui/empty-state';
import { FORM_CONTROL_BASE_CLASS } from '@/components/ui/form-control';
import { PageHeader } from '@/components/ui/page-header';
import { TableSearch } from '@/components/ui/table-search';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { Skeleton } from '@/components/ui/skeleton';

/** Pestañas de la vista; van en `?vista=` para que la cola y los avisos puedan enlazar a cada una. */
const VIEWS = [
  { id: 'cola', label: 'Cola por aceptar', empty: 'No hay solicitudes en la cola', hint: 'Cuando un docente solicite materiales, aparecerá aquí para revisarla.' },
  { id: 'aceptados', label: 'Aceptados', empty: 'No hay préstamos aceptados', hint: 'Las solicitudes que aceptes en la cola quedan aquí hasta que las entregues.' },
  { id: 'entregados', label: 'Entregados', empty: 'No hay préstamos en uso dentro de plazo', hint: 'Los préstamos entregados al docente aparecen aquí mientras estén en plazo.' },
  { id: 'por-devolver', label: 'Por devolver', empty: 'No hay préstamos por devolver', hint: 'Todos los préstamos entregados que faltan por devolver, incluidos los vencidos.' },
] as const;

type ViewId = (typeof VIEWS)[number]['id'];

const tabClass = (active: boolean) =>
  cn(
    '-mb-px inline-flex h-10 cursor-pointer items-center gap-1.5 border-b-2 px-3 text-[13px] font-medium transition-colors duration-150 pointer-coarse:h-11',
    active
      ? 'border-accent text-zinc-900 dark:text-zinc-100'
      : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100',
  );

function matchesSearch(loan: Prestamo, term: string): boolean {
  if (!term) return true;
  return (
    (loan.codigo || `#${loan.id}`).toLowerCase().includes(term) ||
    loanTeacher(loan).toLowerCase().includes(term) ||
    Boolean(loan.solicitanteRun?.toLowerCase().includes(term)) ||
    loanLaboratory(loan).toLowerCase().includes(term) ||
    loan.items?.some(
      (item) =>
        item.nombre?.toLowerCase().includes(term) || item.productoNombre?.toLowerCase().includes(term),
    )
  );
}

/** Préstamos en curso del pañol: cola → aceptados → entregados → devueltos, con la acción de cada paso. */
export default function PrestamosEnCursoPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const view: ViewId = VIEWS.find((v) => v.id === searchParams.get('vista'))?.id ?? 'cola';
  const [search, setSearch] = useState('');
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedPrestamo, setSelectedPrestamo] = useState<Prestamo | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [reviewLoan, setReviewLoan] = useState<Prestamo | null>(null);
  const [deliverLoan, setDeliverLoan] = useState<Prestamo | null>(null);
  const [returnLoan, setReturnLoan] = useState<Prestamo | null>(null);

  // PAN-01 ve solo su pañol: lo aplica el backend. Las tres consultas dan el conteo de cada pestaña.
  const pending = usePendingLoans();
  // shortcut: una sola página de 100 por estado; paginar si un pañol acumula más.
  const accepted = useLoans({ estado: LoanStatus.PREPARADO, tipo: 'remoto', per_page: 100 });
  // Entregados y sin devolver, remotos y presenciales.
  const active = useLoans({ estado: LoanStatus.ACTIVO, per_page: 100 });

  const rechazarMutation = useRechazarPrestamo();

  const activeLoans = active.data?.data ?? [];
  const loansByView: Record<ViewId, Prestamo[]> = {
    // Solo lo que aún espera revisión, aunque el endpoint devuelva otros estados.
    cola: (pending.data?.data ?? []).filter((l) =>
      ['pendiente', 'solicitado', 'en_revision', 'aprobado'].includes((l.estado || '').toLowerCase()),
    ),
    aceptados: accepted.data?.data ?? [],
    entregados: activeLoans.filter((loan) => (loan.diasAtraso ?? 0) === 0),
    'por-devolver': activeLoans,
  };
  const query = view === 'cola' ? pending : view === 'aceptados' ? accepted : active;
  const term = search.trim().toLowerCase();
  const loans = loansByView[view].filter((loan) => matchesSearch(loan, term));
  const current = VIEWS.find((v) => v.id === view) ?? VIEWS[0];

  const refetchAll = () => {
    void pending.refetch();
    void accepted.refetch();
    void active.refetch();
  };

  const openRejectModal = (loan: Prestamo) => {
    setSelectedPrestamo(loan);
    setRejectionReason('');
    setReasonError(null);
    setRejectModalOpen(true);
  };

  const handleCloseRejectModal = () => {
    setRejectModalOpen(false);
    setSelectedPrestamo(null);
    setRejectionReason('');
    setReasonError(null);
  };

  const handleConfirmRechazo = async () => {
    if (!selectedPrestamo) return;
    if (!rejectionReason.trim()) {
      setReasonError('El motivo de rechazo es obligatorio para notificar al docente.');
      return;
    }

    try {
      await rechazarMutation.mutateAsync({
        id: selectedPrestamo.id,
        payload: {
          rejection_reason: rejectionReason.trim(),
        },
      });
      toast.success(`Solicitud #${selectedPrestamo.codigo ?? selectedPrestamo.id} rechazada`);
      handleCloseRejectModal();
    } catch (err) {
      toast.error(apiErrorToMessage(err));
    }
  };

  const cardActions = (loan: Prestamo) => {
    const code = loan.codigo ?? loan.id;
    if (view === 'cola') {
      return (
        <>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => openRejectModal(loan)}
            disabled={rechazarMutation.isPending}
          >
            <Ban aria-hidden="true" className="h-3.5 w-3.5 text-danger" />
            <span>Rechazar</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setReviewLoan(loan)}
            aria-label={`Revisar solicitud ${code}`}
          >
            <ClipboardCheck aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Revisar y aceptar</span>
          </Button>
        </>
      );
    }
    if (view === 'aceptados') {
      return (
        <Button
          type="button"
          variant="primary"
          size="sm"
          className="ml-auto"
          onClick={() => setDeliverLoan(loan)}
          aria-label={`Entregar préstamo ${code}`}
        >
          <Send aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Entregar</span>
        </Button>
      );
    }
    return (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="ml-auto"
        onClick={() => setReturnLoan(loan)}
        aria-label={`Devolver préstamo ${code}`}
      >
        <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
        <span>Devolver</span>
      </Button>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={ClipboardCheck}
        title="Préstamos en curso"
        description="Solicitudes y préstamos de tu pañol, desde la cola hasta la devolución."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={refetchAll}>
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
              Actualizar
            </Button>
            <Button variant="secondary" size="sm" onClick={() => navigate('/prestamos/historial')}>
              <History aria-hidden="true" className="h-3.5 w-3.5" />
              Ver historial / auditoría
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/prestamos/mostrador')}>
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              Nuevo préstamo presencial
            </Button>
          </>
        }
      />

      <div
        className="flex min-w-0 overflow-x-auto border-b border-zinc-200 dark:border-zinc-800"
        role="group"
        aria-label="Estado de los préstamos"
      >
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            onClick={() => setSearchParams({ vista: v.id }, { replace: true })}
            className={tabClass(view === v.id)}
          >
            <span className="whitespace-nowrap">{v.label}</span>
            <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">{loansByView[v.id].length}</span>
          </button>
        ))}
      </div>

      <TableSearch
        value={search}
        onChange={setSearch}
        placeholder="Filtrar por código, docente, laboratorio o producto…"
        className="sm:max-w-md"
      />

      {query.isLoading ? (
        <div role="status" className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <span className="sr-only">Cargando préstamos…</span>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : loans.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <EmptyState
            icon={Package}
            title={search ? 'Sin resultados para la búsqueda' : current.empty}
            description={search ? 'Intenta con otro término de búsqueda o limpia el filtro.' : current.hint}
            action={
              search ? (
                <Button variant="secondary" size="sm" onClick={() => setSearch('')}>
                  Limpiar búsqueda
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loans.map((loan) => (
            <LoanQueueCard key={loan.id} loan={loan} actions={cardActions(loan)} />
          ))}
        </div>
      )}

      <LoanReviewDialog
        key={reviewLoan?.id ?? 'sin-revision'}
        loan={reviewLoan}
        onClose={() => setReviewLoan(null)}
        onReject={(loan) => {
          setReviewLoan(null);
          openRejectModal(loan);
        }}
      />

      <LoanReviewDialog
        key={deliverLoan?.id ?? 'sin-entrega'}
        mode="deliver"
        loan={deliverLoan}
        onClose={() => setDeliverLoan(null)}
      />

      <Dialog
        open={returnLoan !== null}
        onClose={() => setReturnLoan(null)}
        title="Devolver préstamo"
        description="Escanea cada elemento que vuelve y el cajón donde se guarda. Lo no escaneado queda pendiente."
        size="xl"
      >
        {returnLoan && (
          <LoanCheckinPanel
            loan={returnLoan}
            soundEnabled
            onCancel={() => setReturnLoan(null)}
            onDone={() => {
              setReturnLoan(null);
              void active.refetch();
            }}
          />
        )}
      </Dialog>

      {/* Modal Accesible de Rechazo con Motivo Obligatorio */}
      <Dialog
        open={rejectModalOpen}
        onClose={handleCloseRejectModal}
        hasUnsavedChanges={rejectionReason.trim().length > 0}
        confirmExitTitle="¿Descartar motivo de rechazo?"
        confirmExitDescription="Has escrito un motivo de rechazo. Si sales ahora, el texto ingresado se descartará."
        title="Rechazar solicitud remota"
        description="Indica el motivo por el cual no se puede preparar la solicitud. Será notificado al docente."
        size="sm"
      >
        <div className="flex flex-col gap-4 text-[13px]">
          <p className="text-zinc-600 dark:text-zinc-300">
            Solicitud seleccionada:{' '}
            <strong className="font-code font-normal text-zinc-900 dark:text-zinc-100">
              {selectedPrestamo?.codigo ?? `#${selectedPrestamo?.id}`}
            </strong>
          </p>

          <div className="flex flex-col gap-1">
            <label htmlFor="rejection_reason" className={FIELD_LABEL_CLASS}>
              Motivo de rechazo <span className="text-danger">*</span>
            </label>
            <textarea
              id="rejection_reason"
              rows={3}
              value={rejectionReason}
              onChange={(e) => {
                setRejectionReason(e.target.value);
                if (reasonError) setReasonError(null);
              }}
              placeholder="Ej. Insumos comprometidos en mantención preventiva, sin stock de multímetros…"
              className={`${FORM_CONTROL_BASE_CLASS} py-2`}
            />
            {reasonError && <span className="text-xs text-danger">{reasonError}</span>}
          </div>

          <DialogFooter>
            <DialogCloseButton disabled={rechazarMutation.isPending}>Cancelar</DialogCloseButton>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleConfirmRechazo}
              disabled={rechazarMutation.isPending || !rejectionReason.trim()}
            >
              {rechazarMutation.isPending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              Confirmar rechazo
            </Button>
          </DialogFooter>
        </div>
      </Dialog>
    </div>
  );
}
