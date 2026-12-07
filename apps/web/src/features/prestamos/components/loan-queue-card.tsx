import type { ReactNode } from 'react';
import type { Prestamo } from '@sgia/types';
import { Calendar, Clock, FlaskConical, MapPin, Package, User } from 'lucide-react';

import { LoanStatusBadge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { CODE_CHIP_CLASS } from '@/components/ui/typography';
import { formatDateOnly } from '@/features/compras/lib/format';
import {
  loanCareer,
  loanLaboratory,
  loanSchedule,
  loanStoreroom,
  loanSubject,
  loanTeacher,
} from '@/features/prestamos/lib/loan-display';

/** Tarjeta de una solicitud remota (cola y préstamos preparados); `actions` va al pie. */
export function LoanQueueCard({ loan, actions }: { loan: Prestamo; actions: ReactNode }) {
  const actividad = [
    loan.loan_date ? formatDateOnly(loan.loan_date) : null,
    loanSchedule(loan) !== '—' ? loanSchedule(loan) : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const itemsCount = loan.items?.length || 0;
  const createdAt = loan.created_at || loan.createdAt;
  const fechaStr = createdAt
    ? new Date(createdAt).toLocaleDateString('es-CL', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Fecha no registrada';

  return (
    <Card className="flex flex-col justify-between">
      <div>
        {/* Top Bar: Código + Estado */}
        <div className="flex items-start justify-between gap-2 border-b border-zinc-200 pb-2.5 dark:border-zinc-800">
          <div>
            <span className={CODE_CHIP_CLASS}>{loan.codigo || `#${loan.id}`}</span>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <Calendar aria-hidden="true" className="h-3 w-3" />
              <span className="font-mono">{fechaStr}</span>
            </div>
          </div>
          <LoanStatusBadge loan={loan} />
        </div>

        {/* Datos del Solicitante */}
        <div className="mt-3 flex items-start gap-2.5 rounded-md bg-zinc-50 p-2.5 dark:bg-zinc-950/60">
          <User aria-hidden="true" className="h-4 w-4 text-zinc-400 mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
              {loanTeacher(loan)}
            </span>
            <span className="block text-xs text-zinc-500 dark:text-zinc-400">
              RUN: <span className="font-code">{loan.solicitanteRun || '—'}</span>
            </span>
            <span className="block text-xs text-zinc-500 dark:text-zinc-400">
              Asignatura: {loanSubject(loan)} · Carrera: {loanCareer(loan)}
            </span>
          </div>
        </div>

        {/* Actividad: fecha y horario, laboratorio y pañol que la prepara */}
        <dl className="mt-2 grid grid-cols-1 gap-1 text-[13px] text-zinc-600 dark:text-zinc-400">
          <div className="flex items-center gap-1.5">
            <Clock aria-hidden="true" className="h-3 w-3 shrink-0 text-zinc-400" />
            <dt className="sr-only">Actividad</dt>
            <dd className="font-mono">{actividad || 'Horario no informado'}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <FlaskConical aria-hidden="true" className="h-3 w-3 shrink-0 text-zinc-400" />
            <dt className="sr-only">Laboratorio</dt>
            <dd className="truncate">{loanLaboratory(loan)}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Package aria-hidden="true" className="h-3 w-3 shrink-0 text-zinc-400" />
            <dt className="sr-only">Pañol</dt>
            <dd className="truncate">{loanStoreroom(loan)}</dd>
          </div>
        </dl>

        {/* Insumos solicitados con micro-inspección de ubicación */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-[13px] font-medium text-zinc-600 dark:text-zinc-400">
            <span>Insumos solicitados</span>
            <span className="font-mono font-normal text-zinc-500 dark:text-zinc-400">
              ({itemsCount} {itemsCount === 1 ? 'ítem' : 'ítems'})
            </span>
          </div>

          <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
            {loan.items?.map((it, idx) => {
              const prodName = it.nombre || it.productoNombre || `Insumo #${it.productoId}`;
              const ubicacionStr = [it.sala, it.cajon].filter(Boolean).join(' · ') || null;

              return (
                <div
                  key={it.id ?? idx}
                  className="flex items-center justify-between gap-2 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-[13px] dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-zinc-800 dark:text-zinc-200">{prodName}</span>
                    {ubicacionStr && (
                      <span className="flex items-center gap-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        <MapPin aria-hidden="true" className="h-3 w-3" />
                        <span>{ubicacionStr}</span>
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 rounded-sm bg-zinc-100 px-1.5 py-0.5 font-mono text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    x{it.cantidad}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Observaciones del docente si existen */}
        {loan.observaciones && (
          <div className="mt-3 rounded-md bg-warn-bg p-2 text-[13px] text-warn">
            <span className="font-medium">Nota del docente:</span> {loan.observaciones}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
        {actions}
      </div>
    </Card>
  );
}
