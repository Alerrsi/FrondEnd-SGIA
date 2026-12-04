import { useState } from 'react';
import { useApiClientCustomMetric } from '@sgia/api-client';
import { Plus } from 'lucide-react';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { toast } from '@/lib/toast';
import type { ChartTemplate } from '@sgia/types';
import { isSameChart, templateToInput } from '../lib/chart-config';
import { recommendChartTypes } from '../lib/chart-recommendation';
import { ChartTypePicker } from './chart-type-picker';
import {
  AGGREGATIONS_BY_ENTITY,
  AGGREGATION_LABELS,
  CHART_TYPE_LABELS,
  ENTITY_LABELS,
  GROUP_BY_OPTIONS_BY_ENTITY,
  MAX_CHARTS,
  PIE_LIKE_DEFAULT_LIMIT,
  TIME_RANGES,
  TIME_RANGE_LABELS,
  generateDefaultChartTitle,
  isPieLike,
  isTimeSeries,
  type ChartType,
  type MetricAggregation,
  type MetricEntity,
  type MetricQueryInput,
  type TimeRange,
} from '../types/metrics';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { FILTER_CONTROL_CLASS } from '@/components/ui/form-control';

interface ChartConfigModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (chart: MetricQueryInput, targetIndex?: number) => void;
  /** Tipo soltado desde el catálogo; sin él, se usa el primero recomendado para los datos elegidos. */
  chartType?: ChartType;
  /** Posición de inserción; si se omite, se agrega al final. */
  targetIndex?: number;
  /** Consultas ya presentes en el panel (visibles u ocultas), para rechazar repetidos. */
  currentCharts: MetricQueryInput[];
  /** Posiciones ocupadas del panel; por defecto, `currentCharts.length`. */
  usedSlots?: number;
  /** Plantillas del servidor: las que traen consulta se ofrecen como atajos. */
  templates?: ChartTemplate[];
}

const FIELD_CLASS =
  FILTER_CONTROL_CLASS;
