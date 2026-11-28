import { parseCsv } from './import-mapping';

export interface SpreadsheetSheet {
  name: string;
  rows: string[][];
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** Lee `.xlsx` o `.csv` en el navegador. */
export async function readSpreadsheet(file: File): Promise<SpreadsheetSheet[]> {
  if (file.size > MAX_FILE_BYTES) throw new Error('El archivo supera los 5 MB.');
  const extension = file.name.split('.').pop()?.toLowerCase();

  if (extension === 'csv') {
    const bytes = await file.arrayBuffer();
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      // Excel en español suele guardar CSV en Windows-1252.
      text = new TextDecoder('windows-1252').decode(bytes);
    }
    return [{ name: file.name, rows: parseCsv(text) }];
  }

  if (extension !== 'xlsx') throw new Error('Usa un archivo .xlsx o .csv.');

  const { default: readXlsxFile } = await import('read-excel-file/browser');
  const sheets = await readXlsxFile(file);
  return sheets.map((s) => ({
    name: s.sheet,
    rows: s.data.map((cells) => cells.map((c) => (c === null ? '' : String(c)))),
  }));
}
