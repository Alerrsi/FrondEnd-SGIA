import { useProductPhoto, useUploadProductPhoto } from '@sgia/api-client';
import { useEffect, useState } from 'react';

import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';

/** Foto del producto: verla y, con permiso, subirla o reemplazarla. */
export function ProductPhoto({ productId, name, hasPhoto, canEdit }: { productId: number; name: string; hasPhoto: boolean; canEdit: boolean }) {
  const [uploaded, setUploaded] = useState(false);
  const photo = useProductPhoto(productId, hasPhoto || uploaded);
  const upload = useUploadProductPhoto();
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!photo.data) return;
    const next = URL.createObjectURL(photo.data);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [photo.data]);

  const send = async (file: File | undefined) => {
    if (!file) return;
    try {
      await upload.mutateAsync({ id: productId, file });
      setUploaded(true);
      toast.success('Foto guardada.');
    } catch (error) {
      toast.error(apiErrorToMessage(error));
    }
  };

  if (!url && !canEdit) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {url && <img src={url} alt={`Foto de ${name}`} className="h-24 w-24 rounded-md border border-zinc-200 object-cover dark:border-zinc-800" />}
      {canEdit && (
        <label className="flex flex-col gap-1 text-[13px]">
          {url ? 'Reemplazar foto' : 'Agregar foto'} (jpg, png o webp, máx. 5 MB)
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={upload.isPending} onChange={(e) => void send(e.target.files?.[0])} />
        </label>
      )}
    </div>
  );
}
