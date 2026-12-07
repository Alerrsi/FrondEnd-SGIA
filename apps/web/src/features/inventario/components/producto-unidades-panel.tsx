import { useState } from 'react';
import {
  fetchEquipmentUnitLabel,
  fetchEquipmentUnitMaintenanceSheet,
  fetchEquipmentUnitTechnicalSheet,
  useActiveMaintenance,
  useDeleteEquipmentUnit,
  useProductUnits,
  useUpdateEquipmentUnitStatus,
} from '@sgia/api-client';
import type { EquipmentUnit, EquipmentUnitStatus, Producto } from '@sgia/types';
import { Barcode, Boxes, ClipboardList, FileText, FolderOpen, History, Loader2, Plus, Printer, Tag, Trash2, Wrench } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useOptionalAuth } from '@/features/auth/context/auth-context';
import { downloadBlob, printBlob } from '@/features/equipos/utils/download';
import { HistoricalMaintenanceDialog } from '@/features/mantenciones/components/historical-maintenance-dialog';
import { MaintenanceChecklistSheet } from '@/features/mantenciones/components/maintenance-checklist-sheet';
import { OpenMaintenanceDialog } from '@/features/mantenciones/components/open-maintenance-dialog';
import { StartMaintenanceButton } from '@/features/mantenciones/components/start-maintenance-button';
import { UnitDocumentsDialog } from '@/features/mantenciones/components/unit-documents-dialog';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';

import { AgregarUnidadesDialog } from './agregar-unidades-dialog';
import { MaquetaEquiposDialog } from './maqueta-equipos-dialog';
import { UnidadBarcodeDialog } from './unidad-barcode-dialog';
import { UnidadCodigoActivoDialog } from './unidad-codigo-activo-dialog';
import { UNIT_STATUS_LABELS, UnidadStatusBadge } from './unidad-status-badge';
import { CODE_CHIP_CLASS, STATE_TEXT_CLASS, TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { SkeletonList } from '@/components/ui/skeleton-list';
import { ROW_CLASS, STICKY_COL_CLASS, TD_COMPACT_CLASS, TH_CLASS } from '@/components/ui/table-styles';

const STATUS_FILTERS: Array<EquipmentUnitStatus | ''> = [
  '',
  'disponible',
  'prestado',
  'en_reparacion',
  'dado_de_baja',
  'en_maqueta',
];

/** Transiciones manuales permitidas: `prestado` solo lo cambian los préstamos; `dado_de_baja` es final. */
function allowedStatuses(unit: EquipmentUnit): EquipmentUnitStatus[] {
  switch (unit.status) {
    case 'disponible':
      return ['en_reparacion', 'dado_de_baja'];
    case 'en_reparacion':
      return ['disponible', 'dado_de_baja'];
    case 'prestado':
      return ['dado_de_baja'];
    default:
      return [];
  }
}

const controlClasses =
  'h-7 rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-zinc-400 dark:focus:ring-zinc-600';

/**
 * Con una mantención `en_curso` el backend rechaza `PATCH /equipment-units/{id}/status` (422): en ese
 * caso no se ofrece el selector y se enlaza a la mantención, que es quien cambia el estado.
 */
function UnitStatusControl({
  unit,
  disabled,
  onChange,
  onOpenMaintenance,
}: {
  unit: EquipmentUnit;
  disabled: boolean;
  onChange: (next: EquipmentUnitStatus) => void;
  onOpenMaintenance: (recordId: number) => void;
}) {
  const options = allowedStatuses(unit);
  const { data: active, isLoading } = useActiveMaintenance(unit.id, unit.status === 'en_reparacion');

  if (active) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onOpenMaintenance(active.id)}
      >
        <Wrench aria-hidden="true" className="h-3 w-3" />
        En mantención
      </Button>
    );
  }
  if (options.length === 0) return null;
  return (
    <select
      aria-label={`Cambiar estado de ${unit.code}`}
      className={controlClasses}
      value=""
      disabled={disabled || isLoading}
      onChange={(e) => e.target.value && onChange(e.target.value as EquipmentUnitStatus)}
    >
      <option value="">Estado…</option>
      {options.map((s) => (
        <option key={s} value={s}>
          {UNIT_STATUS_LABELS[s]}
        </option>
      ))}
    </select>
  );
}

