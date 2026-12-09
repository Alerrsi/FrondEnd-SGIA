import { useImportProducts, usePreviewProductImport } from '@sgia/api-client';
import { FilePicker } from '@/components/ui/file-picker';
import type { ImportAction, ImportAssignments, ImportPreview, ImportResult, ImportRow } from '@sgia/types';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { FILTER_CONTROL_CLASS } from '@/components/ui/form-control';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';

import { buildRows, guessMapping, isHelpRow, MAX_IMPORT_ROWS, missingRequired, type ImportMapping } from './import-mapping';
import { downloadTemplate, INSTRUCTIONS_SHEET } from './import-template';
import { MappingStep } from './mapping-step';
import { readSpreadsheet, type SpreadsheetSheet } from './read-spreadsheet';
import { ReviewStep } from './review-step';

type Step = 'file' | 'mapping' | 'review' | 'result';

const EMPTY_MAPPING: ImportMapping = { columns: {}, fixed: {} };

/** Filas con el cajón elegido en la revisión en vez del del archivo. */
const withCajones = (rows: ImportRow[], chosen: Record<number, string>) =>
  rows.map((r) => (chosen[r.row] ? { ...r, cajon: chosen[r.row] } : r));

/** Asistente de carga masiva: archivo, cruce de columnas, revisión y resultado. */
export function ImportProductsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const previewImport = usePreviewProductImport();
  const runImport = useImportProducts();
  const [step, setStep] = useState<Step>('file');
  const [sheets, setSheets] = useState<SpreadsheetSheet[]>([]);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [mapping, setMapping] = useState<ImportMapping>(EMPTY_MAPPING);
  const [assignments, setAssignments] = useState<ImportAssignments>({});
  const [actions, setActions] = useState<Record<number, ImportAction>>({});
  const [cajones, setCajones] = useState<Record<number, string>>({});
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sheet = sheets[sheetIndex];
  const headers = sheet?.rows[0] ?? [];
  const data = sheet?.rows.slice(1) ?? [];
  const rows = withCajones(buildRows(data, mapping), cajones);
  const pending = previewImport.isPending || runImport.isPending;

  const close = () => {
    setStep('file');
    setSheets([]);
    setMapping(EMPTY_MAPPING);
    setAssignments({});
    setActions({});
    setCajones({});
    setPreview(null);
    setResult(null);
    setError(null);
    onClose();
  };

  const chooseSheet = (all: SpreadsheetSheet[], index: number) => {
    setSheetIndex(index);
    setMapping(guessMapping(all[index]?.rows[0] ?? []));
    setAssignments({});
    setActions({});
    setCajones({});
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const all = (await readSpreadsheet(file)).filter((s) => s.rows.length > 1 && s.name !== INSTRUCTIONS_SHEET);
      if (!all.length) throw new Error('El archivo no tiene filas bajo el encabezado.');
      setSheets(all);
      chooseSheet(all, 0);
      setStep('mapping');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo leer el archivo.');
    }
  };

  const requestPreview = async (nextAssignments: ImportAssignments, previewRows = rows) => {
    setError(null);
    if (rows.length > MAX_IMPORT_ROWS) {
      setError(`Máximo ${MAX_IMPORT_ROWS} filas por carga; el archivo tiene ${rows.length}.`);
      return;
    }
    try {
      setPreview(await previewImport.mutateAsync({ rows: previewRows, assignments: nextAssignments }));
      setStep('review');
    } catch (cause) {
      setError(apiErrorToMessage(cause));
    }
  };

  const confirm = async () => {
    setError(null);
    try {
      const payload = rows.map((r) => (actions[r.row] ? { ...r, action: actions[r.row] } : r));
      const done = await runImport.mutateAsync({ rows: payload, assignments });
      setResult(done);
      setStep('result');
      toast.success(`Carga terminada: ${done.created} creados.`);
    } catch (cause) {
      setError(apiErrorToMessage(cause));
    }
  };

  const downloadErrors = () => {
    if (!result) return;
    const quote = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
    const lines = result.errors.map((e) => {
      const original = (data[e.row - 2] ?? []).map(quote);
      return [...original, quote(e.errors.join(' '))].join(';');
    });
    const csv = ['\uFEFF' + [...headers, 'Motivo'].map(quote).join(';'), ...lines].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'filas-con-error.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      hasUnsavedChanges={step === 'mapping' || step === 'review'}
      title="Importar inventario"
      description="Archivo .xlsx o .csv. La primera fila debe tener los nombres de las columnas."
      size="2xl"
    >
      <div className="flex flex-col gap-4">
        {step === 'file' && (
          <>
            <div className="flex flex-col gap-1.5">
              <span className={FIELD_LABEL_CLASS}>Plantilla</span>
              <p className="text-[13px] text-zinc-600 dark:text-zinc-400">
                La mínima trae nombre, tipo, cantidad, categoría y carrera, y sirve para insumos; la completa trae todos los campos y hace falta para equipos y maquetas (sala y, si se sabe, cajón). Cada plantilla explica qué va en cada columna.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => downloadTemplate('minima')}>
                  Descargar plantilla mínima
                </Button>
                <Button variant="secondary" size="sm" onClick={() => downloadTemplate('completa')}>
                  Descargar plantilla completa
                </Button>
              </div>
            </div>
            <FilePicker
              label="Archivo"
              buttonText="Elegir planilla"
              hint="Excel (.xlsx) o CSV · máx. 5 MB"
              accept=".xlsx,.csv"
              file={null}
              onFiles={(files) => void readFile(files[0])}
            />
          </>
        )}

        {step === 'mapping' && (
          <>
            {sheets.length > 1 && (
              <label className="flex flex-col gap-1">
                <span className={FIELD_LABEL_CLASS}>Hoja</span>
                <select className={`${FILTER_CONTROL_CLASS} max-w-xs`} value={sheetIndex} onChange={(e) => chooseSheet(sheets, Number(e.target.value))}>
                  {sheets.map((s, i) => (
                    <option key={s.name} value={i}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <MappingStep headers={headers} sample={data.find((r) => !isHelpRow(r)) ?? []} mapping={mapping} onChange={setMapping} />
          </>
        )}

        {step === 'review' && preview && (
          <ReviewStep
            preview={preview}
            rows={rows}
            assignments={assignments}
            actions={actions}
            onAction={(row, action) => setActions((current) => ({ ...current, [row]: action }))}
            chosenCajones={cajones}
            onCajon={(row, barcode) => {
              const next = { ...cajones };
              if (barcode) next[row] = barcode;
              else delete next[row];
              setCajones(next);
              void requestPreview(assignments, withCajones(buildRows(data, mapping), next));
            }}
            onAssign={(catalog, text, id) => {
              const values = { ...assignments[catalog] };
              if (id === undefined) delete values[text];
              else values[text] = id;
              const next = { ...assignments, [catalog]: values };
              setAssignments(next);
              void requestPreview(next);
            }}
          />
        )}

        {step === 'result' && result && (
          <div className="flex flex-col gap-2 text-sm">
            <p>
              {result.created} creados · {result.added} con stock sumado · {result.updated} actualizados · {result.skipped} omitidos ·{' '}
              {result.errors.length} con error
            </p>
            {result.errors.length > 0 && (
              <Button variant="secondary" size="sm" className="self-start" onClick={downloadErrors}>
                Descargar filas con error
              </Button>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button variant="secondary" size="sm" onClick={close} disabled={pending}>
            {step === 'result' ? 'Cerrar' : 'Cancelar'}
          </Button>
          {step === 'mapping' && (
            <Button
              size="sm"
              disabled={pending || missingRequired(mapping).length > 0}
              title={missingRequired(mapping).join(', ') || undefined}
              onClick={() => void requestPreview(assignments)}
            >
              Revisar {rows.length} filas
            </Button>
          )}
          {step === 'review' && (
            <>
              <Button variant="secondary" size="sm" disabled={pending} onClick={() => setStep('mapping')}>
                Volver al cruce
              </Button>
              <Button size="sm" disabled={pending} onClick={() => void confirm()}>
                Cargar
              </Button>
            </>
          )}
        </DialogFooter>
      </div>
    </Dialog>
  );
}
