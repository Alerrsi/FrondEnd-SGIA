import { useState } from 'react';
import { useBudgetSpending } from '@sgia/api-client';
import type { BudgetSpendingGroupBy } from '@sgia/types';

import { SegmentedFilter } from '@/components/shared/segmented-filter';
import { formatCLP } from '@/features/compras/lib/format';
import { STATE_TEXT_CLASS, TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { SkeletonRows } from '@/components/ui/skeleton-rows';
import { ROW_CLASS, TD_CLASS, TH_CLASS } from '@/components/ui/table-styles';
import { TableFrame } from '@/components/ui/table-frame';
import { cn } from '@/lib/cn';

const GROUPS: Array<{ value: BudgetSpendingGroupBy; label: string }> = [
  { value: 'product', label: 'Producto' },
  { value: 'product_type', label: 'Tipo' },
  { value: 'supplier', label: 'Proveedor' },
];

const TYPE_LABELS: Record<string, string> = {
  insumo: 'Insumo',
  equipo: 'Equipo',
  maqueta: 'Maqueta',
};

/** Gasto confirmado agrupado; barra proporcional al mayor monto (una sola magnitud, un solo tono). */
export function BudgetSpendingPanel({ budgetId }: { budgetId: number }) {
  const [groupBy, setGroupBy] = useState<BudgetSpendingGroupBy>('product');
  const { data, isLoading } = useBudgetSpending(budgetId, groupBy);
  const rows = data?.data ?? [];
  const max = Math.max(1, ...rows.map((r) => r.amount));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedFilter
          label="Agrupar gasto por"
          options={GROUPS}
          value={groupBy}
          onChange={setGroupBy}
        />
        <span className="ml-auto font-mono text-[13px] text-zinc-600 dark:text-zinc-300">
          Total {formatCLP(data?.total ?? 0)}
        </span>
      </div>
      {groupBy === 'supplier' && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Solo incluye facturas ligadas a una orden de compra.
        </p>
      )}

      <TableFrame>
        <table className="w-full min-w-[480px] border-collapse text-left">
          <thead className={TABLE_HEAD_CLASS}>
            <tr>
              <th className={TH_CLASS}>{GROUPS.find((g) => g.value === groupBy)?.label}</th>
              <th className={cn(TH_CLASS, 'text-right')}>Cant.</th>
              <th className={cn(TH_CLASS, 'text-right')}>Monto</th>
              <th className={cn(TH_CLASS, 'w-32')}>
                <span className="sr-only">Proporción</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <SkeletonRows
                columns={4}
                rows={4}
                label="Cargando gasto…"
                cellClassName="px-4 py-2.5"
              />
            )}
            {!isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={4} className={`px-4 py-8 ${STATE_TEXT_CLASS}`}>
                  Aún no hay facturas confirmadas en este presupuesto.
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={`${row.id ?? row.label}`} className={ROW_CLASS}>
                <td className={cn(TD_CLASS, 'text-zinc-800 dark:text-zinc-200')}>
                  {groupBy === 'product_type' ? (TYPE_LABELS[row.label] ?? row.label) : row.label}
                </td>
                <td className={cn(TD_CLASS, 'text-right font-mono tabular-nums')}>
                  {row.quantity}
                </td>
                <td className={cn(TD_CLASS, 'text-right font-mono tabular-nums')}>
                  {formatCLP(row.amount)}
                </td>
                <td className={TD_CLASS}>
                  <div className="h-1.5 w-full min-w-16 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-zinc-700 dark:bg-zinc-300"
                      style={{ width: `${(row.amount / max) * 100}%` }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableFrame>
    </div>
  );
}