export function ProductoUnidadesPanel({
  producto,
  canWrite = true,
  canDelete = true,
  canMaintain = true,
}: {
  producto: Producto;
  canWrite?: boolean;
  canDelete?: boolean;
  /** Mantenciones y documentos: escritura solo PAN-01. */
  canMaintain?: boolean;
}) {
  const [maintenanceUnit, setMaintenanceUnit] = useState<EquipmentUnit | null>(null);
  const [docsUnit, setDocsUnit] = useState<EquipmentUnit | null>(null);
  const [historyUnit, setHistoryUnit] = useState<EquipmentUnit | null>(null);
  const [recordId, setRecordId] = useState<number | null>(null);
  const [status, setStatus] = useState<EquipmentUnitStatus | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [barcodeUnit, setBarcodeUnit] = useState<EquipmentUnit | null>(null);
  const [assetCodeUnit, setAssetCodeUnit] = useState<EquipmentUnit | null>(null);
  const [deleteUnit, setDeleteUnit] = useState<EquipmentUnit | null>(null);
  const [scaleModelUnit, setScaleModelUnit] = useState<EquipmentUnit | null>(null);
  const isScaleModel = producto.type === 'maqueta';
  const role = useOptionalAuth()?.user?.rol;
  const canPrintLabel = role === undefined || role === 'DIR-01' || role === 'PAN-01';
  const [sheetLoadingId, setSheetLoadingId] = useState<number | null>(null);

  const { data, isLoading, isError, error } = useProductUnits(producto.id, {
    status: status || undefined,
    search: search.trim() || undefined,
    page,
    per_page: 10,
  });
  const updateStatus = useUpdateEquipmentUnitStatus();
  const removeUnit = useDeleteEquipmentUnit();

  const units = data?.data ?? [];
  const meta = data?.meta;

  const handleStatusChange = async (unit: EquipmentUnit, next: EquipmentUnitStatus) => {
    try {
      await updateStatus.mutateAsync({ id: unit.id, status: next });
      toast.success(`${unit.code}: ${UNIT_STATUS_LABELS[next]}`);
    } catch (e) {
      toast.error(apiErrorToMessage(e));
    }
  };

  const handleSheet = async (unit: EquipmentUnit, kind: 'life' | 'maintenance' = 'life') => {
    setSheetLoadingId(unit.id);
    try {
      if (kind === 'maintenance') {
        downloadBlob(await fetchEquipmentUnitMaintenanceSheet(unit.id), `ficha-tecnica-${unit.code}.pdf`);
        return;
      }
      const blob = await fetchEquipmentUnitTechnicalSheet(unit.id);
      downloadBlob(blob, `hoja-de-vida-${unit.code}.pdf`);
    } catch (e) {
      toast.error(apiErrorToMessage(e));
    } finally {
      setSheetLoadingId(null);
    }
  };

  const handleLabel = async (unit: EquipmentUnit) => {
    setSheetLoadingId(unit.id);
    try {
      printBlob(await fetchEquipmentUnitLabel(unit.id));
    } catch (e) {
      toast.error(apiErrorToMessage(e));
    } finally {
      setSheetLoadingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteUnit) return;
    try {
      await removeUnit.mutateAsync(deleteUnit.id);
      toast.success(`Unidad ${deleteUnit.code} eliminada`);
    } catch (e) {
      toast.error(apiErrorToMessage(e));
    } finally {
      setDeleteUnit(null);
    }
  };

  return (
    <section
      aria-label="Unidades del producto"
      className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
    >
      <div className="flex flex-col gap-2 border-b border-zinc-200 p-2.5 dark:border-zinc-800 sm:flex-row sm:flex-wrap sm:items-center">
        <span className="text-[13px] font-medium text-zinc-600 dark:text-zinc-400">
          Unidades{meta ? ` · ${meta.total}` : ''}
        </span>
        <input
          type="search"
          placeholder="Código, serie o activo…"
          aria-label="Buscar unidad"
          className={`${controlClasses} w-full sm:ml-auto sm:w-40`}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="Filtrar por estado"
          className={controlClasses}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as EquipmentUnitStatus | '');
            setPage(1);
          }}
        >
          {STATUS_FILTERS.map((s) => (
            <option key={s || 'all'} value={s}>
              {s ? UNIT_STATUS_LABELS[s] : 'Todos los estados'}
            </option>
          ))}
        </select>
        {canWrite && (
          <Button
            type="button"
            size="sm"
            onClick={() => setAddOpen(true)}
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Agregar unidades
          </Button>
        )}
      </div>

      {isLoading ? (
        <SkeletonList label="Cargando unidades…" rows={4} columns={4} />
      ) : isError ? (
        <p role="alert" className="p-4 text-[13px] text-danger">
          {apiErrorToMessage(error)}
        </p>
      ) : units.length === 0 ? (
        <p className={`p-6 ${STATE_TEXT_CLASS}`}>
          Sin unidades registradas para este filtro.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className={TABLE_HEAD_CLASS}>
              <tr>
                <th className={`${TH_CLASS} ${STICKY_COL_CLASS} max-md:bg-zinc-50`}>Código</th>
                <th className={TH_CLASS}>Serie</th>
                <th className={TH_CLASS}>Código de activo</th>
                <th className={TH_CLASS}>Cajón</th>
                <th className={TH_CLASS}>Estado</th>
                <th className={`${TH_CLASS} text-right`}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {units.map((unit) => {
                return (
                  <tr key={unit.id} className={ROW_CLASS}>
                    <td className={`${TD_COMPACT_CLASS} ${STICKY_COL_CLASS}`}>
                      <span className={CODE_CHIP_CLASS}>
                        {unit.code}
                      </span>
                    </td>
                    <td className={`${TD_COMPACT_CLASS} font-code text-xs`}>
                      {unit.serial_number || '—'}
                    </td>
                    <td className={`${TD_COMPACT_CLASS} font-code text-xs`}>
                      {unit.codigo_activo || '—'}
                    </td>
                    <td className={`${TD_COMPACT_CLASS} font-code text-xs`}>
                      {unit.cajon?.codigo ?? '—'}
                    </td>
                    <td className={TD_COMPACT_CLASS}>
                      <div className="flex flex-col gap-0.5">
                        <UnidadStatusBadge status={unit.status} />
                        {unit.active_loan?.code && (
                          <span className="font-code text-xs text-zinc-500 dark:text-zinc-400">
                            {unit.active_loan.code}
                          </span>
                        )}
                        {unit.parent_unit && (
                          <span className="font-code text-xs text-zinc-500 dark:text-zinc-400">
                            {unit.parent_unit.code}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className={TD_COMPACT_CLASS}>
                      <div className="flex items-center justify-end gap-1">
                        {canWrite && (
                          <UnitStatusControl
                            unit={unit}
                            disabled={updateStatus.isPending}
                            onChange={(next) => handleStatusChange(unit, next)}
                            onOpenMaintenance={setRecordId}
                          />
                        )}
                        {isScaleModel && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Equipos e insumos de ${unit.code}`}
                            title="Equipos e insumos de la maqueta"
                            onClick={() => setScaleModelUnit(unit)}
                          >
                            <Boxes aria-hidden="true" className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {canMaintain && (
                          <StartMaintenanceButton unit={unit} onStart={() => setMaintenanceUnit(unit)} />
                        )}
                        {canMaintain && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Registrar mantención realizada de ${unit.code}`}
                            title="Registrar mantención realizada"
                            onClick={() => setHistoryUnit(unit)}
                          >
                            <History aria-hidden="true" className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {canWrite && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Código de activo de ${unit.code}`}
                            title="Código de activo"
                            onClick={() => setAssetCodeUnit(unit)}
                          >
                            <Tag aria-hidden="true" className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Documentos de ${unit.code}`}
                          title="Documentos de mantenimiento"
                          onClick={() => setDocsUnit(unit)}
                        >
                          <FolderOpen aria-hidden="true" className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Ver código de ${unit.code}`}
                          title="Código de barras"
                          onClick={() => setBarcodeUnit(unit)}
                        >
                          <Barcode aria-hidden="true" className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Hoja de vida de ${unit.code}`}
                          title="Hoja de vida (PDF)"
                          disabled={sheetLoadingId === unit.id}
                          onClick={() => handleSheet(unit)}
                        >
                          {sheetLoadingId === unit.id ? (
                            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                          ) : (
                            <FileText aria-hidden="true" className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Ficha técnica de ${unit.code}`}
                          title="Ficha técnica (PDF)"
                          disabled={sheetLoadingId === unit.id}
                          onClick={() => handleSheet(unit, 'maintenance')}
                        >
                          <ClipboardList aria-hidden="true" className="h-3.5 w-3.5" />
                        </Button>
                        {canPrintLabel && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Imprimir etiqueta de ${unit.code}`}
                            title="Imprimir etiqueta"
                            disabled={sheetLoadingId === unit.id}
                            onClick={() => handleLabel(unit)}
                          >
                            <Printer aria-hidden="true" className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Eliminar ${unit.code}`}
                            title="Eliminar unidad"
                            onClick={() => setDeleteUnit(unit)}
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5 text-danger" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {meta && meta.lastPage > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 p-2 text-[13px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <span>
            Página {meta.currentPage} de {meta.lastPage}
          </span>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Anterior
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= meta.lastPage}
              onClick={() => setPage((p) => p + 1)}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}

      <AgregarUnidadesDialog open={addOpen} onClose={() => setAddOpen(false)} producto={producto} />
      <UnidadBarcodeDialog unit={barcodeUnit} onClose={() => setBarcodeUnit(null)} />
      <UnidadCodigoActivoDialog unit={assetCodeUnit} onClose={() => setAssetCodeUnit(null)} />
      {scaleModelUnit && (
        <MaquetaEquiposDialog unit={scaleModelUnit} canWrite={canWrite} onClose={() => setScaleModelUnit(null)} />
      )}
      <OpenMaintenanceDialog
        unit={maintenanceUnit}
        onClose={() => setMaintenanceUnit(null)}
        onOpened={setRecordId}
      />
      <UnitDocumentsDialog unit={docsUnit} canWrite={canMaintain} onClose={() => setDocsUnit(null)} />
      <HistoricalMaintenanceDialog unit={historyUnit} onClose={() => setHistoryUnit(null)} />
      <MaintenanceChecklistSheet recordId={recordId} onClose={() => setRecordId(null)} />
      <ConfirmDialog
        open={deleteUnit !== null}
        title="Eliminar unidad"
        description={`Se eliminará la unidad ${deleteUnit?.code ?? ''}. No se puede si está prestada o tiene historial.`}
        confirmLabel="Eliminar"
        variant="danger"
        loading={removeUnit.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteUnit(null)}
      />
    </section>
  );
}
