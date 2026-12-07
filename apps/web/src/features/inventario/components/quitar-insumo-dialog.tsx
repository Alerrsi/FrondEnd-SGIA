import type { ScaleModelSupplyOutcome } from '@sgia/types';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';

/**
 * Al sacar un insumo de una maqueta se registra qué pasó con él: vuelve al stock o se gastó (queda en la hoja de vida).
 */
export function QuitarInsumoDialog({
  name,
  quantity,
  pending,
  onConfirm,
  onClose,
}: {
  name: string;
  quantity: number;
  pending: boolean;
  onConfirm: (outcome: ScaleModelSupplyOutcome) => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      open
      onClose={onClose}
      title="Quitar insumo de la maqueta"
      description={`${quantity} de ${name}. ¿Qué pasó con ellos?`}
      size="sm"
    >
      <div className="flex flex-col gap-3">
        <p className="text-[13px] text-zinc-600 dark:text-zinc-400">
          Si se pueden reutilizar, vuelven al stock. Si se cortaron, soldaron o consumieron, regístralos como gastados:
          el stock no cambia y queda anotado en la hoja de vida de la maqueta.
        </p>
        <DialogFooter>
          <DialogCloseButton disabled={pending}>Cancelar</DialogCloseButton>
          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => onConfirm('gastado')}>
            Se gastaron
          </Button>
          <Button type="button" size="sm" disabled={pending} onClick={() => onConfirm('devuelto')}>
            {pending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            Volver al stock
          </Button>
        </DialogFooter>
      </div>
    </Dialog>
  );
}
