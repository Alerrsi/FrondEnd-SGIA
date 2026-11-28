import type { PurchaseRequestItem, PurchaseRequestQuotation } from '@sgia/types';

import { Button } from '@/components/ui/button';
import { STICKY_COL_CLASS, TD_CLASS, TH_CLASS } from '@/components/ui/table-styles';
import { TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { formatCLP } from '@/features/compras/lib/format';
import { compareQuotations, POINTS } from '@/features/solicitudes-compra/lib/quotation-comparison';
import { cn } from '@/lib/cn';

interface QuotationComparisonMatrixProps {
  items: PurchaseRequestItem[];
  quotations: PurchaseRequestQuotation[];
  selectedId: number | null;
  /** Sin valor, la tabla es solo de lectura. */
  onSelect?: (quotation: PurchaseRequestQuotation) => void;
  canSelectNow: boolean;
}

const name = (q: PurchaseRequestQuotation) => q.supplier?.name ?? `Proveedor #${q.supplier_id}`;

/** Precio de cada ítem por proveedor, con puntos y fallas. */
export function QuotationComparisonMatrix({ items, quotations, selectedId, onSelect, canSelectNow }: QuotationComparisonMatrixProps) {
  const scores = compareQuotations(items, quotations);
  const column = (id: number) => cn(TD_CLASS, 'text-right font-mono', selectedId === id && 'bg-accent-soft/60');

  return (
    <div className="border-t border-zinc-200 dark:border-zinc-800">
      <div className="px-4 py-3">
        <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Comparación por ítem</h3>
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
          Precio unitario. Puntos: cotizado +{POINTS.quoted}, precio menor +{POINTS.lowest} más, no cotizado (falla) {POINTS.missing}.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left" aria-label="Comparación por ítem">
          <thead className={TABLE_HEAD_CLASS}>
            <tr>
              <th className={`${TH_CLASS} ${STICKY_COL_CLASS} max-md:bg-zinc-50`}>Producto</th>
              {scores.map((s) => (
                <th key={s.quotation.id} className={`${TH_CLASS} text-right`}>{name(s.quotation)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((item, row) => (
              <tr key={item.id} className="border-t border-zinc-200 dark:border-zinc-800">
                <th scope="row" className={`${TD_CLASS} ${STICKY_COL_CLASS} font-normal`}>
                  {item.product_name} <span className="font-mono text-zinc-500">×{item.quantity}</span>
                </th>
                {scores.map((s) => {
                  const cell = s.cells[row]!;
                  return (
                    <td key={s.quotation.id} className={column(s.quotation.id)}>
                      {cell.price === null ? (
                        <span className="text-danger">Falla</span>
                      ) : (
                        <span className={cell.lowest ? 'font-medium text-accent' : undefined}>
                          {formatCLP(cell.price)}
                          {cell.lowest && <span className="ml-1 font-sans text-xs">menor</span>}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            {([
              ['Total cotizado', (s) => formatCLP(s.quotation.total)],
              ['Puntos', (s) => String(s.points)],
              ['Fallas', (s) => String(s.failures)],
            ] as [string, (s: (typeof scores)[number]) => string][]).map(([label, value]) => (
              <tr key={label} className="border-t border-zinc-200 dark:border-zinc-800">
                <th scope="row" className={`${TD_CLASS} ${STICKY_COL_CLASS} font-medium`}>{label}</th>
                {scores.map((s) => (
                  <td key={s.quotation.id} className={column(s.quotation.id)}>{value(s)}</td>
                ))}
              </tr>
            ))}
            {onSelect && (
              <tr className="border-t border-zinc-200 dark:border-zinc-800">
                <td className={`${TD_CLASS} ${STICKY_COL_CLASS}`} />
                {scores.map((s) => (
                  <td key={s.quotation.id} className={column(s.quotation.id)}>
                    {selectedId === s.quotation.id ? (
                      <span className="font-sans text-[13px] font-medium">Elegida</span>
                    ) : (
                      <Button size="sm" variant="secondary" disabled={!canSelectNow} aria-label={`Elegir a ${name(s.quotation)}`} onClick={() => onSelect(s.quotation)}>
                        Elegir
                      </Button>
                    )}
                  </td>
                ))}
              </tr>
            )}
          </tfoot>
        </table>
      </div>
    </div>
  );
}
