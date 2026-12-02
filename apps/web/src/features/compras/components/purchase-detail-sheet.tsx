import { useState } from 'react';
import { FilePicker } from '@/components/ui/file-picker';
import {
  downloadPurchaseArrivalDocument,
  useBudget,
  useCancelPurchase,
  useScanPurchaseArrival,
  useUpdatePurchaseStatus,
} from '@sgia/api-client';
import { PurchaseStatus, type PurchaseOrder } from '@sgia/types';
import { Ban, Calendar, FileDown, Loader2, PackageCheck, ReceiptText, ScanLine, Truck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { PurchaseStatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { canDo } from '@/features/auth/types/roles';
import { useAuth } from '@/features/auth/context/auth-context';
import { formatCLP, formatDate } from '@/features/compras/lib/format';
import { BudgetFreeAmount } from '@/features/presupuestos/components/budget-free-amount';
import { careerLabel } from '@/features/presupuestos/lib/budget-label';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';
import { SectionLabel } from '@/components/ui/section-label';
import { TD_COMPACT_CLASS, TH_CLASS } from '@/components/ui/table-styles';
import { TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { FORM_CONTROL_CLASS } from '@/components/ui/form-control';

interface PurchaseDetailSheetProps {
  open: boolean;
  onClose: () => void;
  purchase: PurchaseOrder | null;
}

const inputClasses = FORM_CONTROL_CLASS;
const thCompact = TH_CLASS.replace('px-4 py-2.5', 'px-3 py-2');

export function PurchaseDetailSheet({ open, onClose, purchase }: PurchaseDetailSheetProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const updateStatus = useUpdatePurchaseStatus();
  const cancelPurchase = useCancelPurchase();
  const scanArrival = useScanPurchaseArrival();
  const { data: budget } = useBudget(purchase?.annual_budget_id ?? undefined);
  const [confirmReceive, setConfirmReceive] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [guideNumber, setGuideNumber] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [file, setFile] = useState<File | null>(null);

  if (!purchase) return null;

  const isManager = canDo(user?.rol, 'cancelPurchase');
  const isOpen =
    purchase.status === PurchaseStatus.PENDIENTE || purchase.status === PurchaseStatus.EN_CAMINO;
  const canShip = purchase.allowed_transitions?.includes(PurchaseStatus.EN_CAMINO) ?? false;
  const canReceive = purchase.allowed_transitions?.includes(PurchaseStatus.COMPLETA) ?? false;
  const canScan = isOpen;
  // Una OC de solicitud se cancela desde la solicitud: el backend responde 422 en `status`.
  const fromRequest = Boolean(purchase.purchase_request_id);
  const canCancel = isManager && isOpen && !fromRequest;
  // La factura se liga a una compra con reserva vigente (no cancelada); el backend valida el resto.
  const canRegisterInvoice =
    isManager &&
    purchase.status !== PurchaseStatus.CANCELADA &&
    Boolean(purchase.annual_budget_id) &&
    (purchase.reserved_amount ?? 0) > 0;
  const hasScanInput = Boolean(file || guideNumber.trim() || invoiceNumber.trim());

  const changeStatus = async (status: PurchaseStatus) => {
    try {
      await updateStatus.mutateAsync({ id: purchase.id, status });
      toast.success(
        status === PurchaseStatus.COMPLETA
          ? 'Llegada confirmada. Se notificó al pañolero para ubicar los productos.'
          : 'Orden marcada en camino.',
      );
      setConfirmReceive(false);
      onClose();
    } catch (error) {
      toast.error(apiErrorToMessage(error));
      setConfirmReceive(false);
    }
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasScanInput) return;
    try {
      await scanArrival.mutateAsync({
        id: purchase.id,
        payload: {
          document: file,
          guide_number: guideNumber.trim() || null,
          invoice_number: invoiceNumber.trim() || null,
        },
      });
      toast.success('Guía registrada. La orden quedó completa y se notificó al pañolero.');
      setFile(null);
      setGuideNumber('');
      setInvoiceNumber('');
      onClose();
    } catch (error) {
      toast.error(apiErrorToMessage(error));
    }
  };

  const handleCancel = async () => {
    try {
      await cancelPurchase.mutateAsync(purchase.id);
      toast.success(
        `Orden cancelada. Se liberaron ${formatCLP(purchase.reserved_amount)} del presupuesto.`,
      );
      setConfirmCancel(false);
      onClose();
    } catch (error) {
      toast.error(apiErrorToMessage(error));
      setConfirmCancel(false);
    }
  };

  const goToInvoice = () => {
    // OC de solicitud: se liga por su código (el backend valida que esté `con_oc`).
    const requestCode = purchase.purchase_request?.code;
    navigate(
      requestCode
        ? `/compras/facturas?solicitud=${encodeURIComponent(requestCode)}`
        : `/compras/facturas?compra=${purchase.id}&presupuesto=${purchase.annual_budget_id}`,
    );
  };

  const handleDownload = async () => {
    try {
      const blob = await downloadPurchaseArrivalDocument(purchase.id);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      toast.error(apiErrorToMessage(error));
    }
  };

  const code = purchase.code ?? `#${purchase.id}`;

  return (
    <>
      <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle className="flex flex-wrap items-center gap-2">
              Orden <span className="font-code">{code}</span>
            </SheetTitle>
            <SheetDescription>
              {purchase.supplier?.name ?? 'Proveedor sin nombre'}
              {purchase.quotation_id ? ` · Cotización #${purchase.quotation_id}` : ''}
            </SheetDescription>
            <Link
              to={`/compras/ordenes/${purchase.id}/trazabilidad`}
              className="w-fit rounded text-[13px] font-medium text-accent underline underline-offset-2 hover:no-underline"
            >
              Ver trazabilidad
            </Link>
          </SheetHeader>

          <div className="mt-4 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <PurchaseStatusBadge status={purchase.status} />
              <span className="inline-flex items-center gap-1 font-mono text-[13px] text-zinc-500 dark:text-zinc-400">
                <Calendar aria-hidden="true" className="h-3 w-3" />
                {formatDate(purchase.created_at)}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 text-[13px] min-[400px]:grid-cols-2">
              <div>
                <dt className="text-zinc-500">Recibida</dt>
                <dd className="font-mono">{formatDate(purchase.received_at)}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">N° guía</dt>
                <dd className="font-code text-xs">{purchase.guide_number ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">N° factura</dt>
                <dd className="font-code text-xs">{purchase.invoice_number ?? '—'}</dd>
              </div>
              <div className="border-t border-zinc-200 pt-2 dark:border-zinc-800 min-[400px]:col-span-2">
                <dt className="text-zinc-500">Presupuesto</dt>
                <dd>
                  {budget
                    ? `${careerLabel(budget)} · ${budget.year}`
                    : purchase.annual_budget_id
                      ? `#${purchase.annual_budget_id}`
                      : 'Sin presupuesto'}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Reservado</dt>
                <dd className="font-mono">{formatCLP(purchase.reserved_amount)}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Libre del presupuesto</dt>
                <dd className="font-mono">{budget ? <BudgetFreeAmount amount={budget.free_amount} /> : '—'}</dd>
              </div>
            </dl>

            <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="w-full">
                <thead className={TABLE_HEAD_CLASS}>
                  <tr>
                    <th className={thCompact}>Ítem</th>
                    <th className={`${thCompact} text-right`}>Cant.</th>
                    <th className={`${thCompact} text-right`}>P. unit.</th>
                    <th className={`${thCompact} text-right`}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {purchase.items.map((item, i) => (
                    <tr
                      key={item.id ?? i}
                      className="border-t border-zinc-200 dark:border-zinc-800"
                    >
                      <td className={`${TD_COMPACT_CLASS} text-zinc-800 dark:text-zinc-200`}>
                        {item.name ?? `Producto #${item.product_id}`}
                      </td>
                      <td className={`${TD_COMPACT_CLASS} text-right font-mono`}>{item.quantity}</td>
                      <td className={`${TD_COMPACT_CLASS} text-right font-mono whitespace-nowrap`}>
                        {formatCLP(item.unit_price)}
                      </td>
                      <td className={`${TD_COMPACT_CLASS} text-right font-mono whitespace-nowrap`}>
                        {formatCLP(item.subtotal ?? (item.unit_price ?? 0) * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-zinc-200 dark:border-zinc-800 font-medium">
                    <td className={`${TD_COMPACT_CLASS} text-zinc-900 dark:text-zinc-100`} colSpan={3}>
                      Total
                    </td>
                    <td className={`${TD_COMPACT_CLASS} text-right font-mono font-semibold whitespace-nowrap text-zinc-900 dark:text-zinc-100`}>
                      {formatCLP(purchase.total_amount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {purchase.notes && (
              <p className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 text-[13px] text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap">
                {purchase.notes}
              </p>
            )}

            {purchase.arrival_document_url && (
              <Button variant="outline" onClick={handleDownload}>
                <FileDown aria-hidden="true" className="h-4 w-4" />
                Ver documento de llegada
              </Button>
            )}

            {(canShip || canReceive) && (
              <div className="flex flex-col gap-2">
                {canShip && (
                  <Button
                    variant="outline"
                    onClick={() => changeStatus(PurchaseStatus.EN_CAMINO)}
                    disabled={updateStatus.isPending}
                  >
                    {updateStatus.isPending ? (
                      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    ) : (
                      <Truck aria-hidden="true" className="h-4 w-4" />
                    )}
                    Marcar en camino
                  </Button>
                )}
                {canReceive && (
                  <Button onClick={() => setConfirmReceive(true)}>
                    <PackageCheck aria-hidden="true" className="h-4 w-4" />
                    Confirmar llegada / marcar completa
                  </Button>
                )}
              </div>
            )}

            {canScan && (
              <form
                onSubmit={handleScan}
                className="flex flex-col gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 p-3"
              >
                <SectionLabel icon={ScanLine}>Registrar guía / factura de llegada</SectionLabel>
                <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
                  Al registrarla la orden pasa a completa y se lee la factura por OCR.
                </p>
                <FilePicker
                  label="Documento de llegada"
                  buttonText="Elegir guía o factura"
                  hint="PDF o foto · máx. 10 MB"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  file={file}
                  onFiles={(files) => setFile(files[0] ?? null)}
                  onClear={() => setFile(null)}
                />
                <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
                  <input
                    aria-label="Número de guía"
                    placeholder="N° guía"
                    value={guideNumber}
                    onChange={(e) => setGuideNumber(e.target.value)}
                    className={inputClasses}
                  />
                  <input
                    aria-label="Número de factura"
                    placeholder="N° factura"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className={inputClasses}
                  />
                </div>
                <Button
                  type="submit"
                  variant={canReceive ? 'secondary' : 'primary'}
                  disabled={!hasScanInput || scanArrival.isPending}
                >
                  {scanArrival.isPending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
                  Registrar y completar
                </Button>
              </form>
            )}

            {canRegisterInvoice && (
              <Button variant="outline" onClick={goToInvoice}>
                <ReceiptText aria-hidden="true" className="h-4 w-4" />
                Registrar factura e ingresar stock
              </Button>
            )}

            {fromRequest && isManager && isOpen && (
              <Link
                to={`/compras/solicitudes/${purchase.purchase_request_id}`}
                className="text-[13px] text-zinc-500 underline underline-offset-2 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                Para cancelar esta OC, cancela la solicitud{' '}
                {purchase.purchase_request?.code ?? `#${purchase.purchase_request_id}`}
              </Link>
            )}

            {canCancel && (
              <Button variant="secondary" onClick={() => setConfirmCancel(true)}>
                <Ban aria-hidden="true" className="h-4 w-4" />
                Cancelar compra
              </Button>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmReceive}
        title="Confirmar llegada"
        description={`La orden ${code} pasará a completa y se notificará al pañolero para ubicar físicamente los productos. Esta acción no se puede deshacer.`}
        confirmLabel="Marcar completa"
        loading={updateStatus.isPending}
        onConfirm={() => changeStatus(PurchaseStatus.COMPLETA)}
        onCancel={() => setConfirmReceive(false)}
      />

      <ConfirmDialog
        open={confirmCancel}
        title="Cancelar compra"
        description={`La orden ${code} quedará cancelada y se liberarán ${formatCLP(purchase.reserved_amount)} reservados en el presupuesto. Esta acción no se puede deshacer.`}
        confirmLabel="Cancelar compra"
        cancelLabel="Volver"
        variant="danger"
        loading={cancelPurchase.isPending}
        onConfirm={handleCancel}
        onCancel={() => setConfirmCancel(false)}
      />
    </>
  );
}
