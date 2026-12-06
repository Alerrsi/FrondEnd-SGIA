import { useState } from 'react';
import { useProductUnits } from '@sgia/api-client';
import type { EquipmentUnit, Equipo } from '@sgia/types';
import { FileText, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { CODE_CHIP_CLASS, TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { UnidadStatusBadge } from '@/features/inventario/components/unidad-status-badge';
import { apiErrorToMessage } from '@/lib/api-error';

import { UnitSheetDialog } from './unit-sheet-dialog';

const MAX_UNITS = 100;

const shortDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('es-CL') : '—');

/**
 * Unidades de un tipo de equipo, desplegadas bajo su fila como en Inventario. Cada unidad es un equipo físico con su
 * propia ficha técnica (formulario INACAP), que se abre en un diálogo.
 */
export function EquipmentUnitSheets({ equipo }: { equipo: Equipo }) {
  const [viewing, setViewing] = useState<EquipmentUnit | null>(null);
  const { data, isLoading, isError, error } = useProductUnits(equipo.id, { per_page: MAX_UNITS });
  const units = data?.data ?? [];
  const total = data?.meta.total ?? units.length;

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-4 py-3 text-[13px] text-zinc-500 dark:text-zinc-400">
        <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        Cargando equipos…
      </div>
    );
  }

  if (isError) {
    return (
      <p role="alert" className="px-4 py-3 text-[13px] text-danger">
        {apiErrorToMessage(error)}
      </p>
    );
  }

  if (units.length === 0) {
    return <p className="px-4 py-3 text-[13px] text-zinc-500 dark:text-zinc-400">Este tipo de equipo no tiene unidades registradas.</p>;
  }

  return (
    <div className="px-4 py-2">
      <table className="w-full text-left text-[13px]" aria-label={`Equipos de ${equipo.nombre}`}>
        <thead className={TABLE_HEAD_CLASS}>
          <tr>
            <th className="py-1.5 pr-3 font-medium">Equipo y serie</th>
            <th className="py-1.5 pr-3 font-medium">Código inventario</th>
            <th className="py-1.5 pr-3 font-medium">Ubicación</th>
            <th className="py-1.5 pr-3 font-medium">Estado</th>
            <th className="py-1.5 pr-3 font-medium">Última mantención</th>
            <th className="py-1.5 font-medium">
              <span className="sr-only">Ficha</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/60">
          {units.map((unit) => {
            const sala = unit.cajon?.location?.nombre ?? unit.cajon?.location?.sala;
            return (
              <tr key={unit.id}>
                <td className="py-2 pr-3">
                  <span className={CODE_CHIP_CLASS}>{unit.code}</span>
                  <span className="mt-0.5 block font-code text-xs text-zinc-500 dark:text-zinc-400">
                    {unit.serial_number ? `Serie ${unit.serial_number}` : 'Sin serie'}
                  </span>
                </td>
                <td className="py-2 pr-3 font-code text-xs text-zinc-600 dark:text-zinc-400">{unit.codigo_activo || '—'}</td>
                <td className="py-2 pr-3 text-zinc-600 dark:text-zinc-400" title={sala}>
                  <span className="block max-w-32 truncate">{sala ?? 'Sin ubicación'}</span>
                </td>
                <td className="py-2 pr-3">
                  <UnidadStatusBadge status={unit.status} />
                </td>
                <td className="py-2 pr-3 font-mono text-zinc-600 dark:text-zinc-400">{shortDate(unit.last_maintenance_at)}</td>
                <td className="py-2 text-right">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setViewing(unit)}
                    aria-label={`Ver ficha técnica de ${unit.code}`}
                  >
                    <FileText aria-hidden="true" className="h-3.5 w-3.5" />
                    Ver ficha
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {total > units.length && (
        <p className="pt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Mostrando {units.length} de {total}. Busca el código en Inventario para ver el resto.
        </p>
      )}
      <UnitSheetDialog unit={viewing} productName={equipo.nombre} onClose={() => setViewing(null)} />
    </div>
  );
}
