import { useProductPhoto, useUploadProductPhoto } from '@sgia/api-client';
import { FilePicker } from '@/components/ui/file-picker';
import { Loader2, Maximize2, Pencil } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';

/** Foto del producto: verla y, con permiso, subirla o reemplazarla. */
export function ProductPhoto({ productId, name, hasPhoto, canEdit }: { productId: number; name: string; hasPhoto: boolean; canEdit: boolean }) {
  const [uploaded, setUploaded] = useState(false);
  const photo = useProductPhoto(productId, hasPhoto || uploaded);
  const upload = useUploadProductPhoto();
  const [url, setUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const exists = hasPhoto || uploaded;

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

  if (!exists && !canEdit) return null;

  // Sin foto: el selector completo. Con foto: la imagen, con botón de editar al pasar el mouse.
  if (!exists) {
    return (
      <FilePicker
        kind="photo"
        label="Agregar foto"
        buttonText="Agregar foto"
        hint="jpg, png o webp · máx. 5 MB"
        accept="image/jpeg,image/png,image/webp"
        file={null}
        loading={upload.isPending}
        loadingText="Guardando la foto…"
        onFiles={(files) => void send(files[0])}
      />
    );
  }

  return (
    <div className="group relative h-64 w-full overflow-hidden rounded-md border border-zinc-200 bg-zinc-50 sm:h-80 dark:border-zinc-800 dark:bg-zinc-900">
      {url ? (
        <img ref={imgRef} src={url} alt={`Foto de ${name}`} className="h-full w-full bg-black object-contain [&:not(:fullscreen)]:bg-transparent" />
      ) : (
        <div className="h-full w-full animate-pulse bg-zinc-100 dark:bg-zinc-900" />
      )}
      {canEdit && (
        <>
          <button
            type="button"
            aria-label="Cambiar foto"
            title="Cambiar foto"
            disabled={upload.isPending}
            onClick={() => inputRef.current?.click()}
            className={`absolute inset-0 flex items-center justify-center bg-black/50 text-white transition-opacity focus-visible:opacity-100 group-hover:opacity-100 ${upload.isPending ? 'opacity-100' : 'opacity-0'}`}
          >
            {upload.isPending ? <Loader2 className="h-6 w-6 animate-spin" /> : <Pencil className="h-6 w-6" />}
          </button>
          <input
            ref={inputRef}
            type="file"
            hidden
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              void send(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </>
      )}
      {url && (
        <button
          type="button"
          aria-label="Ver foto en pantalla completa"
          title="Pantalla completa"
          onClick={() => void imgRef.current?.requestFullscreen()}
          className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-md bg-black/60 text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-white"
        >
          <Maximize2 className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
