import { useEffect, useState } from 'react';
import { useCajones, useCreateProductUnits } from '@sgia/api-client';
import type { Producto } from '@sgia/types';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';
import { codigoActivoField } from '../lib/producto-form-schema';
import { FORM_CONTROL_BASE_CLASS, FORM_CONTROL_CLASS } from '@/components/ui/form-control';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';

const controlClasses =
  FORM_CONTROL_CLASS;

export function AgregarUnidadesDialog({
  open,
  onClose,
  producto,
}: {
  open: boolean;
  onClose: () => void;
  producto: Producto | null;
}) {
  const createUnits = useCreateProductUnits();
  const { data: cajonesData, isLoading: loadingCajones } = useCajones(
    open ? { per_page: 100 } : undefined,
  );
  const cajones = cajonesData?.data ?? [];

  const [cajonId, setCajonId] = useState<number | null>(null);
  const [count, setCount] = useState(1);
  const [serials, setSerials] = useState('');
  const [assetCode, setAssetCode] = useState('');

  useEffect(() => {
    if (open) {
      setCajonId(producto?.cajon_id ?? null);
      setCount(1);
      setSerials('');
      setAssetCode('');
    }
  }, [open, producto]);

  if (!producto) return null;

  const serialList = serials
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  const effectiveCount = serialList.length > 0 ? serialList.length : count;
  const codigoActivo = assetCode.trim().toUpperCase();
  const assetCodeError = codigoActivoField.safeParse(codigoActivo).error?.issues[0]?.message;
  const invalid =
    !cajonId || effectiveCount < 1 || effectiveCount > 200 || Boolean(assetCodeError);

  const handleSubmit = async () => {
    if (!cajonId) return;
    try {
      await createUnits.mutateAsync({
        productId: producto.id,
        payload: {
          cajon_id: cajonId,
          count: effectiveCount,
          ...(serialList.length > 0 ? { serial_numbers: serialList } : {}),
          ...(codigoActivo ? { codigo_activo: codigoActivo } : {}),
        },
      });
      toast.success(`${effectiveCount} unidad(es) agregada(s)`);
      onClose();
    } catch (error) {
      toast.error(apiErrorToMessage(error));
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Agregar unidades"
      description={producto.nombre}
      size="sm"
    >
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className={FIELD_LABEL_CLASS}>Cajón</span>
          <select
            className={controlClasses}
            value={cajonId ?? ''}
            disabled={loadingCajones}
            onChange={(e) => setCajonId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Seleccionar cajón…</option>
            {cajones.map((c) => (
              <option key={c.id} value={c.id}>
                {c.location?.nombre ? `${c.location.nombre} · ` : ''}
                {c.codigo}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={FIELD_LABEL_CLASS}>Cantidad (máx. 200)</span>
          <input
            type="number"
            min={1}
            max={200}
            className={controlClasses}
            value={serialList.length > 0 ? serialList.length : count}
            disabled={serialList.length > 0}
            onChange={(e) => setCount(Number(e.target.value))}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={FIELD_LABEL_CLASS}>Números de serie (opcional, uno por línea)</span>
          <textarea
            rows={4}
            className={`${FORM_CONTROL_BASE_CLASS} py-1.5 font-code text-xs`}
            value={serials}
            onChange={(e) => setSerials(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={FIELD_LABEL_CLASS}>Código de activo (opcional)</span>
          <input
            type="text"
            maxLength={30}
            className={controlClasses}
            value={assetCode}
            aria-invalid={Boolean(assetCodeError) || undefined}
            onChange={(e) => setAssetCode(e.target.value)}
          />
          {assetCodeError ? (
            <span className="text-xs text-danger">{assetCodeError}</span>
          ) : (
            codigoActivo &&
            effectiveCount > 1 && (
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Las unidades se numeran con -01, -02…
              </span>
            )
          )}
        </label>
        <DialogFooter>
          <DialogCloseButton disabled={createUnits.isPending}>Cancelar</DialogCloseButton>
          <Button
            type="button"
            size="sm"
            disabled={invalid || createUnits.isPending}
            onClick={handleSubmit}
          >
            {createUnits.isPending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            Agregar
          </Button>
        </DialogFooter>
      </div>
    </Dialog>
  );
}
