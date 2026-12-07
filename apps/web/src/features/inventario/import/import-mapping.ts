import type { ImportCatalog, ImportRow } from '@sgia/types';

export interface ImportField {
  key: string;
  label: string;
  required?: boolean;
  /** Se puede dar un mismo valor a todas las filas. */
  fixed?: boolean;
  /** Encabezados habituales que se cruzan solos. */
  aliases: string[];
  /** Qué va en el campo; sale en las plantillas descargables. */
  help: string;
  example: string;
  /** Obligatorio solo en algunos casos (lo explica `help`). */
  conditional?: boolean;
  /** Va en la plantilla mínima aunque no sea obligatorio siempre. */
  inMinimal?: boolean;
}

export const IMPORT_FIELDS: ImportField[] = [
  { key: 'name', label: 'Nombre', required: true, aliases: ['nombre', 'producto', 'descripcion del producto', 'articulo', 'item'], help: 'Nombre del producto.', example: 'Cable HDMI 2 m' },
  { key: 'type', label: 'Tipo (insumo, equipo, maqueta)', required: true, fixed: true, aliases: ['tipo'], help: 'Escribe insumo, equipo o maqueta. Los equipos y maquetas necesitan además sala y cajón (plantilla completa).', example: 'insumo' },
  { key: 'quantity', label: 'Cantidad', required: true, aliases: ['cantidad', 'stock', 'existencia', 'existencias', 'unidades'], help: 'Unidades que hay hoy, en número entero. Equipos y maquetas: hasta 200 por fila.', example: '10' },
  { key: 'category', label: 'Categoría', required: true, fixed: true, aliases: ['categoria', 'familia'], help: 'Nombre de una categoría que ya exista en el sistema.', example: 'Redes' },
  { key: 'career', label: 'Carrera', fixed: true, aliases: ['carrera', 'area'], help: 'Nombre o código de la carrera. Se necesita para generar el código del producto (salvo insumos con código de barras).', example: 'Telecomunicaciones', conditional: true, inMinimal: true },
  { key: 'barcode', label: 'Código de barras', aliases: ['codigo de barras', 'codigo', 'barcode', 'sku'], help: 'Código de barras impreso en el producto, si tiene. Solo letras, números, punto, guion y guion bajo; sin espacios.', example: '7801234567890' },
  { key: 'description', label: 'Descripción', aliases: ['descripcion', 'detalle', 'observaciones'], help: 'Texto libre para detallar el producto.', example: 'Cable de cobre para laboratorio' },
  { key: 'stock_minimo', label: 'Stock mínimo', fixed: true, aliases: ['stock minimo', 'minimo'], help: 'Cantidad bajo la cual se avisa que hay que reponer. Número entero.', example: '5' },
  { key: 'supplier', label: 'Proveedor', fixed: true, aliases: ['proveedor'], help: 'Nombre de un proveedor que ya exista en el sistema.', example: 'Soc. Electroplus Ltda.' },
  { key: 'location', label: 'Sala', fixed: true, aliases: ['sala', 'ubicacion', 'bodega'], help: 'Nombre de una sala que ya exista. Obligatoria para equipos y maquetas.', example: 'Laboratorio E-301', conditional: true },
  { key: 'cajon', label: 'Cajón', fixed: true, aliases: ['cajon', 'gaveta'], help: 'Código del cajón dentro de esa sala. Obligatorio para equipos y maquetas.', example: 'Cajon-A1', conditional: true },
  { key: 'master_code', label: 'Código maestro', aliases: ['codigo maestro'], help: 'Código propio del producto que no se repite, si lo tiene. Sirve para reconocerlo en cargas siguientes. Mayúsculas, números, punto y guion.', example: 'MC-00123' },
  { key: 'codigo_activo', label: 'Código de activo', aliases: ['codigo de activo', 'codigo activo', 'inventario'], help: 'Código de activo fijo, solo de equipos y maquetas (va a cada unidad; los insumos no llevan). Mayúsculas, números, punto y guion.', example: 'AF-2026-0042' },
  { key: 'reference_price', label: 'Precio de referencia', aliases: ['precio', 'precio unitario', 'valor', 'precio de referencia'], help: 'Precio unitario en pesos. Sirve 12990 o 12.990.', example: '12990' },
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

export function requirement(field: ImportField): string {
  return field.required ? 'Obligatorio' : field.conditional ? 'Según el caso' : 'Opcional';
}

/** Texto de ayuda de la fila 2 de las plantillas. */
export function fieldHint(field: ImportField): string {
  return `${requirement(field)}. ${field.help} Ej: ${field.example}`;
}

const HINTS = new Set(IMPORT_FIELDS.map(fieldHint));

/** Fila de ayuda de la plantilla: no es un producto. */
export function isHelpRow(cells: string[]): boolean {
  return cells.some((c) => HINTS.has(c.trim()));
}

/** Filas del archivo (sin encabezado) a filas con campos del sistema; las vacías se omiten. */
export function buildRows(data: string[][], mapping: ImportMapping): ImportRow[] {
  return data.flatMap((cells, index) => {
    if (cells.every((c) => !c.trim()) || isHelpRow(cells)) return [];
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
