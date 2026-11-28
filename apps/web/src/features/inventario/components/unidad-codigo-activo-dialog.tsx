import { useEffect, useState } from 'react';
import { useUpdateEquipmentUnit } from '@sgia/api-client';
import type { EquipmentUnit } from '@sgia/types';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { FORM_CONTROL_CLASS } from '@/components/ui/form-control';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';

import { codigoActivoField } from '../lib/producto-form-schema';

export function UnidadCodigoActivoDialog({
  unit,
  onClose,
}: {
  unit: EquipmentUnit | null;
  onClose: () => void;
}) {
  const updateUnit = useUpdateEquipmentUnit();
  const [value, setValue] = useState('');

  useEffect(() => {
    setValue(unit?.codigo_activo ?? '');
  }, [unit]);

  if (!unit) return null;

  const code = value.trim().toUpperCase();
  // El valor actual puede llevar sufijo y pasar del máximo: si no cambia, no se valida ni se envía.
  const unchanged = code === (unit.codigo_activo ?? '');
  const error = unchanged ? undefined : codigoActivoField.safeParse(code).error?.issues[0]?.message;

  const handleSubmit = async () => {
    if (unchanged) {
      onClose();
      return;
    }
    try {
      const updated = await updateUnit.mutateAsync({
        id: unit.id,
        payload: { codigo_activo: code || null },
      });
      toast.success(
        updated.codigo_activo
          ? `${unit.code}: código de activo ${updated.codigo_activo}`
          : `${unit.code}: sin código de activo`,
      );
      onClose();
    } catch (e) {
      toast.error(apiErrorToMessage(e));
    }
  };

  return (
    <Dialog open onClose={onClose} title="Código de activo" description={unit.code} size="sm">
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className={FIELD_LABEL_CLASS}>Código de activo (opcional)</span>
          <input
            type="text"
            className={FORM_CONTROL_CLASS}
            value={value}
            aria-invalid={Boolean(error) || undefined}
            disabled={updateUnit.isPending}
            onChange={(e) => setValue(e.target.value)}
          />
          {error && <span className="text-xs text-danger">{error}</span>}
        </label>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Si otra unidad de este producto tiene el mismo, se numeran con -01, -02.
        </p>
        <DialogFooter>
          <DialogCloseButton disabled={updateUnit.isPending}>Cancelar</DialogCloseButton>
          <Button
            type="button"
            size="sm"
            disabled={Boolean(error) || updateUnit.isPending}
            onClick={handleSubmit}
          >
            {updateUnit.isPending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            Guardar
          </Button>
        </DialogFooter>
      </div>
    </Dialog>
  );
}
