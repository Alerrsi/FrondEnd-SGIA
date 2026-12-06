import { useState } from 'react';
import { useActiveMaintenance } from '@sgia/api-client';
import { Wrench } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { OpenMaintenanceDialog } from '@/features/mantenciones/components/open-maintenance-dialog';

/**
 * "Enviar a mantención" desde un informe de novedades: abre la mantención con `incident_report_id`,
 * así el informe pasa a `en_reparacion` junto con la unidad. Se oculta si la unidad ya está en una.
 */
export function IncidentMaintenanceAction({
  reportId,
  unit,
}: {
  reportId: number;
  unit: { id: number; code: string };
}) {
  const { data: active, isLoading } = useActiveMaintenance(unit.id);
  const [open, setOpen] = useState(false);

  if (isLoading || active) return null;
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <Wrench aria-hidden="true" className="h-4 w-4" />
        Enviar {unit.code} a mantención
      </Button>
      {/* Montado solo al abrir: un refetch del informe no reinicia el formulario. */}
      {open && <OpenMaintenanceDialog unit={unit} incidentReportId={reportId} onClose={() => setOpen(false)} />}
    </>
  );
}
