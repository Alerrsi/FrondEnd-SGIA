import { BarChart3 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { useTheme } from '@/contexts/theme-context';
import { apiErrorToMessage } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import type { ChartRecommendation } from '../lib/chart-recommendation';
import { CHART_TYPE_LABELS, type ChartType, type MetricResult } from '../types/metrics';
import { MetricChart } from './metric-chart';

interface ChartTypePickerProps {
  value: ChartType;
  onChange: (type: ChartType) => void;
  recommendation: ChartRecommendation;
  /** Datos reales de la consulta elegida, para dibujar cada miniatura. */
  result: MetricResult | undefined;
  isLoading: boolean;
  error: unknown;
  title: string;
}

/** Tipos de gráfico como miniaturas con los datos reales; los recomendados primero. */
export function ChartTypePicker({
  value,
  onChange,
  recommendation,
  result,
  isLoading,
  error,
  title,
}: ChartTypePickerProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const hasData = !!result && result.points.length > 0;

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className={cn(FIELD_LABEL_CLASS, 'mb-1')}>¿Cómo mostrarlo?</legend>
      <p id="chart-type-reason" className="text-xs text-zinc-500 dark:text-zinc-400">
        {recommendation.reason}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {recommendation.types.map((type) => {
          const selected = type === value;
          const recommended = recommendation.recommended.includes(type);
          return (
            <button
              key={type}
              type="button"
              aria-pressed={selected}
              aria-label={CHART_TYPE_LABELS[type]}
              aria-describedby={recommended ? 'chart-type-reason' : undefined}
              data-testid={`chart-type-option-${type.toLowerCase()}`}
              onClick={() => onChange(type)}
              className={cn(
                'flex flex-col gap-1.5 rounded-md border p-2 text-left transition-colors',
                selected
                  ? 'border-accent ring-2 ring-accent/30'
                  : 'border-zinc-200 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600',
              )}
            >
              {/* La miniatura es decorativa: el botón ya se nombra con el tipo. */}
              <div aria-hidden="true" className="pointer-events-none h-24 w-full">
                {isLoading ? (
                  <Skeleton className="h-full w-full" />
                ) : hasData ? (
                  <MetricChart result={result} chartType={type} title={title} isDark={isDark} compact />
                ) : (
                  <div className="flex h-full items-center justify-center text-zinc-400">
                    <BarChart3 className="h-4 w-4" />
                  </div>
                )}
              </div>
              <span className="flex flex-wrap items-center justify-between gap-1 text-xs text-zinc-700 dark:text-zinc-300">
                <span>{CHART_TYPE_LABELS[type]}</span>
                {recommended && <Badge tone="accent">Recomendado</Badge>}
              </span>
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="text-xs text-danger">
          No se pudo cargar la vista previa: {apiErrorToMessage(error)}
        </p>
      ) : (
        !isLoading &&
        !hasData && (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Sin datos en el período: las miniaturas aparecerán cuando haya registros.
          </p>
        )
      )}
    </fieldset>
  );
}
