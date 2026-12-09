import { describe, expect, it } from 'vitest';

import { buildRows, guessMapping, missingRequired, parseCsv } from './import-mapping';

describe('carga masiva: cruce de columnas', () => {
  it('lee CSV con ; comillas y saltos de línea', () => {
    expect(parseCsv('\uFEFFNombre;Stock\r\n"Cable ""Cat6""; 5 m";3\r\n')).toEqual([
      ['Nombre', 'Stock'],
      ['Cable "Cat6"; 5 m', '3'],
    ]);
    expect(parseCsv('a,b\n1,2')).toEqual([['a', 'b'], ['1', '2']]);
  });

  it('cruza por encabezado, aplica valores fijos y numera como el archivo', () => {
    const mapping = guessMapping(['Producto', 'Existencias', 'Categoría', 'Otra']);
    expect(mapping.columns).toEqual({ name: 0, quantity: 1, category: 2 });
    expect(missingRequired(mapping)).toEqual(['Tipo (insumo, equipo, maqueta)']);

    const rows = buildRows([['Cable', '3', 'Redes', 'x'], ['', '', '', ''], ['Switch', '', 'Redes', '']], {
      ...mapping,
      fixed: { type: 'insumo' },
    });
    expect(rows).toEqual([
      { row: 2, name: 'Cable', type: 'insumo', quantity: '3', category: 'Redes' },
      { row: 4, name: 'Switch', type: 'insumo', category: 'Redes' },
    ]);
  });

  it('cruza sala, cajón, marca, serie y área sin confundir área con carrera', () => {
    const mapping = guessMapping(['Nombre', 'Código sala', 'Cajones', 'Marca', 'N° de serie', 'Área', 'Carrera']);
    expect(mapping.columns).toMatchObject({ name: 0, location: 1, cajon: 2, brand: 3, serial_number: 4, area: 5, career: 6 });
  });
});
