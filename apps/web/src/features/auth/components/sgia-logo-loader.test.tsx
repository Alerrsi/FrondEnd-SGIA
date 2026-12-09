import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MARK_FACES, WORDMARK_BACK_DELAY, WORDMARK_GLYPHS, logoFrame, svgPathLength } from '@sgia/design-tokens';
import { SgiaLogoLoader } from './sgia-logo-loader';

function mockReducedMotion(reduced: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduced && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

afterEach(() => vi.unstubAllGlobals());

describe('logoFrame', () => {
  it('termina todos los contornos antes del relleno y recorre dibujar → rellenar → mantener → desvanecer', () => {
    const delays: number[] = [...MARK_FACES, ...WORDMARK_GLYPHS].map((p) => p.delay);
    delays.push(...WORDMARK_GLYPHS.map((g) => g.delay + WORDMARK_BACK_DELAY));
    expect(delays.every((d) => logoFrame(1900).drawn(d) === 1)).toBe(true);
    expect(logoFrame(0).drawn(0)).toBe(0);
    expect(logoFrame(1900).fillOpacity).toBe(0);
    expect(logoFrame(2200).fillOpacity).toBeCloseTo(0.5);
    expect(logoFrame(2600)).toMatchObject({ fillOpacity: 1, outlineOpacity: 0, groupOpacity: 1 });
    expect(logoFrame(3699).groupOpacity).toBeLessThan(0.01);
    expect(logoFrame(3700).drawn(0)).toBe(0);
  });
});

describe('SgiaLogoLoader', () => {
  it('pausa y reanuda, con nombre accesible del logo', () => {
    mockReducedMotion(false);
    render(<SgiaLogoLoader />);
    expect(screen.getByRole('img', { name: /logo de sgia/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Pausar animación' }));
    expect(screen.getByRole('button', { name: 'Reproducir animación' })).toBeTruthy();
  });

  it('con movimiento reducido muestra el logo relleno y desactiva los controles', () => {
    mockReducedMotion(true);
    const { container } = render(<SgiaLogoLoader />);
    expect(container.querySelector<SVGGElement>('g[data-layer="filled"]')!.style.opacity).toBe('1');
    expect((screen.getByRole('button', { name: 'Repetir animación' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('svgPathLength', () => {
  it('suma rectas, coordenadas implícitas tras M y curvas cuadráticas', () => {
    // Tapa del bloque: dos diagonales de √50 y dos lados de 25.
    expect(svgPathLength('M0 5L5 0H30L25 5Z')).toBeCloseTo(50 + 2 * Math.SQRT2 * 5, 6);
    // Triángulo con coordenadas implícitas (como el hueco de la «A»): 3-4-5.
    expect(svgPathLength('M0 0 3 0 3 4Z')).toBeCloseTo(12, 6);
    // Cuadrática con el control en la recta: largo de la recta.
    expect(svgPathLength('M0 0Q5 0 10 0')).toBeCloseTo(10, 6);
  });
});
