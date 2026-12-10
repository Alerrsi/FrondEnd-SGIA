import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchCajonByCode, useCheckinLoan } from '@sgia/api-client';
import type { Prestamo } from '@sgia/types';
import { CheckCircle2, Eye, FilePlus2, FileWarning, Loader2, PackageMinus, PackageX, ScanLine, Undo2, Wrench } from 'lucide-react';

import { Badge, LoanStatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FILTER_CONTROL_CLASS, FORM_CONTROL_BASE_CLASS, FORM_CONTROL_CLASS } from '@/components/ui/form-control';
import { FIELD_LABEL_CLASS, STATE_TEXT_CLASS } from '@/components/ui/typography';
import { IncidentDetailSheet } from '@/features/novedades/components/incident-detail-sheet';
import { NewIncidentDialog, type IncidentPrefill } from '@/features/profesor/components/new-incident-dialog';
import { apiErrorToMessage } from '@/lib/api-error';
import { playScannerBeep } from '@/lib/audio';
import { cn } from '@/lib/cn';
import { toast } from '@/lib/toast';
import {
  buildCheckinPayload,
  cajonProblem,
  consumedOf,
  matchProductScan,
  missingCajon,
  needsNoCajon,
  pendingTargets,
  type ReturnEntry,
  type ReturnTarget,
} from '../lib/checkin-scan';

interface LoanCheckinPanelProps {
  loan: Prestamo;
  soundEnabled: boolean;
  onCancel: () => void;
  onDone: () => void;
}

type Feedback = { tone: 'ok' | 'error'; text: string } | null;

/**
 * Devolución con escaneo (`BackEnd-SGIA/docs/codigos-ubicacion.md`): por cada cosa que vuelve se
 * escanea el producto (unidad o insumo) y luego el cajón donde se guarda. Lo extraviado, lo consumido y lo que
 * va a mantención se marcan a mano, sin cajón. Solo se envía lo escaneado o marcado: el resto queda
 * pendiente (devolución parcial). Si la unidad tiene un informe de novedades abierto se avisa; si no,
 * el pañol puede registrarlo aquí a nombre de quien pidió (p. ej. un alumno, que no tiene cuenta).
 */
