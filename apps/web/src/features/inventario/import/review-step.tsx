import { useCajones, useCareers, useCategories, useOracleCategories, useSuppliers } from '@sgia/api-client';
import type { ImportAction, ImportAssignments, ImportCatalog, ImportPreview, ImportRow } from '@sgia/types';

import { FILTER_CONTROL_CLASS } from '@/components/ui/form-control';
import { TD_COMPACT_CLASS, TH_CLASS } from '@/components/ui/table-styles';
import { TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { cn } from '@/lib/cn';
import { RoomCombobox } from '@/features/profesor/components/room-combobox';

import { CATALOG_LABELS } from './import-mapping';

interface ReviewStepProps {
  preview: ImportPreview;
  rows: ImportRow[];
  assignments: ImportAssignments;
  actions: Record<number, ImportAction>;
  onAssign: (catalog: ImportCatalog, text: string, id: number | undefined) => void;
  onAction: (row: number, action: ImportAction) => void;
  /** Cajón elegido para la fila (código completo); vacío: sin cajón. */
  onCajon: (row: number, barcode: string | undefined) => void;
  /** Cajón elegido por fila en esta revisión. */
  chosenCajones: Record<number, string>;
}

const ALL_PLACES = ['sala', 'taller', 'panol', 'bodega'];

/** Cajones de la sala de la fila, por estante; sin elegir, las unidades quedan en SIN-CAJON. */
function CajonPicker({ row, locationId, value, onCajon }: { row: number; locationId: number; value: string; onCajon: ReviewStepProps['onCajon'] }) {
  const cajones = useCajones({ location_id: locationId, per_page: 100 }).data?.data ?? [];
  const byEstante = cajones.reduce<Record<string, typeof cajones>>((acc, c) => {
    const key = c.estante?.codigo ?? 'Sin estante';
    (acc[key] ??= []).push(c);
    return acc;
  }, {});

  return (
    <select
      aria-label={`Cajón de la fila ${row}`}
      className={cn(FILTER_CONTROL_CLASS, 'mt-1')}
      value={value}
      onChange={(e) => onCajon(row, e.target.value || undefined)}
    >
      <option value="">Sin cajón (SIN-CAJON)</option>
      {Object.entries(byEstante).map(([estante, list]) => (
        <optgroup key={estante} label={estante}>
          {list.map((c) => (
            <option key={c.id} value={c.barcode ?? c.codigo}>
              {c.codigo}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

const STATUS_LABELS = { nueva: 'Nueva', coincide: 'Coincide', posible: 'Posible coincidencia', error: 'Con error' };

const list = <T,>(data: T[] | { data: T[] } | undefined): T[] => (Array.isArray(data) ? data : (data?.data ?? []));

/** Valores desconocidos, errores y qué hacer con cada coincidencia. */
export function ReviewStep({ preview, rows, assignments, actions, onAssign, onAction, onCajon, chosenCajones }: ReviewStepProps) {
  const categories = list<{ id: number; name: string }>(useCategories({ per_page: 100 }).data);
  const careers = list<{ id: number; name: string }>(useCareers().data);
  const suppliers = list<{ id: number; name: string }>(useSuppliers({ per_page: 100 }).data);
  const oracle = useOracleCategories().data ?? [];
  // Salas: son más de 100, se buscan con RoomCombobox.
  const options: Record<Exclude<ImportCatalog, 'location'>, { id: number; label: string }[]> = {
    category: categories.map((c) => ({ id: c.id, label: c.name })),
    career: careers.map((c) => ({ id: c.id, label: c.name })),
    supplier: suppliers.map((s) => ({ id: s.id, label: s.name })),
    oracle_category: oracle.map((o) => ({ id: o.id, label: o.name })),
  };
  const names = new Map(rows.map((r) => [r.row, String(r.name ?? '')]));
  const counts = preview.rows.reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.status]: (acc[r.status] ?? 0) + 1 }), {});
  const unknown = (Object.keys(CATALOG_LABELS) as ImportCatalog[]).flatMap((catalog) =>
    (preview.unknown[catalog] ?? []).map((text) => ({ catalog, text })),
  );

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] text-zinc-600 dark:text-zinc-400">
        {counts.nueva ?? 0} nuevas · {(counts.coincide ?? 0) + (counts.posible ?? 0)} coinciden · {counts.error ?? 0} con error
      </p>

      {unknown.length > 0 && (
        <fieldset className="flex flex-col gap-2 rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
          <legend className="px-1 text-[13px] font-medium">Valores que no existen en el sistema</legend>
          {unknown.map(({ catalog, text }) => (
            <label key={`${catalog}:${text}`} className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <span>
                {CATALOG_LABELS[catalog]} «{text}»
              </span>
              {catalog === 'location' ? (
                <RoomCombobox
                  id={`import-sala-${text}`}
                  className="w-64"
                  types={ALL_PLACES}
                  value={assignments.location?.[text]}
                  onChange={(id) => onAssign('location', text, id)}
                />
              ) : (
                <select
                  className={FILTER_CONTROL_CLASS}
                  value={assignments[catalog]?.[text] ?? ''}
                  onChange={(e) => onAssign(catalog, text, e.target.value ? Number(e.target.value) : undefined)}
                >
                  <option value="">Corresponde a…</option>
                  {options[catalog].map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              )}
            </label>
          ))}
        </fieldset>
      )}

      <div className="max-h-80 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800">
        <table className="w-full min-w-[640px] text-left" aria-label="Vista previa">
          <thead className={TABLE_HEAD_CLASS}>
            <tr>
              <th className={TH_CLASS}>Fila</th>
              <th className={TH_CLASS}>Producto</th>
              <th className={TH_CLASS}>Estado</th>
              <th className={TH_CLASS}>Qué hacer</th>
            </tr>
          </thead>
          <tbody>
            {preview.rows.map((r) => (
              <tr key={r.row} className="border-t border-zinc-200 dark:border-zinc-800">
                <td className={`${TD_COMPACT_CLASS} font-mono`}>{r.row}</td>
                <td className={TD_COMPACT_CLASS}>
                  {names.get(r.row)}
                  {r.match && (
                    <span className="block text-xs text-zinc-500">
                      Existe: {r.match.name} (stock {r.match.quantity})
                    </span>
                  )}
                  {r.errors.map((e) => (
                    <span key={e} className="block text-xs text-danger">
                      {e}
                    </span>
                  ))}
                  {r.warnings.map((w) => (
                    <span key={w} className="block text-xs text-warning">
                      {w}
                    </span>
                  ))}
                  {r.has_units && r.location_id !== null && (r.cajon_id === null || chosenCajones[r.row]) && (
                    <CajonPicker row={r.row} locationId={r.location_id} value={chosenCajones[r.row] ?? ''} onCajon={onCajon} />
                  )}
                </td>
                <td className={cn(TD_COMPACT_CLASS, r.status === 'error' && 'text-danger')}>{STATUS_LABELS[r.status]}</td>
                <td className={TD_COMPACT_CLASS}>
                  <select
                    aria-label={`Acción de la fila ${r.row}`}
                    className={FILTER_CONTROL_CLASS}
                    value={actions[r.row] ?? (r.match ? 'omitir' : 'crear')}
                    onChange={(e) => onAction(r.row, e.target.value as ImportAction)}
                  >
                    {!r.match && <option value="crear">Crear</option>}
                    <option value="omitir">Omitir</option>
                    {r.match && <option value="sumar">Sumar stock</option>}
                    {r.match && <option value="actualizar">Actualizar datos</option>}
                    {r.status === 'posible' && <option value="crear">Crear como nuevo</option>}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
