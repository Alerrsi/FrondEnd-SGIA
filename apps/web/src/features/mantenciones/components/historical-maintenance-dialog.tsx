import { useEffect, useState } from 'react';
import { useCreateHistoricalMaintenanceRecord, useSuppliers } from '@sgia/api-client';
import type { EquipmentUnit, MaintenanceExecutionMode, MaintenanceType } from '@sgia/types';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { FORM_CONTROL_CLASS } from '@/components/ui/form-control';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { EXECUTION_MODE_LABELS, MAINTENANCE_TYPE_LABELS } from '@/features/mantenciones/lib/maintenance-labels';
import { apiErrorToMessage, apiFieldErrors } from '@/lib/api-error';
import { toast } from '@/lib/toast';

const errorClasses = 'mt-1 text-xs text-danger';

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * «Mantención realizada»: pasa una fila de la ficha en papel (fecha, actividad, empresa, OC, costo).
 * Queda finalizada y no cambia el estado de la unidad.
 */
export function HistoricalMaintenanceDialog({ unit, onClose }: { unit: EquipmentUnit | null; onClose: () => void }) {
  const create = useCreateHistoricalMaintenanceRecord();
  const { data: suppliers } = useSuppliers({ is_active: true, per_page: 100 });
  const [performedAt, setPerformedAt] = useState(todayIso());
  const [type, setType] = useState<MaintenanceType>('preventiva');
  const [mode, setMode] = useState<MaintenanceExecutionMode>('medios_propios');
  const [supplierId, setSupplierId] = useState('');
  const [activity, setActivity] = useState('');
  const [purchaseOrder, setPurchaseOrder] = useState('');
  const [cost, setCost] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!unit) return;
    setPerformedAt(todayIso());
    setType('preventiva');
    setMode('medios_propios');
    setSupplierId('');
    setActivity('');
    setPurchaseOrder('');
    setCost('');
    setErrors({});
  }, [unit]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unit) return;
    const local: Record<string, string> = {};
    if (!performedAt) local.performed_at = 'Indica la fecha en que se realizó.';
    if (!activity.trim()) local.activity_description = 'Describe qué se le hizo al equipo.';
    if (mode === 'externa' && !supplierId) local.external_supplier_id = 'Selecciona la empresa que la realizó.';
    const amount = cost.trim() === '' ? null : Number(cost);
    if (amount !== null && (!Number.isFinite(amount) || amount < 0)) local.repair_cost = 'El costo no puede ser negativo.';
    if (Object.keys(local).length > 0) {
      setErrors(local);
      return;
    }
    try {
      await create.mutateAsync({
        unitId: unit.id,
        payload: {
          performed_at: performedAt,
          maintenance_type: type,
          execution_mode: mode,
          ...(mode === 'externa' ? { external_supplier_id: Number(supplierId) } : {}),
          activity_description: activity.trim(),
          purchase_order_number: purchaseOrder.trim() || null,
          repair_cost: amount,
        },
      });
      toast.success(`Mantención registrada en la hoja de vida de ${unit.code}`);
      onClose();
    } catch (error) {
      setErrors(apiFieldErrors(error));
      toast.error(apiErrorToMessage(error));
    }
  };

  const pending = create.isPending;
  return (
    <Dialog
      open={unit !== null}
      onClose={onClose}
      title="Registrar mantención realizada"
      description={unit ? `${unit.code} · para pasar la ficha en papel. No cambia el estado de la unidad.` : undefined}
      size="sm"
    >
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="hm-date" className={FIELD_LABEL_CLASS}>
              Fecha de realización
            </label>
            <input
              id="hm-date"
              type="date"
              max={todayIso()}
              value={performedAt}
              disabled={pending}
              onChange={(e) => setPerformedAt(e.target.value)}
              className={`${FORM_CONTROL_CLASS} mt-1.5 font-mono`}
            />
            {errors.performed_at && <p className={errorClasses}>{errors.performed_at}</p>}
          </div>
          <div>
            <label htmlFor="hm-type" className={FIELD_LABEL_CLASS}>
              Tipo
            </label>
            <select
              id="hm-type"
              value={type}
              disabled={pending}
              onChange={(e) => setType(e.target.value as MaintenanceType)}
              className={`${FORM_CONTROL_CLASS} mt-1.5`}
            >
              {Object.entries(MAINTENANCE_TYPE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="hm-activity" className={FIELD_LABEL_CLASS}>
            Actividad realizada
          </label>
          <textarea
            id="hm-activity"
            rows={3}
            maxLength={2000}
            value={activity}
            disabled={pending}
            placeholder="Ej.: revisión visual, limpieza y prueba de funcionamiento."
            onChange={(e) => setActivity(e.target.value)}
            className={`${FORM_CONTROL_CLASS} mt-1.5 h-auto py-2`}
          />
          {errors.activity_description && <p className={errorClasses}>{errors.activity_description}</p>}
        </div>
        <div>
          <label htmlFor="hm-mode" className={FIELD_LABEL_CLASS}>
            Ejecución
          </label>
          <select
            id="hm-mode"
            value={mode}
            disabled={pending}
            onChange={(e) => setMode(e.target.value as MaintenanceExecutionMode)}
            className={`${FORM_CONTROL_CLASS} mt-1.5`}
          >
            {Object.entries(EXECUTION_MODE_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
        {mode === 'externa' && (
          <div>
            <label htmlFor="hm-supplier" className={FIELD_LABEL_CLASS}>
              Empresa
            </label>
            <select
              id="hm-supplier"
              value={supplierId}
              disabled={pending}
              onChange={(e) => setSupplierId(e.target.value)}
              className={`${FORM_CONTROL_CLASS} mt-1.5`}
            >
              <option value="">Selecciona un proveedor…</option>
              {(suppliers?.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {errors.external_supplier_id && <p className={errorClasses}>{errors.external_supplier_id}</p>}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="hm-po" className={FIELD_LABEL_CLASS}>
              Orden de compra
            </label>
            <input
              id="hm-po"
              maxLength={50}
              value={purchaseOrder}
              disabled={pending}
              onChange={(e) => setPurchaseOrder(e.target.value)}
              className={`${FORM_CONTROL_CLASS} mt-1.5 font-mono`}
            />
          </div>
          <div>
            <label htmlFor="hm-cost" className={FIELD_LABEL_CLASS}>
              Costo (CLP)
            </label>
            <input
              id="hm-cost"
              type="number"
              min={0}
              value={cost}
              disabled={pending}
              onChange={(e) => setCost(e.target.value)}
              className={`${FORM_CONTROL_CLASS} mt-1.5 font-mono`}
            />
            {errors.repair_cost && <p className={errorClasses}>{errors.repair_cost}</p>}
          </div>
        </div>
        <DialogFooter>
          <DialogCloseButton disabled={pending}>Cancelar</DialogCloseButton>
          <Button type="submit" size="sm" disabled={pending}>
            {pending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            Registrar
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
