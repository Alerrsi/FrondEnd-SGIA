import { describe, expect, it } from 'vitest';
import { recommendChartTypes } from './lib/chart-recommendation';
import { CHART_TYPE_LABELS } from './types/metrics';

describe('recommendChartTypes', () => {
  it('serie en el tiempo: línea primero', () => {
    expect(recommendChartTypes('LOANS', 'COUNT', '').recommended).toEqual(['LINE', 'BAR']);
  });

  it('pocas categorías de un total: dona; con porcentaje, también velocímetro', () => {
    expect(recommendChartTypes('LOANS', 'COUNT', 'status', 4).recommended[0]).toBe('DOUGHNUT');
    expect(recommendChartTypes('LOANS', 'RATE', '').recommended).toContain('GAUGE');
  });

  it('muchas categorías o un ranking: barras horizontales', () => {
    expect(recommendChartTypes('TEACHERS', 'COUNT', 'subject', 12).recommended[0]).toBe('HORIZONTAL_BAR');
    expect(recommendChartTypes('SUPPLIES', 'TOTAL', '').recommended[0]).toBe('HORIZONTAL_BAR');
  });

  it('promedios nunca en torta ni dona', () => {
    const { recommended } = recommendChartTypes('SUPPLIES', 'AVERAGE', 'career', 3);
    expect(recommended).not.toContain('DOUGHNUT');
    expect(recommended).not.toContain('PIE');
  });

  it('ofrece siempre todos los tipos, sin repetir', () => {
    const { types } = recommendChartTypes('EQUIPMENT', 'COUNT', 'location', 5);
    expect([...types].sort()).toEqual(Object.keys(CHART_TYPE_LABELS).sort());
  });
});
