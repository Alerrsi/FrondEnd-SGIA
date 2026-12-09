import { useState } from 'react';
import { useProductUnits } from '@sgia/api-client';
import type { EquipmentUnit, Producto } from '@sgia/types';
import { FileText, Loader2, MapPin, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useOptionalAuth } from '@/features/auth/context/auth-context';
import { UnitSheetDialog } from '@/features/equipos/components/unit-sheet-dialog';
import { apiErrorToMessage } from '@/lib/api-error';

import { UnidadBarcodeDialog } from './unidad-barcode-dialog';

import { UnidadStatusBadge } from './unidad-status-badge';
import { CODE_CHIP_CLASS, TABLE_HEAD_CLASS } from '@/components/ui/typography';

const MAX_UNITS = 100;

/** Lista de solo lectura con todas las instancias (hijas) de un producto equipo/maqueta. */
export function ProductoUnidadesExpandidas({ producto }: { producto: Producto }) {
  const { data, isLoading, isError, error } = useProductUnits(producto.id, {
    per_page: MAX_UNITS,
  });
  const units = data?.data ?? [];
  const total = data?.meta.total ?? units.length;
  const role = useOptionalAuth()?.user?.rol;
  const canPrintLabel = role === undefined || role === 'DIR-01' || role === 'PAN-01';
  const [labelUnit, setLabelUnit] = useState<EquipmentUnit | null>(null);
  const [sheetUnit, setSheetUnit] = useState<EquipmentUnit | null>(null);
  // La ficha técnica INACAP es de equipos; las maquetas no la tienen.
  const isEquipo = producto.type === 'equipo';
  const hasActions = canPrintLabel || isEquipo;

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-4 py-3 text-[13px] text-zinc-500 dark:text-zinc-400">
        <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        Cargando instancias…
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
    return (
      <p className="px-4 py-3 text-[13px] text-zinc-500 dark:text-zinc-400">
        Este producto no tiene instancias registradas.
      </p>
    );
  }

  return (
    <div className="px-4 py-2">
      <table className="w-full text-left text-xs" aria-label={`Instancias de ${producto.nombre}`}>
        <thead className={TABLE_HEAD_CLASS}>
          <tr>
            <th className="py-1 pr-3 font-medium">Código</th>
            <th className="py-1 pr-3 font-medium">Serie</th>
            <th className="py-1 pr-3 font-medium">Ubicación</th>
            <th className="py-1 pr-3 font-medium">Estado</th>
            <th className="py-1 pr-3 font-medium">Préstamo</th>
            {hasActions && (
              <th className="py-1 font-medium">
                <span className="sr-only">Acciones</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
          {units.map((unit) => {
            const sala = unit.cajon?.location?.nombre ?? unit.cajon?.location?.sala;
            return (
              <tr key={unit.id}>
                <td className="py-1.5 pr-3">
                  <span className={CODE_CHIP_CLASS}>{unit.code}</span>
                </td>
                <td className="py-1.5 pr-3 font-code text-zinc-600 dark:text-zinc-400">
                  {unit.serial_number || '—'}
                </td>
                <td className="py-1.5 pr-3 font-mono text-zinc-600 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin aria-hidden="true" className="h-3 w-3 shrink-0 text-zinc-400" />
                    {sala ? `${sala} · ` : ''}
                    {unit.cajon?.codigo ?? 'Sin cajón'}
                  </span>
                </td>
                <td className="py-1.5 pr-3">
                  <UnidadStatusBadge status={unit.status} />
                </td>
                <td className="py-1.5 pr-3 font-code text-zinc-500 dark:text-zinc-400">
                  {unit.active_loan?.code ?? '—'}
                </td>
                {hasActions && (
                  <td className="py-1 text-right whitespace-nowrap">
                    {isEquipo && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Ver ficha técnica de ${unit.code}`}
                        title="Ficha técnica"
                        onClick={() => setSheetUnit(unit)}
                      >
                        <FileText aria-hidden="true" className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {canPrintLabel && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Imprimir etiqueta de ${unit.code}`}
                        title="Imprimir etiqueta"
                        onClick={() => setLabelUnit(unit)}
                      >
                        <Printer aria-hidden="true" className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {total > units.length && (
        <p className="pt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Mostrando {units.length} de {total}. Abre el detalle para ver todas.
        </p>
      )}
      <UnidadBarcodeDialog unit={labelUnit} onClose={() => setLabelUnit(null)} />
      {isEquipo && (
        <UnitSheetDialog
          unit={sheetUnit}
          productName={producto.nombre}
          onClose={() => setSheetUnit(null)}
        />
      )}
    </div>
  );
}
