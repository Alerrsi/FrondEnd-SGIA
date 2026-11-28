import { fetchProductLabel, useProductBarcode } from '@sgia/api-client';
import type { Producto } from '@sgia/types';
import {
  AlertTriangle,
  ArrowRightLeft,
  Barcode,
  Calendar,
  Check,
  Copy,
  Loader2,
  MapPin,
  Pencil,
  Printer,
} from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { printBlob } from '@/features/equipos/utils/download';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';

import { useOptionalAuth } from '@/features/auth/context/auth-context';
import { ProductoUnidadesPanel } from './producto-unidades-panel';
import { ProductPhoto } from './product-photo';

export interface ProductoDetailDialogProps {
  open: boolean;
  onClose: () => void;
  producto: Producto | null;
  onEdit?: (producto: Producto) => void;
  onReubicar?: (producto: Producto) => void;
}

/** El código se escribe en el HTML de la ventana de impresión: se escapa (auditoría de seguridad, XSS). */
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

export function ProductoDetailDialog({
  open,
  onClose,
  producto,
  onEdit,
  onReubicar,
}: ProductoDetailDialogProps) {
  const [copied, setCopied] = useState(false);
  // Mantenciones y documentos: escritura solo PAN-01 (sin sesión, p. ej. en tests, se permite).
  const role = useOptionalAuth()?.user?.rol;
  const canMaintain = role === undefined || role === 'PAN-01';
  const canPrintServerLabel =
    producto?.type === 'insumo' &&
    (role === undefined || role === 'DIR-01' || role === 'PAN-01');
  const { data: barcodeData, isLoading: isBarcodeLoading } = useProductBarcode(
    open && producto ? producto.id : undefined,
  );

  if (!producto) return null;

  const barcode = producto.codigoBarras || producto.barcode || 'SIN-CODIGO';

  const handleCopyBarcode = () => {
    if (barcode && barcode !== 'SIN-CODIGO') {
      navigator.clipboard.writeText(barcode);
      setCopied(true);
      toast.success(`Código ${barcode} copiado al portapapeles`);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleServerLabel = async () => {
    try {
      printBlob(await fetchProductLabel(producto.id));
    } catch (e) {
      toast.error(apiErrorToMessage(e));
    }
  };

  const handlePrintLabel = () => {
    const svgContent = barcodeData?.svg || '';
    const printWindow = window.open('', '_blank', 'width=450,height=350');
    if (printWindow && printWindow.document) {
      try {
        printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${escapeHtml(barcode)}</title>
          <style>
            @page { size: 50mm 30mm; margin: 0; }
            html, body { width: 50mm; height: 30mm; margin: 0; padding: 0; overflow: hidden; background: #fff; color: #000; }
            body { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
            .barcode-svg svg { width: 44mm; height: 18mm; }
            .code-text { font-family: monospace; font-size: 10pt; font-weight: bold; letter-spacing: 1px; margin-top: 1mm; }
          </style>
        </head>
        <body>
          <div class="barcode-svg">${svgContent}</div>
          <div class="code-text">${escapeHtml(barcode)}</div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
        `);
        printWindow.document.close();
      } catch {
        // fallback
      }
    }
  };

  const isCritical = producto.stock <= (producto.stockCritico ?? producto.stock_minimo ?? 0);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Ficha técnica de inventario"
      description={`Especificaciones técnicas de hardware y código óptico · ID #${producto.id}`}
      size="xl"
    >
      <div className="flex flex-col gap-4 text-zinc-900 dark:text-zinc-100">
        {open && (
          <ProductPhoto
            key={producto.id}
            productId={Number(producto.id)}
            name={producto.nombre}
            hasPhoto={Boolean(producto.has_photo)}
            canEdit={role === 'DIR-01' || role === 'PAN-01'}
          />
        )}

        {/* Cabecera del producto */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-3.5">
          <div className="space-y-1">
            <h2 className="text-base font-medium leading-snug">
              {producto.nombre}
            </h2>
            {producto.description ? (
              <p className="max-w-md text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">{producto.description}</p>
            ) : (
              <p className="text-[13px] text-zinc-500 dark:text-zinc-400">Sin descripción complementaria</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {producto.categoria && <Badge>{producto.categoria}</Badge>}
            {producto.area && <Badge>{producto.area}</Badge>}
            {producto.activo ? (
              <Badge tone="available">Activo</Badge>
            ) : (
              <Badge tone="retired">Inactivo</Badge>
            )}
          </div>
        </div>

        {producto.codigo_activo && (
          <dl className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 text-[13px]">
            <dt className="text-zinc-500 dark:text-zinc-400">Código de activo</dt>
            <dd className="mt-0.5 font-code text-zinc-900 dark:text-zinc-100">
              {producto.codigo_activo}
            </dd>
          </dl>
        )}

        {/* Maestro de artículos de Oracle (opcional) */}
        {(producto.master_code || producto.oracle_category) && (
          <dl className="grid grid-cols-1 gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 text-[13px] sm:grid-cols-2">
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Código maestro (Oracle)</dt>
              <dd className="mt-0.5 font-code text-zinc-900 dark:text-zinc-100">
                {producto.master_code || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Descripción de categoría</dt>
              <dd className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">
                {producto.oracle_category?.name || '—'}
              </dd>
            </div>
          </dl>
        )}

        {/* Módulo de Identificación Óptica Code128 */}
        <div className="flex flex-col items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40 p-4">
          <div className="mb-2.5 flex items-center justify-between w-full">
            <span className="flex items-center gap-1.5 text-[13px] font-medium text-zinc-600 dark:text-zinc-400">
              <Barcode aria-hidden="true" className="h-4 w-4 text-zinc-500" />
              Rotulado Code128 de pañol
            </span>
            <button
              type="button"
              onClick={handleCopyBarcode}
              className="inline-flex cursor-pointer items-center gap-1 text-[13px] text-zinc-500 transition-colors duration-150 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
              title="Copiar código al portapapeles"
            >
              {copied ? <Check aria-hidden="true" className="h-3.5 w-3.5 text-ok" /> : <Copy aria-hidden="true" className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>

          {/* Tarjeta de alto contraste para lectura por pistola (fondo blanco puro) */}
          <div
            data-testid="barcode-container"
            className="flex min-h-[96px] w-full max-w-sm flex-col items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-700 bg-white p-3 text-black"
          >
            {isBarcodeLoading ? (
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-zinc-600" />
                <span>Generando código vectorial…</span>
              </div>
            ) : barcodeData?.svg ? (
              <div
                data-testid="barcode-svg"
                className="w-full flex justify-center [&>svg]:max-w-full [&>svg]:h-14"
                dangerouslySetInnerHTML={{ __html: barcodeData.svg }}
              />
            ) : (
              <div className="flex flex-col items-center gap-1 text-zinc-400">
                <Barcode aria-hidden="true" className="h-8 w-8 opacity-40" />
                <span className="text-xs">SVG no disponible</span>
              </div>
            )}
            <span className="mt-1 font-code text-xs text-black">
              {barcode}
            </span>
          </div>

          <p className="mt-2 text-center text-xs text-zinc-500 dark:text-zinc-400">
            Lectura continua soportada con escáner USB / Bluetooth en mesón.
          </p>
        </div>

        {/* Especificaciones técnicas y Parámetros Operativos */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Tarjeta de Stock */}
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5">
            <div className="flex items-center justify-between text-[13px] text-zinc-500 dark:text-zinc-400">
              <span>Control de inventario</span>
              <Badge tone={isCritical ? 'critical' : 'available'}>
                {isCritical ? 'Crítico' : 'Normal'}
              </Badge>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
                {producto.stock}
              </span>
              <span className="text-[13px] text-zinc-500 dark:text-zinc-400">unidades en pañol</span>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-zinc-200 pt-2 text-[13px] dark:border-zinc-800">
              <span className="text-zinc-500 dark:text-zinc-400">Umbral mínimo</span>
              <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200">
                {producto.stockCritico ?? producto.stock_minimo ?? 0} uds
              </span>
            </div>
            {isCritical && (
              <div className="mt-2.5 flex items-center gap-1.5 rounded-md bg-danger-bg px-2 py-1 text-xs font-medium text-danger">
                <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span>Nivel de stock bajo umbral crítico</span>
              </div>
            )}
          </div>

          {/* Tarjeta de Ubicación Física */}
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5">
            <div className="flex items-center justify-between text-[13px] text-zinc-500 dark:text-zinc-400">
              <span>Ubicación en pañol</span>
              <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="font-mono text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {producto.ubicacion?.sala || 'Sala sin asignar'}
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-zinc-200 pt-2 text-[13px] dark:border-zinc-800">
              <span className="text-zinc-500 dark:text-zinc-400">Gaveta / cajón</span>
              <span className="font-code text-xs text-zinc-800 dark:text-zinc-200">
                {producto.ubicacion?.cajon || 'Sin cajón'}
              </span>
            </div>
            {producto.ubicacion?.descripcion && (
              <p className="mt-2 line-clamp-2 text-[13px] text-zinc-500 dark:text-zinc-400">
                {producto.ubicacion.descripcion}
              </p>
            )}
          </div>
        </div>

        {/* Unidades individuales (equipo / maqueta) */}
        {(producto.type === 'equipo' || producto.type === 'maqueta') && (
          <ProductoUnidadesPanel producto={producto} canMaintain={canMaintain} />
        )}

        {/* Metadatos de Creación / Auditoría */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-2.5 text-[13px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <div className="flex items-center gap-1.5">
            <Calendar aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
            <span className="font-mono">
              Ingresado:{' '}
              {producto.createdAt
                ? new Date(producto.createdAt).toLocaleDateString('es-CL', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : '—'}
            </span>
          </div>
          <span>SGIA · Pañol TI</span>
        </div>

        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={canPrintServerLabel ? handleServerLabel : handlePrintLabel}
          >
            <Printer aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{canPrintServerLabel ? 'Imprimir etiqueta' : 'Imprimir etiqueta térmica'}</span>
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            <DialogCloseButton>Cerrar</DialogCloseButton>
            {onReubicar && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onReubicar(producto);
                }}
              >
                <ArrowRightLeft aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Reubicar</span>
              </Button>
            )}
            {onEdit && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onEdit(producto);
                }}
              >
                <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Editar producto</span>
              </Button>
            )}
          </div>
        </DialogFooter>
      </div>
    </Dialog>
  );
}
