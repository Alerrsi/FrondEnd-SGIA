import { chartTokens } from '@/lib/chart-theme';
import { formatValue, type MetricChartRow } from '../lib/chart-format';

interface GaugeChartProps {
  rows: MetricChartRow[];
  title: string;
  isPercent: boolean;
  isDark: boolean;
}

const R = 80;
const CX = 100;
const CY = 100;

/** Punto del semicírculo para una fracción 0..1 (0 = izquierda, 1 = derecha). */
function arcPoint(fraction: number, radius = R): [number, number] {
  const angle = Math.PI * (1 - fraction);
  return [CX + radius * Math.cos(angle), CY - radius * Math.sin(angle)];
}

/** Parte del total que se lleva la fila mayor (0..1). */
export function gaugeShare(rows: MetricChartRow[]): { top: MetricChartRow | undefined; share: number; total: number } {
  const total = rows.reduce((sum, r) => sum + r.value, 0);
  const top = rows.reduce<MetricChartRow | undefined>((best, r) => (best && best.value >= r.value ? best : r), undefined);
  return { top, total, share: total > 0 && top ? top.value / total : 0 };
}

/** Velocímetro: la aguja marca qué parte del total se lleva la categoría mayor. */
export function GaugeChart({ rows, title, isPercent, isDark }: GaugeChartProps) {
  const t = chartTokens(isDark);
  const { top, share, total } = gaugeShare(rows);
  const pct = Math.round(share * 100);
  const [ex, ey] = arcPoint(share);
  const [nx, ny] = arcPoint(share, R - 22);
  const color = top?.color ?? t.primary;
  const detail = top ? `${top.label}: ${formatValue(top.value, isPercent)} de ${formatValue(total, isPercent)}` : 'Sin datos';

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1">
      <svg
        role="img"
        aria-label={`${title}: velocímetro, ${detail} (${pct}%)`}
        viewBox="0 0 200 140"
        className="h-full max-h-full w-full min-h-0"
      >
        <path d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`} fill="none" stroke={t.grid} strokeWidth={18} strokeLinecap="round" />
        {share > 0 && (
          <path d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${ex} ${ey}`} fill="none" stroke={color} strokeWidth={18} strokeLinecap="round" />
        )}
        <line x1={CX} y1={CY} x2={nx} y2={ny} stroke={t.text} strokeWidth={3} strokeLinecap="round" />
        <circle cx={CX} cy={CY} r={6} fill={t.text} />
        <text x={CX} y={CY + 30} textAnchor="middle" fontSize={22} fontWeight={500} fill={t.text}>
          {pct}%
        </text>
      </svg>
      <p className="truncate text-xs" style={{ color: t.muted }}>
        {detail}
      </p>
    </div>
  );
}
