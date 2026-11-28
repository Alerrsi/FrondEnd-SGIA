import type { ImportCatalog, ImportRow } from '@sgia/types';

export interface ImportField {
  key: string;
  label: string;
  required?: boolean;
  /** Se puede dar un mismo valor a todas las filas. */
  fixed?: boolean;
  /** Encabezados habituales que se cruzan solos. */
  aliases: string[];
}

export const IMPORT_FIELDS: ImportField[] = [
  { key: 'name', label: 'Nombre', required: true, aliases: ['nombre', 'producto', 'descripcion del producto', 'articulo', 'item'] },
  { key: 'type', label: 'Tipo (insumo, equipo, maqueta)', required: true, fixed: true, aliases: ['tipo'] },
  { key: 'quantity', label: 'Cantidad', required: true, aliases: ['cantidad', 'stock', 'existencia', 'existencias', 'unidades'] },
  { key: 'category', label: 'Categoría', required: true, fixed: true, aliases: ['categoria', 'familia'] },
  { key: 'career', label: 'Carrera', fixed: true, aliases: ['carrera', 'area'] },
  { key: 'barcode', label: 'Código de barras', aliases: ['codigo de barras', 'codigo', 'barcode', 'sku'] },
  { key: 'description', label: 'Descripción', aliases: ['descripcion', 'detalle', 'observaciones'] },
  { key: 'stock_minimo', label: 'Stock mínimo', fixed: true, aliases: ['stock minimo', 'minimo'] },
  { key: 'supplier', label: 'Proveedor', fixed: true, aliases: ['proveedor'] },
  { key: 'location', label: 'Sala', fixed: true, aliases: ['sala', 'ubicacion', 'bodega'] },
  { key: 'cajon', label: 'Cajón', fixed: true, aliases: ['cajon', 'gaveta'] },
  { key: 'master_code', label: 'Código maestro', aliases: ['codigo maestro'] },
  { key: 'codigo_activo', label: 'Código de activo', aliases: ['codigo de activo', 'codigo activo', 'inventario'] },
  { key: 'reference_price', label: 'Precio de referencia', aliases: ['precio', 'precio unitario', 'valor', 'precio de referencia'] },
];

export const CATALOG_LABELS: Record<ImportCatalog, string> = {
  category: 'Categoría',
  career: 'Carrera',
  supplier: 'Proveedor',
  location: 'Sala',
};

/** Columna del archivo (índice) o valor fijo, por campo. */
export interface ImportMapping {
  columns: Record<string, number>;
  fixed: Record<string, string>;
}

export const MAX_IMPORT_ROWS = 1000;

export function normalizeHeader(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Cruce inicial por nombre de columna; cada columna se usa una vez. */
export function guessMapping(headers: string[]): ImportMapping {
  const normalized = headers.map(normalizeHeader);
  const used = new Set<number>();
  const columns: Record<string, number> = {};

  for (const field of IMPORT_FIELDS) {
    for (const alias of field.aliases) {
      const index = normalized.findIndex((h, i) => h === alias && !used.has(i));
      if (index >= 0) {
        columns[field.key] = index;
        used.add(index);
        break;
      }
    }
  }

  return { columns, fixed: {} };
}

export function missingRequired(mapping: ImportMapping): string[] {
  return IMPORT_FIELDS.filter(
    (f) => f.required && mapping.columns[f.key] === undefined && !mapping.fixed[f.key]?.trim(),
  ).map((f) => f.label);
}

/** Filas del archivo (sin encabezado) a filas con campos del sistema; las vacías se omiten. */
export function buildRows(data: string[][], mapping: ImportMapping): ImportRow[] {
  return data.flatMap((cells, index) => {
    if (cells.every((c) => !c.trim())) return [];
    // Fila 1 = encabezado.
    const row: ImportRow = { row: index + 2 };
    for (const field of IMPORT_FIELDS) {
      const column = mapping.columns[field.key];
      const value = (column !== undefined ? cells[column]?.trim() : '') || mapping.fixed[field.key]?.trim();
      if (value) row[field.key] = value;
    }
    return [row];
  });
}

/** CSV con comillas; detecta `;` o `,` por la primera línea. */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = firstLine.split(';').length >= firstLine.split(',').length ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i]!;
    if (quoted) {
      if (char === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell === '') quoted = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && clean[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += char;
  }
  if (cell !== '' || row.length) rows.push([...row, cell]);

  return rows;
}
