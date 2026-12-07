import { useState } from 'react';
import {
  useAttachEquipmentUnitComponents,
  useAttachScaleModelSupply,
  useDetachEquipmentUnitComponent,
  useDetachScaleModelSupply,
  useEquipmentUnit,
} from '@sgia/api-client';
import type { EquipmentUnit, Producto, ScaleModelSupplyOutcome } from '@sgia/types';

import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { FIELD_LABEL_CLASS, STATE_TEXT_CLASS } from '@/components/ui/typography';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';

import { MaquetaPiezasList, type MaquetaPieza } from './maqueta-piezas-list';
import { MaquetaPiezasPicker } from './maqueta-piezas-picker';
import { QuitarInsumoDialog } from './quitar-insumo-dialog';

const brandModel = (brand?: string | null, model?: string | null) => [brand, model].filter(Boolean).join(' · ') || undefined;

/**
 * Equipos e insumos de una unidad de maqueta (docs/maqueta-componentes.md del backend). Los equipos quedan
 * «En maqueta» y la siguen de cajón; los insumos se descuentan del stock y, al quitarlos, se registra si volvieron
 * al stock o se gastaron.
 */
export function MaquetaEquiposDialog({
  unit,
  canWrite,
  onClose,
}: {
  unit: EquipmentUnit;
  canWrite: boolean;
  onClose: () => void;
}) {
  const { data: detail, isLoading } = useEquipmentUnit(unit.id);
  const attachUnit = useAttachEquipmentUnitComponents();
  const detachUnit = useDetachEquipmentUnitComponent();
  const attachSupply = useAttachScaleModelSupply();
  const detachSupply = useDetachScaleModelSupply();
  // Insumo por quitar: antes se pregunta si vuelve al stock o se gastó.
  const [removing, setRemoving] = useState<MaquetaPieza | null>(null);
  const busy = attachUnit.isPending || detachUnit.isPending || attachSupply.isPending || detachSupply.isPending;

  const equipos: MaquetaPieza[] = (detail?.components ?? []).map((c) => ({
    key: String(c.id),
    code: c.code,
    name: c.product?.name ?? '',
    detail: brandModel(c.product?.brand, c.product?.model),
  }));
  const insumos: MaquetaPieza[] = (detail?.supplies ?? []).map((s) => ({
    key: String(s.id),
    code: s.barcode,
    name: s.product_name ?? '',
    detail: brandModel(s.brand, s.model),
    quantity: s.quantity,
  }));

  const run = async (action: () => Promise<unknown>, message: string) => {
    try {
      await action();
      toast.success(message);
    } catch (e) {
      toast.error(apiErrorToMessage(e));
    }
  };

  const remove = (pieza: MaquetaPieza, kind: 'equipo' | 'insumo') =>
    kind === 'equipo'
      ? run(() => detachUnit.mutateAsync({ id: unit.id, componentId: Number(pieza.key) }), `${pieza.code} quedó disponible`)
      : setRemoving(pieza);

  const confirmSupplyRemoval = async (outcome: ScaleModelSupplyOutcome) => {
    if (!removing) return;
    await run(
      () => detachSupply.mutateAsync({ id: unit.id, supplyId: Number(removing.key), outcome }),
      outcome === 'devuelto' ? `${removing.name} volvió al stock` : `${removing.name} quedó registrado como gastado`,
    );
    setRemoving(null);
  };

  const addUnit = (component: EquipmentUnit) =>
    run(() => attachUnit.mutateAsync({ id: unit.id, unitIds: [component.id] }), `${component.code} montado en ${unit.code}`);

  const addSupply = (product: Producto, quantity: number) =>
    run(
      () => attachSupply.mutateAsync({ id: unit.id, productId: product.id, quantity }),
      `${quantity} de ${product.nombre} en ${unit.code}`,
    );

  return (
    <Dialog
      open
      onClose={onClose}
      title="Equipos e insumos de la maqueta"
      description={`${unit.code} · Los equipos no se prestan por separado y se mueven con la maqueta; los insumos salen del stock.`}
      size="md"
    >
      <div className="flex flex-col gap-4">
        {isLoading ? (
          <p className={STATE_TEXT_CLASS}>Cargando…</p>
        ) : (
          <MaquetaPiezasList equipos={equipos} insumos={insumos} onRemove={canWrite ? remove : undefined} disabled={busy} />
        )}

        {canWrite && (
          <div className="flex flex-col gap-1">
            <span className={FIELD_LABEL_CLASS}>Agregar a la maqueta</span>
            <MaquetaPiezasPicker idPrefix={`maqueta-${unit.id}`} onPickUnit={addUnit} onPickSupply={addSupply} disabled={busy} />
          </div>
        )}

        <DialogFooter>
          <DialogCloseButton>Cerrar</DialogCloseButton>
        </DialogFooter>
      </div>
      {removing && (
        <QuitarInsumoDialog
          name={removing.name}
          quantity={removing.quantity ?? 0}
          pending={detachSupply.isPending}
          onConfirm={confirmSupplyRemoval}
          onClose={() => setRemoving(null)}
        />
      )}
    </Dialog>
  );
}
