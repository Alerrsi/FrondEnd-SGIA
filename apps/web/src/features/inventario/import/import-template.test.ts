import readXlsxFile from 'read-excel-file/node';
import { describe, expect, it } from 'vitest';

import { buildRows, fieldHint, guessMapping, IMPORT_FIELDS, missingRequired } from './import-mapping';
import { buildTemplateXlsx, INSTRUCTIONS_SHEET, templateHeaders } from './import-template';

describe('plantillas de importación', () => {
  it('la mínima trae los obligatorios y la carrera; la completa, todos los campos', () => {
    expect(templateHeaders('minima')).toEqual(['Nombre', 'Tipo', 'Cantidad', 'Categoría', 'Carrera']);
    expect(templateHeaders('completa')).toHaveLength(IMPORT_FIELDS.length);
  });

  it('cada encabezado de la completa se cruza solo con su campo', () => {
    const mapping = guessMapping(templateHeaders('completa'));
    expect(Object.keys(mapping.columns)).toEqual(IMPORT_FIELDS.map((f) => f.key));
    expect(missingRequired(guessMapping(templateHeaders('minima')))).toEqual([]);
  });

  it('el .xlsx trae encabezados, fila de ayuda e instrucciones', async () => {
    const [productos, instrucciones] = await readXlsxFile(buildTemplateXlsx('completa'));
    expect(productos?.data[0]).toEqual(templateHeaders('completa'));
    expect(productos?.data[1]).toEqual(IMPORT_FIELDS.map(fieldHint));
    expect(instrucciones?.sheet).toBe(INSTRUCTIONS_SHEET);
    expect(instrucciones?.data).toHaveLength(4 + IMPORT_FIELDS.length);
  });

  it('la fila de ayuda no se importa y no corre la numeración', () => {
    const headers = templateHeaders('minima');
    const help = IMPORT_FIELDS.filter((f) => headers.includes(f.label.replace(/\s*\(.*\)$/, ''))).map(fieldHint);
    const rows = buildRows([help, ['Cable HDMI', 'insumo', '3', 'Redes', 'Telecomunicaciones']], guessMapping(headers));
    expect(rows).toEqual([{ row: 3, name: 'Cable HDMI', type: 'insumo', quantity: '3', category: 'Redes', career: 'Telecomunicaciones' }]);
  });
});
