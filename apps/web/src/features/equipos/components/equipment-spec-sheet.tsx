import { useState } from 'react';
import {
  Clock,
  Cpu,
  Download,
  Edit,
  ExternalLink,
  FileText,
  FileCheck2,
  HardDrive,
  Layers,
  MapPin,
  Wrench,
  Loader2,
} from 'lucide-react';
import type { Equipo, EquipmentStatus } from '@sgia/types';
import {
  useDownloadEquipmentReports,
  useDownloadTechnicalSheet,
} from '@sgia/api-client';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Badge, type Tone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from '@/lib/toast';
import { calculateEquipmentLifeCycle } from '../utils/lifecycle';
import { downloadBlob } from '../utils/download';
import { SectionLabel } from '@/components/ui/section-label';
import { CODE_CHIP_CLASS, STATE_TEXT_CLASS } from '@/components/ui/typography';
import { ProductPhoto } from '@/features/inventario/components/product-photo';

interface EquipmentSpecSheetProps {
  open: boolean;
  onClose: () => void;
  equipo: Equipo | null;
  canEdit?: boolean;
  onOpenEdit?: (equipo: Equipo) => void;
}

export function EquipmentSpecSheet({
  open,
  onClose,
  equipo,
  canEdit = false,
  onOpenEdit,
}: EquipmentSpecSheetProps) {
  const [downloadingSheet, setDownloadingSheet] = useState(false);
  const [downloadingReports, setDownloadingReports] = useState(false);

  const downloadSheetMutation = useDownloadTechnicalSheet();
  const downloadReportsMutation = useDownloadEquipmentReports();

  if (!equipo) return null;

  const rawStatus = (equipo.estado ?? equipo.status ?? 'operativo') as EquipmentStatus;
  const statusToneMap: Record<EquipmentStatus, Tone> = {
    operativo: 'available',
    en_mantencion: 'maintenance',
    critico: 'critical',
    baja: 'retired',
    en_prestamo: 'loaned',
  };
  const statusLabelMap: Record<EquipmentStatus, string> = {
    operativo: 'Operativo',
    en_mantencion: 'En mantención',
    critico: 'Falla crítica',
    baja: 'Dado de Baja',
    en_prestamo: 'En préstamo',
  };

  const pDate = equipo.purchase_date ?? equipo.specs?.purchase_date;
  const lYears = equipo.lifespan_years ?? equipo.specs?.lifespan_years;
  const manualUrl = equipo.user_manual_url ?? equipo.specs?.user_manual_url;

  const lifeCycle = calculateEquipmentLifeCycle(pDate, lYears);
  const specs = equipo.specs?.specifications ?? {};
  const specEntries = Object.entries(specs);

  const handleDownloadSheet = async () => {
    try {
      setDownloadingSheet(true);
      const blob = await downloadSheetMutation.mutateAsync(equipo.id);
      const filename = `ficha-tecnica-${equipo.codigo || `eq-${equipo.id}`}.pdf`;
      downloadBlob(blob, filename);
      toast.success('Ficha técnica descargada correctamente');
    } catch {
      toast.error('Error al generar la ficha técnica en PDF');
    } finally {
      setDownloadingSheet(false);
    }
  };

  const handleDownloadReports = async () => {
    try {
      setDownloadingReports(true);
      const blob = await downloadReportsMutation.mutateAsync(equipo.id);
      const filename = `hoja-vida-mantenciones-${equipo.codigo || `eq-${equipo.id}`}.pdf`;
      downloadBlob(blob, filename);
      toast.success('Historial y hoja de vida descargados correctamente');
    } catch {
      toast.error('Error al descargar el informe de mantenciones en PDF');
    } finally {
      setDownloadingReports(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent
        side="right"
        className="max-w-xl w-full flex flex-col gap-6"
      >
        {/* Cabecera Técnica del Drawer */}
        <SheetHeader className="border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div className="flex items-center justify-between gap-2">
            <span className={CODE_CHIP_CLASS}>
              {equipo.codigo || equipo.sku || `ID: ${equipo.id}`}
            </span>
            <Badge tone={statusToneMap[rawStatus] || 'neutral'} dot>
              {statusLabelMap[rawStatus] || rawStatus}
            </Badge>
          </div>

          <SheetTitle className="mt-2">
            {equipo.nombre}
          </SheetTitle>

          <SheetDescription className="mt-1 flex flex-wrap items-center gap-3 text-[13px] text-zinc-500 dark:text-zinc-400">
            {(equipo.marca || equipo.modelo) && (
              <span className="flex items-center gap-1">
                <HardDrive aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
                <span>
                  {[equipo.marca, equipo.modelo].filter(Boolean).join(' · ')}
                </span>
              </span>
            )}
            {equipo.categoria && (
              <span className="flex items-center gap-1">
                <Layers aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
                <span>{equipo.categoria}</span>
              </span>
            )}
            {equipo.ubicacion && (
              <span className="flex items-center gap-1 font-mono text-zinc-600 dark:text-zinc-300">
                <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
                <span>{equipo.ubicacion}</span>
              </span>
            )}
          </SheetDescription>
        </SheetHeader>

        <ProductPhoto
          key={equipo.id}
          productId={equipo.id}
          name={equipo.nombre}
          hasPhoto={Boolean(equipo.has_photo)}
          // Solo verla: se sube desde Inventario (alta, edición o detalle del producto).
          canEdit={false}
        />

        {/* Acciones Rápidas de Descarga y Edición */}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadSheet}
            disabled={downloadingSheet}
            aria-label="Descargar ficha técnica PDF"
          >
            {downloadingSheet ? (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            ) : (
              <Download aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            <span>Ficha técnica (PDF)</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadReports}
            disabled={downloadingReports}
            aria-label="Descargar hoja de vida mantenciones PDF"
          >
            {downloadingReports ? (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            ) : (
              <FileCheck2 aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            <span>Hoja de vida (PDF)</span>
          </Button>

          {canEdit && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => onOpenEdit?.(equipo)}
              aria-label="Editar especificaciones"
            >
              <Edit aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Editar</span>
            </Button>
          )}
        </div>

        {/* Sección: Ciclo de Vida y Obsolescencia */}
        <div className="flex flex-col gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="flex items-center justify-between">
            <SectionLabel as="h4" icon={Clock}><span>Ciclo de vida y vida útil estimada</span></SectionLabel>
            <Badge tone={lifeCycle.statusTone} dot>
              {lifeCycle.statusLabel}
            </Badge>
          </div>

          {/* Barra de progreso de ciclo de vida */}
          <div className="flex flex-col gap-1.5 pt-1">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-zinc-500 dark:text-zinc-400">Desgaste operativo</span>
              <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
                {lifeCycle.percentUsed}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  lifeCycle.percentUsed >= 90
                    ? 'bg-danger'
                    : lifeCycle.percentUsed >= 70
                      ? 'bg-warn'
                      : 'bg-ok'
                }`}
                style={{ width: `${lifeCycle.percentUsed}%` }}
              />
            </div>
          </div>

          {/* Desglose de Parámetros de Ciclo de Vida */}
          <div className="grid grid-cols-1 gap-2 border-t border-zinc-200 pt-2 text-[13px] dark:border-zinc-800 min-[400px]:grid-cols-2 sm:grid-cols-4">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Adquisición</span>
              <span className="font-mono text-zinc-800 dark:text-zinc-200 mt-0.5">
                {lifeCycle.purchaseDateFormatted}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Vida proyectada</span>
              <span className="font-mono text-zinc-800 dark:text-zinc-200 mt-0.5">
                {lifeCycle.lifespanYears} años
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Antigüedad</span>
              <span className="font-mono text-zinc-800 dark:text-zinc-200 mt-0.5">
                {lifeCycle.ageYears} años
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Restante</span>
              <span
                className={`font-mono font-medium mt-0.5 ${
                  lifeCycle.isCritical
                    ? 'text-danger'
                    : 'text-zinc-800 dark:text-zinc-200'
                }`}
              >
                {lifeCycle.remainingYears} años
              </span>
            </div>
          </div>
        </div>

        {/* Sección: Manual Oficial de Usuario en AWS S3 */}
        <div className="flex flex-col gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <SectionLabel as="h4" icon={FileText}><span>Manual oficial de usuario (S3 / Cloud)</span></SectionLabel>

          {manualUrl ? (
            <div className="flex items-center justify-between gap-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-2.5 mt-1">
              <div className="flex items-center gap-2 overflow-hidden">
                <FileText aria-hidden="true" className="h-4 w-4 shrink-0 text-zinc-400" />
                <span className="font-mono text-xs text-zinc-700 dark:text-zinc-300 truncate">
                  {manualUrl}
                </span>
              </div>
              <a
                href={manualUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-accent hover:underline"
              >
                <span>Abrir PDF</span>
                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-[13px] text-zinc-500 dark:text-zinc-400">
              <span>Manual de usuario no vinculado en almacenamiento en la nube.</span>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onOpenEdit?.(equipo)}
                  className="cursor-pointer font-medium text-accent hover:underline"
                >
                  Vincular URL
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sección: Especificaciones técnicas detalladas */}
        <div className="flex flex-col gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <div className="flex items-center justify-between">
            <SectionLabel as="h4" icon={Cpu}><span>Especificaciones técnicas</span></SectionLabel>
            {canEdit && (
              <button
                type="button"
                onClick={() => onOpenEdit?.(equipo)}
                className="flex cursor-pointer items-center gap-1 text-[13px] text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                <Edit aria-hidden="true" className="h-3 w-3" />
                <span>Editar</span>
              </button>
            )}
          </div>

          {specEntries.length === 0 ? (
            <div className={`py-4 ${STATE_TEXT_CLASS}`}>
              No se han registrado parámetros de hardware para este equipo.
            </div>
          ) : (
            <div className="rounded-md border border-zinc-200 dark:border-zinc-800 overflow-hidden divide-y divide-zinc-200 dark:divide-zinc-800 mt-1">
              {specEntries.map(([key, val]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-4 px-3 py-2 text-[13px]"
                >
                  <span className="font-medium text-zinc-600 dark:text-zinc-400">
                    {key}
                  </span>
                  <span className="text-right font-mono font-medium text-zinc-900 dark:text-zinc-100">
                    {String(val)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sección: Historial de Mantenciones y Hoja de Vida */}
        <div className="flex flex-col gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
          <SectionLabel as="h4" icon={Wrench}><span>Historial de mantenciones e intervenciones</span></SectionLabel>

          {equipo.maintenances && equipo.maintenances.length > 0 ? (
            <div className="flex flex-col gap-2 mt-1 divide-y divide-zinc-200 dark:divide-zinc-800">
              {equipo.maintenances.map((m) => (
                <div key={m.id} className="flex flex-col gap-1 pt-2 text-[13px] first:pt-0">
                  <div className="flex items-center justify-between">
                    <span className="font-medium capitalize text-zinc-800 dark:text-zinc-200">
                      {m.type} · {m.technician}
                    </span>
                    <span className="font-mono text-zinc-500 dark:text-zinc-400">{m.date}</span>
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-400">{m.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className={`py-3 ${STATE_TEXT_CLASS}`}>
              No hay registros de mantenciones o calibraciones pendientes.
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
