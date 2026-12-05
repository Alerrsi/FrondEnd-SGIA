import type { BudgetSummaryRow } from '@sgia/types';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatCLP } from '@/features/compras/lib/format';
import { BudgetFreeAmount } from '@/features/presupuestos/components/budget-free-amount';
import { BudgetExecutionBar } from '@/features/presupuestos/components/budget-execution-bar';
import { careerLabel } from '@/features/presupuestos/lib/budget-label';
import { ICON_BUTTON_CLASS } from '@/components/ui/table-styles';
import { CODE_CHIP_CLASS } from '@/components/ui/typography';

interface BudgetCardProps {
  budget: BudgetSummaryRow;
  canManage: boolean;
  onOpen: (row: BudgetSummaryRow) => void;
  onEdit: (row: BudgetSummaryRow) => void;
  onDelete: (row: BudgetSummaryRow) => void;
}

/** Tarjeta de un presupuesto anual: disponible destacado, ejecución y desglose. Clic → detalle. */
export function BudgetCard({ budget, canManage, onOpen, onEdit, onDelete }: BudgetCardProps) {
  const label = careerLabel(budget);
  // El presupuesto es del área: con área, se muestra el área sin el código de la carrera que lo representa.
  const area = budget.career?.area;
  const code = area ? undefined : budget.career?.code;
  const name = area ?? budget.career?.name ?? label;

  return (
    <article
      tabIndex={0}
      aria-label={`Presupuesto ${budget.year} de ${label}`}
      onClick={() => onOpen(budget)}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onOpen(budget);
        }
      }}
      className="group flex min-w-0 cursor-pointer flex-col gap-3 bg-white p-4 transition-colors duration-150 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:-outline-offset-2 dark:bg-zinc-900 dark:hover:bg-zinc-800/50"
    >
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {code && (
              <span className={CODE_CHIP_CLASS}>
                {code}
              </span>
            )}
            <span className="font-mono text-[13px] text-zinc-500 dark:text-zinc-400">
              {budget.year}
            </span>
          </div>
          <h3 className="mt-1 truncate text-[15px] font-medium text-zinc-900 dark:text-zinc-100" title={name}>
            {name}
          </h3>
        </div>

        {canManage && (
          <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Acciones de ${label} ${budget.year}`}
                  className={ICON_BUTTON_CLASS}
                >
                  <MoreHorizontal aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => onEdit(budget)}>
                  <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                  Editar monto inicial
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => onDelete(budget)}
                  className="text-danger"
                >
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                  Eliminar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </header>

      <div>
        <div className="text-[13px] text-zinc-500 dark:text-zinc-400">
          Libre (gastable)
        </div>
        <BudgetFreeAmount
          amount={budget.free_amount}
          className="block text-2xl font-medium tracking-[-0.02em] text-zinc-900 dark:text-zinc-100"
        />
      </div>

      <BudgetExecutionBar
        initial={budget.initial_amount}
        consumed={budget.consumed_amount}
        reserved={budget.reserved_amount}
        percent={budget.execution_percent}
        barClassName="flex-1"
      />

      <dl className="grid grid-cols-1 gap-2 border-t border-zinc-200 pt-3 text-[13px] dark:border-zinc-800 min-[400px]:grid-cols-3">
        {(
          [
            ['Inicial', budget.initial_amount],
            ['Reservado (OC pend.)', budget.reserved_amount],
            ['Consumido (facturado)', budget.consumed_amount],
          ] as const
        ).map(([term, value]) => (
          <div key={term} className="min-w-0">
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">{term}</dt>
            <dd className="truncate font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
              {formatCLP(value)}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
