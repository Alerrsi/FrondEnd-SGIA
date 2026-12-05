import { Scale } from 'lucide-react';

import { Badge, type Tone } from '@/components/ui/badge';
import { SectionTitle } from '@/components/ui/section-title';
import { TD_CLASS, TH_CLASS } from '@/components/ui/table-styles';
import { TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { formatCLP } from '@/features/compras/lib/format';
import type {
  ComparisonStatus,
  OrderComparison,
  Side,
} from '@/features/ingresos-factura/lib/compare-with-order';
import { cn } from '@/lib/cn';

const STATUS: Record<ComparisonStatus, { label: string; tone: Tone }> = {
  match: { label: 'Coincide', tone: 'success' },
  diff: { label: 'Distinto', tone: 'warning' },
  extra: { label: 'No está en la OC', tone: 'danger' },
  missing: { label: 'Falta en la factura', tone: 'danger' },
  unassigned: { label: 'Sin asociar', tone: 'neutral' },
};

const DIFF_TEXT = 'text-warn';

function SideCell({ side, other }: { side: Side | null; other: Side | null }) {
  if (!side) return <span className="text-zinc-400 dark:text-zinc-500">—</span>;
  const qtyDiffers = other !== null && other.quantity !== side.quantity;
  const priceDiffers =
    other !== null &&
    side.unitPrice != null &&
    other.unitPrice != null &&
    Math.round(side.unitPrice) !== Math.round(other.unitPrice);
  return (
    <div className="font-mono">
      <span className={cn(qtyDiffers && DIFF_TEXT)}>{side.quantity}</span>
      {' × '}
      <span className={cn(priceDiffers && DIFF_TEXT)}>
        {side.unitPrice == null ? 'sin precio' : formatCLP(Math.round(side.unitPrice))}
      </span>
      <div className="text-xs text-zinc-500 dark:text-zinc-400">{formatCLP(side.subtotal)}</div>
    </div>
  );
}

interface OrderComparisonPanelProps {
  comparison: OrderComparison;
  /** N° de la OC o su código, para el título. */
  orderLabel: string;
}

/** Factura contra orden de compra, producto por producto, con la diferencia de totales. */
export function OrderComparisonPanel({ comparison, orderLabel }: OrderComparisonPanelProps) {
  const delta = comparison.invoiceTotal - comparison.orderTotal;
  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <SectionTitle icon={Scale}>Factura vs orden de compra {orderLabel}</SectionTitle>
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
          {comparison.differences === 0
            ? 'Todo coincide con la OC.'
            : `${comparison.differences} diferencia(s) con la OC.`}
        </p>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className={TABLE_HEAD_CLASS}>
            <tr>
              <th className={TH_CLASS}>Producto</th>
              <th className={`${TH_CLASS} text-right`}>Factura</th>
              <th className={`${TH_CLASS} text-right`}>Orden de compra</th>
              <th className={TH_CLASS}>Estado</th>
            </tr>
          </thead>
          <tbody>
            {comparison.lines.map((line) => (
              <tr key={line.key} className="border-b border-zinc-200 dark:border-zinc-800">
                <td className={`${TD_CLASS} text-zinc-800 dark:text-zinc-200`}>{line.name}</td>
                <td className={`${TD_CLASS} text-right`}>
                  <SideCell side={line.invoice} other={line.order} />
                </td>
                <td className={`${TD_CLASS} text-right`}>
                  <SideCell side={line.order} other={line.invoice} />
                </td>
                <td className={TD_CLASS}>
                  <Badge tone={STATUS[line.status].tone}>{STATUS[line.status].label}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-medium text-zinc-900 dark:text-zinc-100">
              <td className={TD_CLASS}>Total</td>
              <td className={`${TD_CLASS} text-right font-mono`}>{formatCLP(comparison.invoiceTotal)}</td>
              <td className={`${TD_CLASS} text-right font-mono`}>{formatCLP(comparison.orderTotal)}</td>
              <td className={cn(TD_CLASS, 'font-mono', delta !== 0 && DIFF_TEXT)}>
                {delta === 0 ? '—' : `${delta > 0 ? '+' : '−'}${formatCLP(Math.abs(delta))}`}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
