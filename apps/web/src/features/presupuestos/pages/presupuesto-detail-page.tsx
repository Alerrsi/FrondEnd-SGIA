import * as Tabs from '@radix-ui/react-tabs';
import { useBudget } from '@sgia/api-client';
import { ArrowLeft, Wallet } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

import { Cell } from '@/components/ui/cell';
import { CellGrid } from '@/components/ui/cell-grid';
import { ErrorState } from '@/components/ui/error-state';
import { Metric } from '@/components/ui/metric';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCLP } from '@/features/compras/lib/format';
import { BudgetExecutionBar } from '@/features/presupuestos/components/budget-execution-bar';
import { BudgetIntakesPanel } from '@/features/presupuestos/components/budget-intakes-panel';
import { BudgetMonthlyChart } from '@/features/presupuestos/components/budget-monthly-chart';
import { BudgetMovementsPanel } from '@/features/presupuestos/components/budget-movements-panel';
import { BudgetSpendingPanel } from '@/features/presupuestos/components/budget-spending-panel';
import { careerLabel } from '@/features/presupuestos/lib/budget-label';

const BACK_LINK_CLASS =
  'inline-flex w-fit items-center gap-1 rounded text-[13px] text-zinc-500 transition-colors duration-150 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100';

const TABS = [
  { value: 'movements', label: 'Movimientos' },
  { value: 'spending', label: 'Gasto' },
  { value: 'monthly', label: 'Mensual' },
  { value: 'intakes', label: 'Facturas' },
] as const;

export default function PresupuestoDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const validId = Number.isInteger(id) && id > 0 ? id : undefined;
  const { data: budget, isLoading, isError } = useBudget(validId);

  const backLink = (
    <Link to="/compras/presupuestos" className={`${BACK_LINK_CLASS} -mb-3`}>
      <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
      Presupuestos anuales
    </Link>
  );

  if (isLoading) {
    return (
      <div role="status" className="flex flex-col gap-6">
        <span className="sr-only">Cargando presupuesto…</span>
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !budget) {
    return (
      <div className="flex flex-col gap-6">
        {backLink}
        <ErrorState>No se encontró el presupuesto.</ErrorState>
      </div>
    );
  }

  const percent =
    budget.initial_amount > 0
      ? ((budget.consumed_amount + budget.reserved_amount) / budget.initial_amount) * 100
      : 0;

  return (
    <div className="flex flex-col gap-6">
      {backLink}

      <PageHeader
        icon={Wallet}
        title={
          <span>
            {careerLabel(budget)} · <span className="font-mono">{budget.year}</span>
          </span>
        }
        description="Libre = inicial − consumido − reservado (lo que se puede gastar). Valores calculados por el servidor."
      />

      <CellGrid columns={4} aria-label={`Resumen del presupuesto ${budget.year}`}>
        <Cell>
          <Metric label="Inicial" value={formatCLP(budget.initial_amount)} hint="Asignado al área" />
        </Cell>
        <Cell>
          <Metric
            label="Reservado"
            value={formatCLP(budget.reserved_amount)}
            hint="Órdenes de compra pendientes"
          />
        </Cell>
        <Cell>
          <Metric
            label="Consumido"
            value={formatCLP(budget.consumed_amount)}
            hint="Facturas confirmadas"
          />
        </Cell>
        <Cell>
          <Metric
            label="Libre"
            value={formatCLP(budget.free_amount)}
            hint={
              <BudgetExecutionBar
                initial={budget.initial_amount}
                consumed={budget.consumed_amount}
                reserved={budget.reserved_amount}
                percent={percent}
                barClassName="w-full max-w-40"
              />
            }
            tone={budget.free_amount < 0 ? 'danger' : 'neutral'}
          />
        </Cell>
      </CellGrid>

      <Tabs.Root defaultValue="movements" className="flex min-w-0 flex-col gap-3">
        <Tabs.List
          aria-label="Detalle del presupuesto"
          className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-zinc-200 dark:border-zinc-800"
        >
          {TABS.map((tab) => (
            <Tabs.Trigger
              key={tab.value}
              value={tab.value}
              className="-mb-px shrink-0 border-b-2 border-transparent px-3 py-2 text-[13px] font-medium text-zinc-500 transition-colors duration-150 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 data-[state=active]:border-accent data-[state=active]:text-zinc-900 dark:data-[state=active]:text-zinc-100"
            >
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content value="movements" className="min-w-0">
          <BudgetMovementsPanel budgetId={budget.id} />
        </Tabs.Content>
        <Tabs.Content value="spending" className="min-w-0">
          <BudgetSpendingPanel budgetId={budget.id} />
        </Tabs.Content>
        <Tabs.Content value="monthly" className="min-w-0">
          <BudgetMonthlyChart budgetId={budget.id} year={budget.year} />
        </Tabs.Content>
        <Tabs.Content value="intakes" className="min-w-0">
          <BudgetIntakesPanel budgetId={budget.id} />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
