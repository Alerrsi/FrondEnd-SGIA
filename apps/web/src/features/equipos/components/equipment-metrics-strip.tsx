import type { Equipo } from '@sgia/types';

import { Cell } from '@/components/ui/cell';
import { CellGrid } from '@/components/ui/cell-grid';
import { Metric } from '@/components/ui/metric';

const nf = new Intl.NumberFormat('es-CL');

interface EquipmentMetricsStripProps {
  equipos: Equipo[];
  /** Unidades con la mantención vencida (la misma cifra que Mantenciones; `undefined` mientras carga). */
  due: number | undefined;
}

/** Franja de cifras con el formato de Mantenciones: neutras y por unidad, 2 × 2 en el teléfono. */
export function EquipmentMetricsStrip({ equipos, due }: EquipmentMetricsStripProps) {
  const sum = (key: keyof NonNullable<Equipo['unidades']>) => equipos.reduce((n, e) => n + (e.unidades?.[key] ?? 0), 0);

  return (
    <CellGrid columns={4} aria-label="Resumen de equipos" className="max-sm:grid-cols-2">
      <Cell className="py-3">
        <Metric label="Equipos" value={nf.format(equipos.length)} />
      </Cell>
      <Cell className="py-3">
        <Metric label="Unidades disponibles" value={nf.format(sum('disponibles'))} />
      </Cell>
      <Cell className="py-3">
        <Metric label="Unidades en mantención" value={nf.format(sum('enMantencion'))} />
      </Cell>
      <Cell className="py-3">
        <Metric label="Mantención vencida" value={due === undefined ? '—' : nf.format(due)} />
      </Cell>
    </CellGrid>
  );
}
