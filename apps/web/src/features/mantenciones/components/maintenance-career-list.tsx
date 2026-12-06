import type { MaintenanceCareerSummary } from '@sgia/types';

import { CODE_CHIP_CLASS } from '@/components/ui/typography';
import { cn } from '@/lib/cn';
import { careerFilterOf, type CareerFilter } from '../lib/career-filter';

const nf = new Intl.NumberFormat('es-CL');

/** Amarillo en mantención, verde completadas, rojo faltantes (docs/mantenciones-por-carrera.md, decisión 12). */
const SEGMENTS: { key: string; label: string; className: string; count: (c: MaintenanceCareerSummary) => number }[] = [
  { key: 'en_curso', label: 'En mantención', className: 'bg-warn', count: (c) => c.by_status.en_curso },
  { key: 'finalizada', label: 'Completadas', className: 'bg-ok', count: (c) => c.by_status.finalizada },
  { key: 'due', label: 'Faltantes', className: 'bg-danger', count: (c) => c.due },
  { key: 'anulada', label: 'Anuladas', className: 'bg-zinc-300 dark:bg-zinc-700', count: (c) => c.by_status.anulada },
];

const barTotal = (c: MaintenanceCareerSummary) => c.total + c.due;

export const ROW_CLASS =
  'relative flex w-full flex-col gap-1.5 px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent pointer-coarse:py-3';
export const SELECTED_CLASS = 'bg-accent-soft before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-accent';

export interface MaintenanceCareerListProps {
  careers: MaintenanceCareerSummary[];
  /** Total de mantenciones (fila «Todas las carreras»). */
  total: number;
  selected: CareerFilter;
  onSelect: (filter: CareerFilter) => void;
  className?: string;
}

/**
 * Mantenciones por carrera en filas compactas (docs/mantenciones-por-carrera.md, decisiones 10 y 12): código, nombre y
 * total; debajo una barra delgada por estado más las faltantes (largo proporcional a la carrera más cargada) y
 * cuántas siguen en mantención o faltan. Elegir una fila filtra la bandeja; «Todas las carreras» lo quita.
 */
export function MaintenanceCareerList({ careers, total, selected, onSelect, className }: MaintenanceCareerListProps) {
  const max = Math.max(1, ...careers.map(barTotal));
  const ordered = [...careers.filter((c) => barTotal(c) > 0), ...careers.filter((c) => barTotal(c) === 0)];

  return (
    <section
      aria-labelledby="mantenciones-por-carrera"
      className={cn('flex min-w-0 flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900', className)}
    >
      <div className="flex flex-col gap-1.5 border-b border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
        <h2 id="mantenciones-por-carrera" className="text-[15px] font-medium text-zinc-900 dark:text-zinc-100">
          Por carrera
        </h2>
        <ul aria-label="Leyenda" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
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
            className={cn(ROW_CLASS, 'flex-row items-center justify-between', selected === null ? SELECTED_CLASS : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40')}
          >
            <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Todas las carreras</span>
            <span className="font-mono text-sm text-zinc-900 dark:text-zinc-100">{nf.format(total)}</span>
          </button>
        </li>
        {ordered.map((career) => {
          const filter = careerFilterOf(career);
          const isSelected = selected === filter;
          const empty = barTotal(career) === 0;
          const enCurso = career.by_status.en_curso;
          const due = career.due;
          return (
            <li key={career.career_id ?? 'none'}>
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(isSelected ? null : filter)}
                title={career.name}
                className={cn(ROW_CLASS, isSelected ? SELECTED_CLASS : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40')}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {career.code && <span className={cn(CODE_CHIP_CLASS, 'shrink-0')}>{career.code}</span>}
                  <span className={cn('min-w-0 flex-1 truncate text-sm', empty ? 'text-zinc-500 dark:text-zinc-400' : 'text-zinc-900 dark:text-zinc-100')}>
                    {career.name}
                  </span>
                  <span className={cn('shrink-0 font-mono text-sm', empty ? 'text-zinc-500 dark:text-zinc-400' : 'text-zinc-900 dark:text-zinc-100')}>
                    {nf.format(career.total)}
                  </span>
                </span>
                {!empty && (
                  <span className="flex items-center gap-2">
                    <span aria-hidden="true" className="flex h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                      {SEGMENTS.map((s) =>
                        s.count(career) > 0 ? (
                          <span
                            key={s.key}
                            data-segment={s.key}
                            className={cn('h-full', s.className)}
                            style={{ width: `${(s.count(career) / max) * 100}%` }}
                          />
                        ) : null,
                      )}
                    </span>
                    <span className="shrink-0 text-xs">
                      {due > 0 && <span className="font-medium text-danger">{`${nf.format(due)} ${due === 1 ? 'faltante' : 'faltantes'}`}</span>}
                      {due > 0 && enCurso > 0 && <span className="text-zinc-400"> · </span>}
                      {enCurso > 0 && <span className="font-medium text-warn">{`${nf.format(enCurso)} en mantención`}</span>}
                      {due === 0 && enCurso === 0 && <span className="text-ok">Al día</span>}
                    </span>
                  </span>
                )}
                <span className="sr-only">
                  {`: ${nf.format(career.by_status.en_curso)} en mantención, ${nf.format(career.by_status.finalizada)} completadas, ${nf.format(due)} faltantes, ${nf.format(career.by_status.anulada)} anuladas, ${nf.format(career.units)} unidades`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