const LABEL_CLASS = FIELD_LABEL_CLASS;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ChartConfigModal({
  open,
  onClose,
  onConfirm,
  chartType: initialChartType,
  targetIndex,
  currentCharts,
  usedSlots = currentCharts.length,
  templates = [],
}: ChartConfigModalProps) {
  const [pickedType, setPickedType] = useState<ChartType | null>(initialChartType ?? null);
  const [entity, setEntity] = useState<MetricEntity>('LOANS');
  const [metric, setMetric] = useState<MetricAggregation>('COUNT');
  const [groupBy, setGroupBy] = useState('');
  const [timeRange, setTimeRange] = useState<TimeRange>('LAST_30_DAYS');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [limit, setLimit] = useState('');
  const [customTitle, setCustomTitle] = useState<string | null>(null);

  const groupOptions = GROUP_BY_OPTIONS_BY_ENTITY[entity];
  const metricOptions = AGGREGATIONS_BY_ENTITY[entity];
  const isCustomRange = timeRange === 'CUSTOM';
  const timeSeries = isTimeSeries(entity, groupBy, metric);
  const title = customTitle ?? generateDefaultChartTitle(entity, metric, groupBy);
  const missingDateFrom = isCustomRange && !dateFrom;
  const invalidRange = isCustomRange && !!dateFrom && !!dateTo && dateTo < dateFrom;
  const parsedLimit = limit === '' ? undefined : Number(limit);
  const invalidLimit =
    parsedLimit !== undefined &&
    (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50);

  // Una sola consulta alimenta todas las miniaturas: el tipo de gráfico no cambia los datos del servidor.
  const previewInput: MetricQueryInput = {
    entity,
    metric,
    chartType: 'BAR',
    timeRange,
    ...(groupBy ? { groupBy } : {}),
    ...(isCustomRange ? { dateFrom, ...(dateTo ? { dateTo } : {}) } : {}),
    ...(parsedLimit !== undefined && !invalidLimit ? { limit: parsedLimit } : {}),
  };
  const preview = useApiClientCustomMetric(previewInput, open && !missingDateFrom && !invalidRange);
  const recommendation = recommendChartTypes(entity, metric, groupBy, preview.data?.points.length);
  const chartType = pickedType ?? recommendation.types[0] ?? 'BAR';

  const handleEntityChange = (next: MetricEntity) => {
    setEntity(next);
    setGroupBy('');
    if (!AGGREGATIONS_BY_ENTITY[next].includes(metric)) setMetric('COUNT');
  };

  const applyPreset = (preset: MetricQueryInput) => {
    setPickedType(preset.chartType);
    setEntity(preset.entity);
    setMetric(preset.metric);
    setGroupBy(preset.groupBy ?? '');
    setTimeRange(preset.timeRange);
    setDateFrom('');
    setDateTo('');
    setLimit(preset.limit !== undefined ? String(preset.limit) : '');
    setCustomTitle(preset.title ?? null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (usedSlots >= MAX_CHARTS) {
      toast.error(`Límite alcanzado: máximo ${MAX_CHARTS} gráficos simultáneos por plantilla`);
      return;
    }
    if (missingDateFrom || invalidRange || invalidLimit) return;

    const effectiveLimit =
      parsedLimit ?? (isPieLike(chartType) && !timeSeries ? PIE_LIKE_DEFAULT_LIMIT : undefined);

    const chart: MetricQueryInput = {
      title: title.trim() || generateDefaultChartTitle(entity, metric, groupBy),
      entity,
      metric,
      chartType,
      timeRange,
      ...(groupBy ? { groupBy } : {}),
      ...(isCustomRange ? { dateFrom, ...(dateTo ? { dateTo } : {}) } : {}),
      ...(effectiveLimit !== undefined ? { limit: effectiveLimit } : {}),
    };

    if (currentCharts.some((c) => isSameChart(c, chart))) {
      toast.error('Ya tienes un gráfico con la misma consulta y tipo de visualización');
      return;
    }

    onConfirm(chart, targetIndex);
    onClose();
  };

  // Atajos: plantillas del servidor que todavía no están en el panel.
  const presets = templates
    .map(templateToInput)
    .filter(
      (preset): preset is MetricQueryInput =>
        preset !== null && !currentCharts.some((c) => isSameChart(c, preset)),
    );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Configurar gráfico"
      description="Elige qué datos quieres ver; según lo que pidas te recomendamos cómo mostrarlos."
      size="xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs">
        {presets.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className={LABEL_CLASS}>Plantillas listas</span>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 px-2 py-1 text-xs text-zinc-600 dark:text-zinc-400 hover:border-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  {preset.title}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="chart-entity" className={LABEL_CLASS}>
              ¿Qué quieres medir?
            </label>
            <select
              id="chart-entity"
              value={entity}
              onChange={(e) => handleEntityChange(e.target.value as MetricEntity)}
              className={FIELD_CLASS}
            >
              {(Object.keys(ENTITY_LABELS) as MetricEntity[]).map((key) => (
                <option key={key} value={key}>
                  {ENTITY_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="chart-metric" className={LABEL_CLASS}>
              Cálculo
            </label>
            <select
              id="chart-metric"
              value={metric}
              onChange={(e) => setMetric(e.target.value as MetricAggregation)}
              className={FIELD_CLASS}
            >
              {metricOptions.map((key) => (
                <option key={key} value={key}>
                  {AGGREGATION_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="chart-group-by" className={LABEL_CLASS}>
              Agrupar por
            </label>
            <select
              id="chart-group-by"
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value)}
              className={FIELD_CLASS}
            >
              <option value="">
                {isTimeSeries(entity) ? 'Sin agrupar (serie en el tiempo)' : 'Sin agrupar (ranking)'}
              </option>
              {groupOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="chart-time-range" className={LABEL_CLASS}>
              Período
            </label>
            <select
              id="chart-time-range"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as TimeRange)}
              className={FIELD_CLASS}
            >
              {TIME_RANGES.map((key) => (
                <option key={key} value={key}>
                  {TIME_RANGE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          {isCustomRange && (
            <>
              <div className="flex flex-col gap-1">
                <label htmlFor="chart-date-from" className={LABEL_CLASS}>
                  Desde *
                </label>
                <input
                  id="chart-date-from"
                  type="date"
                  value={dateFrom}
                  max={todayIso()}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className={FIELD_CLASS}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="chart-date-to" className={LABEL_CLASS}>
                  Hasta (opcional)
                </label>
                <input
                  id="chart-date-to"
                  type="date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  max={todayIso()}
                  onChange={(e) => setDateTo(e.target.value)}
                  className={FIELD_CLASS}
                />
              </div>
              {(missingDateFrom || invalidRange) && (
                <p role="alert" className="sm:col-span-2 text-xs text-warn dark:text-warn">
                  {missingDateFrom
                    ? 'El rango personalizado requiere una fecha de inicio.'
                    : 'La fecha final no puede ser anterior a la inicial.'}
                </p>
              )}
            </>
          )}

          <div className="flex flex-col gap-1">
            <label htmlFor="chart-limit" className={LABEL_CLASS}>
              Máximo de elementos
            </label>
            <input
              id="chart-limit"
              type="number"
              min={1}
              max={50}
              value={limit}
              disabled={timeSeries}
              placeholder={
                timeSeries
                  ? 'No aplica a series en el tiempo'
                  : isPieLike(chartType)
                    ? `${PIE_LIKE_DEFAULT_LIMIT} (recomendado)`
                    : '10 por defecto'
              }
              onChange={(e) => setLimit(e.target.value)}
              className={cn(FIELD_CLASS, 'disabled:opacity-50')}
            />
            {invalidLimit && (
              <span role="alert" className="text-xs text-warn dark:text-warn">
                Ingresa un entero entre 1 y 50.
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="chart-title" className={LABEL_CLASS}>
              Título del gráfico
            </label>
            <input
              id="chart-title"
              type="text"
              value={title}
              onChange={(e) => setCustomTitle(e.target.value)}
              className={FIELD_CLASS}
            />
          </div>
        </div>

        <ChartTypePicker
          value={chartType}
          onChange={setPickedType}
          recommendation={recommendation}
          result={preview.data}
          isLoading={preview.isLoading}
          error={preview.error}
          title={title}
        />

        {isPieLike(chartType) && timeSeries && (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Las series en el tiempo se leen mejor en barras o línea; agrupa los datos para usar {CHART_TYPE_LABELS[chartType].toLowerCase()}.
          </p>
        )}

        <DialogFooter className="sm:justify-between">
          <span className="text-xs text-zinc-400">
            Cupo tras añadir: {usedSlots + 1} de {MAX_CHARTS}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <DialogCloseButton>Cancelar</DialogCloseButton>
            <Button
              type="submit"
              size="sm"
              disabled={missingDateFrom || invalidRange || invalidLimit}
            >
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Añadir al panel</span>
            </Button>
          </div>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
