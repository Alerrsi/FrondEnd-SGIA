// Carga masiva de inventario (BackEnd-SGIA/docs/carga-masiva-inventario.md).

export type ImportRowStatus = 'nueva' | 'coincide' | 'posible' | 'error';
export type ImportAction = 'crear' | 'omitir' | 'sumar' | 'actualizar';
export type ImportCatalog = 'category' | 'career' | 'supplier' | 'location' | 'oracle_category';

/** Fila ya cruzada: `row` es el número de fila del archivo y el resto, texto por campo. */
export interface ImportRow {
  row: number;
  action?: ImportAction;
  [field: string]: string | number | undefined;
}

export type ImportAssignments = Partial<Record<ImportCatalog, Record<string, number>>>;

export interface ImportPayload {
  rows: ImportRow[];
  assignments: ImportAssignments;
}

export interface ImportPreviewRow {
  row: number;
  status: ImportRowStatus;
  errors: string[];
  /** No impiden cargar la fila (p. ej. cajón que no existe: se carga sin cajón). */
  warnings: string[];
  /** Equipo o maqueta: sus unidades necesitan cajón (sin él quedan en «SIN-CAJON» de la sala). */
  has_units: boolean;
  location_id: number | null;
  cajon_id: number | null;
  match: { id: number; name: string; type: string; quantity: number } | null;
}

export interface ImportPreview {
  rows: ImportPreviewRow[];
  unknown: Record<ImportCatalog, string[]>;
}

export interface ImportResult {
  created: number;
  added: number;
  updated: number;
  skipped: number;
  errors: { row: number; errors: string[] }[];
}
