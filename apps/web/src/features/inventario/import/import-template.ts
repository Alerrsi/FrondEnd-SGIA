import { fieldHint, IMPORT_FIELDS, requirement, type ImportField } from './import-mapping';

export type TemplateKind = 'minima' | 'completa';

function templateFields(kind: TemplateKind): ImportField[] {
  return IMPORT_FIELDS.filter((f) => kind === 'completa' || f.required || f.inMinimal);
}

/** Sin el paréntesis del rótulo, para que `guessMapping` lo cruce solo. */
const templateHeader = (f: ImportField) => f.label.replace(/\s*\(.*\)$/, '');

export function templateHeaders(kind: TemplateKind): string[] {
  return templateFields(kind).map(templateHeader);
}

const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const b of bytes) crc = CRC_TABLE[(crc ^ b) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Zip sin compresión (método "stored"): suficiente para un .xlsx de pocas celdas. */
function zip(files: Record<string, string>): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const [name, content] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const data = encoder.encode(content);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    parts.push(new Uint8Array(local.buffer), nameBytes, data);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, data.length, true);
    entry.setUint32(24, data.length, true);
    entry.setUint16(28, nameBytes.length, true);
    entry.setUint32(42, offset, true);
    central.push(new Uint8Array(entry.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }

  const centralSize = central.reduce((sum, p) => sum + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, Object.keys(files).length, true);
  end.setUint16(10, Object.keys(files).length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((sum, p) => sum + p.length, 0));
  let at = 0;
  for (const p of all) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** Hoja con la explicación de cada campo; la importación la ignora por su nombre. */
export const INSTRUCTIONS_SHEET = 'Instrucciones';

/** Estilos: 0 normal, 1 negrita (encabezado), 2 texto que se ajusta a la celda (ayuda). */
const STYLE = { header: 1, wrap: 2 } as const;

interface Sheet {
  name: string;
  widths: number[];
  rows: { cells: string[]; style?: number; height?: number }[];
}

function sheetXml(sheet: Sheet): string {
  const cols = sheet.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');
  const rows = sheet.rows
    .map(({ cells, style, height }, r) => {
      // shortcut: columnas A..Z, alcanza mientras IMPORT_FIELDS tenga menos de 27 campos.
      const xml = cells
        .map((v, c) => `<c r="${String.fromCharCode(65 + c)}${r + 1}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t>${escapeXml(v)}</t></is></c>`)
        .join('');
      return `<row r="${r + 1}"${height ? ` ht="${height}" customHeight="1"` : ''}>${xml}</row>`;
    })
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?><worksheet ${NS}><cols>${cols}</cols><sheetData>${rows}</sheetData></worksheet>`;
}

const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG_REL = 'xmlns="http://schemas.openxmlformats.org/package/2006/relationships"';

function workbook(sheets: Sheet[]): Uint8Array<ArrayBuffer> {
  const ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  const files: Record<string, string> = {
    '[Content_Types].xml':
      '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      `<Override PartName="/xl/workbook.xml" ContentType="${ct}.sheet.main+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="${ct}.styles+xml"/>` +
      sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${ct}.worksheet+xml"/>`).join('') +
      '</Types>',
    '_rels/.rels':
      `<?xml version="1.0" encoding="UTF-8"?><Relationships ${PKG_REL}>` +
      `<Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml':
      `<?xml version="1.0" encoding="UTF-8"?><workbook ${NS} xmlns:r="${REL}"><sheets>` +
      sheets.map((s, i) => `<sheet name="${escapeXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
      '</sheets></workbook>',
    'xl/_rels/workbook.xml.rels':
      `<?xml version="1.0" encoding="UTF-8"?><Relationships ${PKG_REL}>` +
      sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
      `<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml':
      `<?xml version="1.0" encoding="UTF-8"?><styleSheet ${NS}>` +
      '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font>' +
      '<font><i/><sz val="10"/><color rgb="FF595959"/><name val="Calibri"/></font></fonts>' +
      '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
      '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>' +
      '</cellXfs></styleSheet>',
  };
  sheets.forEach((s, i) => (files[`xl/worksheets/sheet${i + 1}.xml`] = sheetXml(s)));
  return zip(files);
}

/**
 * Plantilla .xlsx: hoja «Productos» con encabezados y una fila de ayuda (se ignora al importar),
 * y hoja «Instrucciones» con qué va en cada campo.
 */
export function buildTemplateXlsx(kind: TemplateKind): Uint8Array<ArrayBuffer> {
  const fields = templateFields(kind);
  return workbook([
    {
      name: 'Productos',
      widths: fields.map(() => 28),
      rows: [
        { cells: templateHeaders(kind), style: STYLE.header },
        { cells: fields.map(fieldHint), style: STYLE.wrap, height: 90 },
      ],
    },
    {
      name: INSTRUCTIONS_SHEET,
      widths: [22, 16, 70, 26],
      rows: [
        { cells: ['Completa la hoja «Productos» desde la fila 3, un producto por fila. La fila 2 es de ayuda: puedes borrarla o dejarla.'] },
        { cells: ['Las categorías, carreras, proveedores y salas deben existir en el sistema; se escriben con su nombre.'] },
        { cells: [] },
        { cells: ['Campo', '¿Obligatorio?', 'Qué va', 'Ejemplo'], style: STYLE.header },
        ...fields.map((f) => ({ cells: [templateHeader(f), requirement(f), f.help, f.example], style: STYLE.wrap })),
      ],
    },
  ]);
}

export function downloadTemplate(kind: TemplateKind) {
  const blob = new Blob([buildTemplateXlsx(kind)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `plantilla-inventario-${kind}.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}
