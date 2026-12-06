import { useEquipmentUnitSheet } from '@sgia/api-client';
import type { EquipmentUnit } from '@sgia/types';
import { Download } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { FilePreview } from '@/features/ingresos-factura/components/file-preview';

import { downloadBlob } from '../utils/download';

interface UnitSheetDialogProps {
  unit: EquipmentUnit | null;
  productName: string;
  onClose: () => void;
}

/** Ficha técnica de una unidad (formulario INACAP en PDF) vista en la página, con su descarga. */
export function UnitSheetDialog({ unit, productName, onClose }: UnitSheetDialogProps) {
  const sheet = useEquipmentUnitSheet(unit?.id);

  return (
    <Dialog
      open={unit !== null}
      onClose={onClose}
      title={unit ? `Ficha técnica ${unit.code}` : 'Ficha técnica'}
      description={productName}
      size="2xl"
    >
      <div className="flex flex-col gap-3">
        <FilePreview blob={sheet.data} isLoading={sheet.isLoading} isError={sheet.isError} hasFile label="ficha técnica" />
        {unit && sheet.data && (
          <Button
            type="button"
            size="sm"
            className="self-start"
            onClick={() => downloadBlob(sheet.data, `ficha-tecnica-${unit.code}.pdf`)}
          >
            <Download aria-hidden="true" className="h-3.5 w-3.5" />
            Descargar PDF
          </Button>
        )}
      </div>
    </Dialog>
  );
}
