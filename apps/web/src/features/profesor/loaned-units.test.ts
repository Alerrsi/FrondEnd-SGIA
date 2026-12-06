import { describe, expect, it } from 'vitest';
import { loanedUnitsOf } from '@sgia/api-client';
import type { Prestamo } from '@sgia/types';

describe('loanedUnitsOf', () => {
  it('lista solo las unidades que el docente aún no devuelve, con su préstamo', () => {
    const loans = [
      {
        codigo: 'REM-2026-AAA111',
        items: [
          {
            nombre: 'Impresora 3D',
            units: [
              { id: 1, code: 'EQP-II-000001-01', status: 'prestado', returned_at: null },
              { id: 2, code: 'EQP-II-000001-02', status: 'disponible', returned_at: '2026-12-01T10:00:00Z' },
            ],
          },
          { nombre: 'Cable UTP', units: [] },
        ],
      },
    ] as unknown as Prestamo[];

    expect(loanedUnitsOf(loans)).toEqual([
      { code: 'EQP-II-000001-01', name: 'Impresora 3D', loanCode: 'REM-2026-AAA111' },
    ]);
  });
});
