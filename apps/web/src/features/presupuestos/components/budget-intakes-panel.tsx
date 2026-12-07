import { useInvoiceIntakes } from '@sgia/api-client';
import { InvoiceIntakeStatus } from '@sgia/types';
import { Link } from 'react-router-dom';

import { formatCLP, formatDate } from '@/features/compras/lib/format';
import { STATE_TEXT_CLASS, TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { SkeletonRows } from '@/components/ui/skeleton-rows';
import { ROW_CLASS, TD_CLASS, TH_CLASS } from '@/components/ui/table-styles';
import { TableFrame } from '@/components/ui/table-frame';
import { cn } from '@/lib/cn';

/** Ingresos de factura confirmados que consumieron este presupuesto. */
export function BudgetIntakesPanel({ budgetId }: { budgetId: number }) {
  const { data, isLoading } = useInvoiceIntakes({
    annual_budget_id: budgetId,
    status: InvoiceIntakeStatus.CONFIRMADO,
    per_page: 50,
  });
  const rows = data?.data ?? [];

  return (
    <TableFrame>
      <table className="w-full min-w-[480px] border-collapse text-left">
        <thead className={TABLE_HEAD_CLASS}>
          <tr>
            <th className={TH_CLASS}>N° factura</th>
            <th className={TH_CLASS}>Compra</th>
            <th className={TH_CLASS}>Recibida</th>
            <th className={cn(TH_CLASS, 'text-right')}>Descontado</th>
          </tr>
        </thead>
        <tbody>
          {isLoading && (
            <SkeletonRows
              columns={4}
              rows={3}
              label="Cargando ingresos…"
              cellClassName="px-4 py-2.5"
            />
          )}
          {!isLoading && rows.length === 0 && (
            <tr>
              <td colSpan={4} className={`px-4 py-8 ${STATE_TEXT_CLASS}`}>
                Sin facturas confirmadas.
              </td>
            </tr>
          )}
          {rows.map((intake) => (
            <tr key={intake.id} className={ROW_CLASS}>
              <td className={TD_CLASS}>
                <Link
                  to={`/compras/facturas/${intake.id}`}
                  className="font-code text-xs text-accent underline-offset-2 hover:underline"
                >
                  {intake.document_number ?? `#${intake.id}`}
                </Link>
              </td>
              <td
                className={cn(
                  TD_CLASS,
                  'font-mono whitespace-nowrap text-zinc-500 dark:text-zinc-400',
                )}
              >
                {intake.purchase_id ? `#${intake.purchase_id}` : '—'}
              </td>
              <td
                className={cn(
                  TD_CLASS,
                  'font-mono whitespace-nowrap text-zinc-500 dark:text-zinc-400',
                )}
              >
                {formatDate(intake.received_at)}
              </td>
              <td className={cn(TD_CLASS, 'text-right font-mono tabular-nums')}>
                {formatCLP(intake.total_deducted)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableFrame>
  );
}
