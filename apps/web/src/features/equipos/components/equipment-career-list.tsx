import type { Career, Equipo } from '@sgia/types';

import { CODE_CHIP_CLASS } from '@/components/ui/typography';
import {
  ROW_CLASS as CAREER_ROW_CLASS,
  SELECTED_CLASS,
} from '@/features/mantenciones/components/maintenance-career-list';
import type { CareerFilter } from '@/features/mantenciones/lib/career-filter';
import { cn } from '@/lib/cn';

const nf = new Intl.NumberFormat('es-CL');

type Units = NonNullable<Equipo['unidades']>;

/** Mismos tonos que «Por carrera» de Mantenciones: verde disponibles, amarillo en mantención, gris de baja. */
const SEGMENTS: { key: keyof Units; label: string; className: string }[] = [
  { key: 'disponibles', label: 'Disponibles', className: 'bg-ok' },
  { key: 'enMantencion', label: 'En mantención', className: 'bg-warn' },
  { key: 'baja', label: 'De baja', className: 'bg-zinc-300 dark:bg-zinc-700' },
];

interface Row {
  filter: Exclude<CareerFilter, null>;
  code?: string | null;
  name: string;
  equipos: number;
  units: Units;
}

const unitsTotal = (u: Units) => u.disponibles + u.enMantencion + u.baja;

/** Filas por carrera con sus equipos; las carreras sin equipos van al final y «Sin carrera» solo si tiene alguno. */
export function careerRows(careers: Career[], equipos: Equipo[]): Row[] {
  const rows = new Map<Exclude<CareerFilter, null>, Row>(
    careers.map((c) => [
      c.id,
      {
        filter: c.id,
        code: c.code,
        name: c.name,
        equipos: 0,
        units: { disponibles: 0, enMantencion: 0, baja: 0 },
      },
    ]),
  );
  for (const e of equipos) {
    const key = e.careerId ?? 'none';
    let row = rows.get(key);
    if (!row) {
      row = {
        filter: key,
        name: key === 'none' ? 'Sin carrera' : `Carrera #${key}`,
        equipos: 0,
        units: { disponibles: 0, enMantencion: 0, baja: 0 },
      };
      rows.set(key, row);
    }
    row.equipos += 1;
    for (const s of SEGMENTS) row.units[s.key] += e.unidades?.[s.key] ?? 0;
  }
  const all = [...rows.values()];
  return [...all.filter((r) => r.equipos > 0), ...all.filter((r) => r.equipos === 0)];
}

export interface EquipmentCareerListProps {
  careers: Career[];
  equipos: Equipo[];
  selected: CareerFilter;
  onSelect: (filter: CareerFilter) => void;
  className?: string;
}

/**
 * «Por carrera» de Fichas técnicas, con el mismo aspecto que el de Mantenciones: cuántos equipos tiene cada carrera
 * y una barra con sus unidades por estado. Elegir una fila filtra la tabla; «Todas las carreras» lo quita.
 */
export function EquipmentCareerList({
  careers,
  equipos,
  selected,
  onSelect,
  className,
}: EquipmentCareerListProps) {
  const rows = careerRows(careers, equipos);
  const max = Math.max(1, ...rows.map((r) => unitsTotal(r.units)));

  return (
    <section
      aria-labelledby="equipos-por-carrera"
      className={cn(
        'flex min-w-0 flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900',
        className,
      )}
    >
      <div className="flex flex-col gap-1.5 border-b border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
        <h2
          id="equipos-por-carrera"
          className="text-[15px] font-medium text-zinc-900 dark:text-zinc-100"
        >
          Por carrera
        </h2>
        <ul
          aria-label="Leyenda"
          className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400"
        >
          {SEGMENTS.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={cn('h-2 w-2 rounded-sm', s.className)} />
              {s.label}
            </li>
          ))}
        </ul>
      </div>

      <ul aria-label="Carreras" className="divide-y divide-zinc-200 dark:divide-zinc-800">
        <li>
          <button
            type="button"
            aria-pressed={selected === null}
            onClick={() => onSelect(null)}
            className={cn(
              CAREER_ROW_CLASS,
              'flex-row items-center justify-between',
              selected === null ? SELECTED_CLASS : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40',
            )}
          >
            <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Todas las carreras
            </span>
            <span className="font-mono text-sm text-zinc-900 dark:text-zinc-100">
              {nf.format(equipos.length)}
            </span>
          </button>
        </li>
        {rows.map((row) => {
          const isSelected = selected === row.filter;
          const empty = row.equipos === 0;
          const tone = empty
            ? 'text-zinc-500 dark:text-zinc-400'
            : 'text-zinc-900 dark:text-zinc-100';
          return (
            <li key={row.filter}>
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(isSelected ? null : row.filter)}
                title={row.name}
                className={cn(
                  CAREER_ROW_CLASS,
                  isSelected ? SELECTED_CLASS : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40',
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {row.code && <span className={cn(CODE_CHIP_CLASS, 'shrink-0')}>{row.code}</span>}
                  <span className={cn('min-w-0 flex-1 truncate text-sm', tone)}>{row.name}</span>
                  <span className={cn('shrink-0 font-mono text-sm', tone)}>
                    {nf.format(row.equipos)}
                  </span>
                </span>
                {!empty && (
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="flex h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
                    >
                      {SEGMENTS.map((s) =>
                        row.units[s.key] > 0 ? (
                          <span
                            key={s.key}
                            className={cn('h-full', s.className)}
                            style={{
                              width: `${(row.units[s.key] / max) * 100}%`,
                            }}
                          />
                        ) : null,
                      )}
                    </span>
                    <span className="shrink-0 text-xs">
                      {row.units.enMantencion > 0 ? (
                        <span className="font-medium text-warn">{`${nf.format(row.units.enMantencion)} en mantención`}</span>
                      ) : (
                        <span className="text-ok">Operativos</span>
                      )}
                    </span>
                  </span>
                )}
                <span className="sr-only">
                  {`: ${nf.format(row.equipos)} equipos, ${nf.format(row.units.disponibles)} unidades disponibles, ${nf.format(row.units.enMantencion)} en mantención, ${nf.format(row.units.baja)} de baja`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
