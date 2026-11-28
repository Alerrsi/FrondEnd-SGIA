import { describe, expect, it } from 'vitest';

import { rutSchema } from './student-form-schema';

describe('RUT leído desde la credencial', () => {
  it('se acepta con o sin puntos y guion', () => {
    for (const scanned of ['11.111.111-1', '11111111-1', '111111111', ' 111111111 ']) {
      expect(rutSchema.safeParse(scanned).success).toBe(true);
    }
  });
});
