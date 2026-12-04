import {
  CHART_TYPE_LABELS,
  isTimeSeries,
  type ChartType,
  type MetricAggregation,
  type MetricEntity,
} from '../types/metrics';

/** Sobre este número de categorías la torta y la dona dejan de leerse (paleta de seis colores, `foldOthers`). */
const FEW_CATEGORIES = 6;

export interface ChartRecommendation {
  /** Todos los tipos: primero los recomendados, en orden de preferencia. */
  types: ChartType[];
  recommended: ChartType[];
  /** Por qué se recomiendan, para mostrarlo al usuario. */
  reason: string;
}

function pick(
  entity: MetricEntity,
  metric: MetricAggregation,
  groupBy: string,
  pointCount: number | undefined,
): Pick<ChartRecommendation, 'recommended' | 'reason'> {
  if (isTimeSeries(entity, groupBy, metric)) {
    return { recommended: ['LINE', 'BAR'], reason: 'Es una serie en el tiempo: la línea muestra la tendencia.' };
  }
  // Sin datos todavía: sin agrupar es un ranking (muchos elementos), salvo la puntualidad de LOANS + RATE.
  const many = pointCount !== undefined ? pointCount > FEW_CATEGORIES : !groupBy && metric !== 'RATE';
  if (metric === 'AVERAGE') {
    return {
      recommended: many ? ['HORIZONTAL_BAR', 'BAR'] : ['BAR', 'HORIZONTAL_BAR'],
      reason: 'Los promedios se comparan entre sí; no forman un total que repartir.',
    };
  }
  if (many) {
    return {
      recommended: ['HORIZONTAL_BAR', 'BAR', 'TREEMAP'],
      reason: 'Hay muchas categorías: las barras horizontales dejan leer los nombres completos.',
    };
  }
  return {
    recommended: metric === 'RATE' ? ['DOUGHNUT', 'PIE', 'GAUGE'] : ['DOUGHNUT', 'PIE', 'BAR'],
    reason: 'Pocas categorías que forman un total: la dona muestra cómo se reparte.',
  };
}

/** Tipos de gráfico ordenados según lo que pide la consulta y, si ya llegaron, cuántos puntos trae. */
export function recommendChartTypes(
  entity: MetricEntity,
  metric: MetricAggregation,
  groupBy: string,
  pointCount?: number,
): ChartRecommendation {
  const { recommended, reason } = pick(entity, metric, groupBy, pointCount);
  const rest = (Object.keys(CHART_TYPE_LABELS) as ChartType[]).filter((t) => !recommended.includes(t));
  return { types: [...recommended, ...rest], recommended, reason };
}