export function LoanCheckinPanel({ loan, soundEnabled, onCancel, onDone }: LoanCheckinPanelProps) {
  const checkin = useCheckinLoan();
  const targets = useMemo(() => pendingTargets(loan), [loan]);
  const [entries, setEntries] = useState<ReturnEntry[]>([]);
  const [scan, setScan] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [generalNotes, setGeneralNotes] = useState('');
  const [reportPrefill, setReportPrefill] = useState<IncidentPrefill | null>(null);
  // Informes creados aquí, por código de unidad: el préstamo no se recarga hasta registrar la devolución.
  const [createdReports, setCreatedReports] = useState<Record<string, { id: number; code: string }>>({});
  const [viewReportId, setViewReportId] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Al cambiar de préstamo se parte de cero.
  useEffect(() => {
    setEntries([]);
    setFeedback(null);
    setGeneralNotes('');
    setCreatedReports({});
    inputRef.current?.focus();
  }, [loan.id]);

  const beep = (type: 'success' | 'error' | 'warn') => {
    if (soundEnabled) playScannerBeep(type);
  };
  const fail = (text: string) => {
    setFeedback({ tone: 'error', text });
    beep('error');
  };

  const waiting = missingCajon(entries).at(-1) ?? null;
  const entryFor = (target: ReturnTarget) => entries.find((e) => e.target.key === target.key);
  const updateEntry = (key: string, patch: Partial<ReturnEntry>) =>
    setEntries((prev) => prev.map((e) => (e.target.key === key ? { ...e, ...patch } : e)));
  const removeEntry = (key: string) => setEntries((prev) => prev.filter((e) => e.target.key !== key));

  const handleScan = async (raw: string) => {
    const code = raw.trim();
    if (!code || busy) return;
    setScan('');

    const product = matchProductScan(code, targets, entries);
    if (product.ok || product.reason === 'already-scanned') {
      if (!product.ok) return fail(`${product.target.name} (${product.target.code}) ya fue escaneado.`);
      if (waiting) return fail(`Falta escanear el cajón de ${waiting.target.name} (${waiting.target.code}).`);
      setEntries((prev) => [...prev, { target: product.target, cajon: null, condition: 'bueno', notes: '' }]);
      setFeedback({ tone: 'ok', text: `${product.target.name} (${product.target.code}): escanea el cajón donde lo guardas.` });
      beep('success');
      return;
    }

    if (!waiting) return fail(`El código ${code} no pertenece a este préstamo.`);

    setBusy(true);
    try {
      const found = await fetchCajonByCode(code);
      const cajon = {
        id: found.id,
        code: found.barcode ?? found.codigo,
        storeroomId: found.location?.storeroom_id != null ? Number(found.location.storeroom_id) : null,
      };
      const problem = cajonProblem(waiting.target, cajon, loan.storeroom_id ?? null);
      if (problem) return fail(problem);
      updateEntry(waiting.target.key, { cajon });
      setFeedback({ tone: 'ok', text: `${waiting.target.name} (${waiting.target.code}) se guarda en ${cajon.code}.` });
      beep('success');
    } catch (error) {
      fail(apiErrorToMessage(error));
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  };

  const markWithoutCajon = (target: ReturnTarget, condition: 'extraviado' | 'consumido') => {
    setEntries((prev) => [...prev.filter((e) => e.target.key !== target.key), { target, cajon: null, condition, notes: '' }]);
    setFeedback(null);
  };

  const sendToMaintenance = (target: ReturnTarget) => {
    setEntries((prev) => [
      ...prev.filter((e) => e.target.key !== target.key),
      { target, cajon: null, condition: 'mantencion', notes: entryFor(target)?.notes ?? '' },
    ]);
    setFeedback(null);
  };

  const openReportForm = (target: ReturnTarget) =>
    setReportPrefill({
      equipment_code: target.code,
      subject: loan.asignatura ?? loan.subject ?? '',
      location_id: loan.location_id ?? undefined,
      reported_for: loan.solicitanteNombre ?? '',
    });

  const pendingCajon = missingCajon(entries);
  const canSubmit = entries.length > 0 && pendingCajon.length === 0 && !checkin.isPending && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    try {
      await checkin.mutateAsync(buildCheckinPayload(loan.id, entries, generalNotes));
      const partial = entries.length < targets.length;
      toast.success(
        partial
          ? `Devolución parcial registrada en ${loan.codigo ?? `#${loan.id}`} (${entries.length} de ${targets.length}).`
          : `Préstamo ${loan.codigo ?? `#${loan.id}`} devuelto por completo.`,
      );
      onDone();
    } catch (error) {
      toast.error(apiErrorToMessage(error));
    }
  };

  const prompt = waiting
    ? `Escanea el cajón donde guardas ${waiting.target.name} (${waiting.target.code})`
    : 'Escanea una unidad o insumo del préstamo';

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800">
        <div className="flex min-w-0 flex-col">
          <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Recepcionando préstamo <span className="font-code text-xs">{loan.codigo ?? `#${loan.id}`}</span>
          </span>
          <span className="text-[13px] text-zinc-500 dark:text-zinc-400">
            Docente: {loan.solicitanteNombre}{' '}
            {loan.solicitanteRun ? <span className="font-code text-xs">({loan.solicitanteRun})</span> : ''}
          </span>
        </div>
        <LoanStatusBadge loan={loan} />
      </div>

      {/* Escaneo por pares: producto y luego cajón */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="checkin-scan" className={FIELD_LABEL_CLASS}>
          {prompt}
        </label>
        <div className="relative">
          <ScanLine aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            id="checkin-scan"
            ref={inputRef}
            autoFocus
            autoComplete="off"
            value={scan}
            disabled={checkin.isPending}
            onChange={(e) => setScan(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleScan(scan);
              }
            }}
            placeholder={waiting ? 'Código del cajón (ej. L206-RACK-R1)' : 'Código de la unidad o del insumo'}
            className={cn(FORM_CONTROL_CLASS, 'pl-8 font-code', waiting && 'border-warn dark:border-warn')}
          />
          {busy && <Loader2 aria-hidden="true" className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-zinc-400" />}
        </div>
        {feedback && (
          <p
            role="status"
            className={cn(
              'text-[13px] font-medium',
              feedback.tone === 'ok' ? 'text-ok' : 'text-danger',
            )}
          >
            {feedback.text}
          </p>
        )}
      </div>

      {/* Lo que falta devolver */}
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
          Ítems por devolver ({entries.length} de {targets.length} registrados)
        </span>
        {targets.length === 0 ? (
          <p className={`rounded-md border border-zinc-200 p-4 dark:border-zinc-800 ${STATE_TEXT_CLASS}`}>
            Este préstamo no tiene ítems pendientes de devolución.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-zinc-200 rounded-md border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {targets.map((target) => {
              const entry = entryFor(target);
              const isWaiting = entry && !needsNoCajon(entry) && entry.cajon === null;
              const report =
                target.kind === 'unit' ? (target.openReport ?? createdReports[target.code] ?? null) : null;
              return (
                <li key={target.key} data-testid={`checkin-row-${target.code}`} className="flex flex-col gap-2 p-3 text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-col">
                      <span className="font-medium text-zinc-800 dark:text-zinc-200">{target.name}</span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        <span className="font-code">{target.code || '—'}</span>
                        {target.kind === 'supply' && ` · Cantidad: ${target.quantity}`}
                        {target.kind === 'supply' && target.registeredCajonCode && ` · Cajón: ${target.registeredCajonCode}`}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!entry && <Badge tone="neutral">Pendiente</Badge>}
                      {isWaiting && <Badge tone="warning">Esperando cajón</Badge>}
                      {entry?.condition === 'extraviado' && <Badge tone="danger">Extraviado</Badge>}
                      {entry?.condition === 'consumido' && <Badge tone="warning">Consumido</Badge>}
                      {entry?.condition === 'mantencion' && <Badge tone="maintenance">A mantención</Badge>}
                      {entry?.cajon && (
                        <Badge tone={entry.condition === 'dañado' ? 'maintenance' : 'available'}>
                          <span className="font-code">{entry.cajon.code}</span>
                        </Badge>
                      )}
                      {target.kind === 'unit' && entry?.condition !== 'mantencion' && entry?.condition !== 'extraviado' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => sendToMaintenance(target)}
                          aria-label={`Enviar ${target.code} a mantención`}
                        >
                          <Wrench aria-hidden="true" className="h-3.5 w-3.5" />
                          Enviar a mantención
                        </Button>
                      )}
                      {target.kind === 'supply' && entry && entry.condition !== 'extraviado' && entry.condition !== 'consumido' && (
                        <Button
                          size="sm"
                          variant={entry.condition === 'dañado' ? 'danger' : 'outline'}
                          aria-pressed={entry.condition === 'dañado'}
                          onClick={() => updateEntry(target.key, { condition: entry.condition === 'dañado' ? 'bueno' : 'dañado' })}
                        >
                          <Wrench aria-hidden="true" className="h-3.5 w-3.5" />
                          Dañado
                        </Button>
                      )}
                      {!entry && target.kind === 'supply' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => markWithoutCajon(target, 'consumido')}
                          aria-label={`Marcar ${target.code || target.name} como consumido`}
                        >
                          <PackageMinus aria-hidden="true" className="h-3.5 w-3.5" />
                          Consumido
                        </Button>
                      )}
                      {!entry && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => markWithoutCajon(target, 'extraviado')}
                          aria-label={`Marcar ${target.code || target.name} como extraviado`}
                        >
                          <PackageX aria-hidden="true" className="h-3.5 w-3.5" />
                          Extraviado
                        </Button>
                      )}
                      {entry && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => removeEntry(target.key)}
                          aria-label={`Deshacer ${target.code || target.name}`}
                          title="Deshacer"
                        >
                          <Undo2 aria-hidden="true" className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                  {target.kind === 'supply' && entry?.condition === 'consumido' && target.quantity > 1 && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <label htmlFor={`consumed-${target.key}`} className="text-zinc-500 dark:text-zinc-400">
                        Consumidos
                      </label>
                      <select
                        id={`consumed-${target.key}`}
                        value={consumedOf(entry)}
                        onChange={(e) => updateEntry(target.key, { consumed: Number(e.target.value) })}
                        className={cn(FILTER_CONTROL_CLASS, 'w-20 font-mono')}
                      >
                        {Array.from({ length: target.quantity }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                      <span className="text-zinc-500 dark:text-zinc-400">de {target.quantity}</span>
                      {consumedOf(entry) < target.quantity && (
                        <span className={entry.cajon ? 'text-zinc-500 dark:text-zinc-400' : 'text-warn'}>
                          Vuelven {target.quantity - consumedOf(entry)} al pañol{entry.cajon ? '.' : ': escanea su cajón.'}
                        </span>
                      )}
                    </div>
                  )}
                  {target.kind === 'unit' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      {report ? (
                        <>
                          <span role="note" className="flex items-center gap-1.5 text-warn">
                            <FileWarning aria-hidden="true" className="h-3.5 w-3.5" />
                            Tiene el informe de novedades <span className="font-code">{report.code}</span> abierto.
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setViewReportId(report.id)}
                            aria-label={`Ver informe de novedades ${report.code}`}
                          >
                            <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                            Ver informe
                          </Button>
                        </>
                      ) : (
                        <>
                          <span className="text-zinc-500 dark:text-zinc-400">Sin informe de novedades.</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openReportForm(target)}
                            aria-label={`Registrar informe de novedades de ${target.code}`}
                          >
                            <FilePlus2 aria-hidden="true" className="h-3.5 w-3.5" />
                            Registrar informe
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                  {(entry?.condition === 'dañado' || entry?.condition === 'mantencion') && (
                    <input
                      type="text"
                      value={entry.notes}
                      aria-label={`Detalle del daño de ${target.code || target.name}`}
                      onChange={(e) => updateEntry(target.key, { notes: e.target.value })}
                      placeholder="Detalle del daño (ej. cable cortado, lente rayado)…"
                      className={cn(FORM_CONTROL_CLASS, 'border-danger dark:border-danger')}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div>
        <label htmlFor="checkin-notes" className={FIELD_LABEL_CLASS}>
          Observaciones generales de recepción
        </label>
        <textarea
          id="checkin-notes"
          rows={2}
          value={generalNotes}
          onChange={(e) => setGeneralNotes(e.target.value)}
          placeholder="Comentarios adicionales opcionales…"
          className={cn(FORM_CONTROL_BASE_CLASS, 'mt-1 py-2')}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
        <span className="text-[13px] text-zinc-500 dark:text-zinc-400">
          {pendingCajon.length > 0
            ? `Falta escanear el cajón de ${pendingCajon.length} ítem(s).`
            : entries.length < targets.length && entries.length > 0
              ? 'Lo no escaneado queda pendiente (devolución parcial).'
              : ''}
        </span>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={checkin.isPending}>
            Cancelar
          </Button>
          <Button size="sm" onClick={() => void submit()} disabled={!canSubmit}>
            {checkin.isPending ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <CheckCircle2 aria-hidden="true" className="h-4 w-4" />}
            Registrar devolución ({entries.length})
          </Button>
        </div>
      </div>

      {/* Montado solo al abrir: sus consultas no corren mientras no se usa. */}
      {reportPrefill && (
        <NewIncidentDialog
          open
          includePanol
          prefill={reportPrefill}
          onClose={() => setReportPrefill(null)}
          onCreated={(code, id) => {
            const unitCode = reportPrefill.equipment_code;
            if (code && unitCode) setCreatedReports((prev) => ({ ...prev, [unitCode]: { id, code } }));
          }}
        />
      )}
      <IncidentDetailSheet reportId={viewReportId} onClose={() => setViewReportId(null)} />
    </div>
  );
}
