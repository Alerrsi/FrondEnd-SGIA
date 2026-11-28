import type { ImportMapping } from './import-mapping';

const KEY = 'sgia-import-mappings';

/** Cruces con nombre, guardados en este navegador. Se guardan por encabezado, no por posición. */
export interface SavedMapping {
  name: string;
  columns: Record<string, string>;
  fixed: Record<string, string>;
}

export function loadMappings(): SavedMapping[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? (value as SavedMapping[]) : [];
  } catch {
    return [];
  }
}

export function saveMapping(name: string, headers: string[], mapping: ImportMapping): SavedMapping[] {
  const entry: SavedMapping = {
    name,
    columns: Object.fromEntries(Object.entries(mapping.columns).map(([k, i]) => [k, headers[i] ?? ''])),
    fixed: mapping.fixed,
  };
  const all = [...loadMappings().filter((m) => m.name !== name), entry];
  localStorage.setItem(KEY, JSON.stringify(all));
  return all;
}

export function applyMapping(saved: SavedMapping, headers: string[]): ImportMapping {
  const columns = Object.fromEntries(
    Object.entries(saved.columns)
      .map(([key, header]) => [key, headers.indexOf(header)] as const)
      .filter(([, index]) => index >= 0),
  );
  return { columns, fixed: saved.fixed };
}
