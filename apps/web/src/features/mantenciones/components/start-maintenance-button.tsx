import { useActiveMaintenance } from '@sgia/api-client';
import type { EquipmentUnit } from '@sgia/types';
import { Wrench } from 'lucide-react';

import { Button } from '@/components/ui/button';

/**
 * "Enviar a mantención" para unidades disponibles y para las que quedaron `en_reparacion` sin
 * mantención abierta (p. ej. devueltas dañadas de un préstamo). Comparte la consulta con UnitStatusControl.
 */
export function StartMaintenanceButton({ unit, onStart }: { unit: EquipmentUnit; onStart: () => void }) {
  const inRepair = unit.status === 'en_reparacion';
  const { data: active, isLoading } = useActiveMaintenance(unit.id, inRepair);

  if (unit.status !== 'disponible' && !inRepair) return null;
  if (inRepair && (isLoading || active)) return null;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={`Enviar ${unit.code} a mantención`}
      title="Enviar a mantención"
      onClick={onStart}
    >
      <Wrench aria-hidden="true" className="h-3.5 w-3.5" />
    </Button>
  );
}
