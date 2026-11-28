import { useUploadInvoiceIntake } from '@sgia/api-client';
import { useState } from 'react';

import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { apiErrorToMessage } from '@/lib/api-error';

/** Pañol: sube la factura como borrador; el director la revisa y confirma (REQ-04). */
export function InvoiceDraftDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const upload = useUploadInvoiceIntake();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const close = () => {
    setMessage(null);
    onClose();
  };

  const send = async (file: File | undefined) => {
    if (!file) return;
    setMessage(null);
    try {
      await upload.mutateAsync({ file });
      setMessage({ ok: true, text: 'Factura enviada como borrador. El director la revisará.' });
    } catch (error) {
      setMessage({ ok: false, text: apiErrorToMessage(error) });
    }
  };

  return (
    <Dialog open={open} onClose={close} title="Subir factura" description="Queda como borrador: no cambia el stock hasta que el director la confirme.">
      <div className="flex flex-col gap-3 text-[13px]">
        <input type="file" aria-label="Archivo de la factura" accept=".pdf,image/jpeg,image/png,image/webp" disabled={upload.isPending} onChange={(e) => void send(e.target.files?.[0])} />
        {upload.isPending && <p>Subiendo y leyendo…</p>}
        {message && (
          <p role="alert" className={message.ok ? undefined : 'text-danger'}>
            {message.text}
          </p>
        )}
        <DialogFooter>
          <DialogCloseButton>Cerrar</DialogCloseButton>
        </DialogFooter>
      </div>
    </Dialog>
  );
}
