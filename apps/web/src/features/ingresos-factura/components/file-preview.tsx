import { useEffect, useState } from 'react';
import { ExternalLink, FileX, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

interface FilePreviewProps {
  /** Archivo ya descargado con su hook autenticado; nunca una URL directa del backend. */
  blob: Blob | undefined;
  isLoading: boolean;
  isError: boolean;
  hasFile: boolean;
  /** Qué documento es, en minúscula: «factura», «orden de compra». */
  label: string;
  /** `compact`: miniatura de la columna lateral (sin botón); `large`: vista agrandada. */
  size?: 'compact' | 'large';
}

/** Vista de un documento (factura u OC): miniatura en la columna lateral o agrandada en un diálogo. */
export function FilePreview({ blob, isLoading, isError, hasFile, label, size = 'large' }: FilePreviewProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) return;
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [blob]);

  if (!hasFile || isError) {
    return (
      <div className="flex h-full min-h-48 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 text-[13px] text-zinc-500 dark:text-zinc-400">
        <FileX aria-hidden="true" className="h-6 w-6" />
        {isError ? 'No se pudo cargar el archivo.' : `La ${label} no tiene archivo.`}
      </div>
    );
  }

  if (isLoading || !url || !blob) {
    return (
      <div className="flex h-full min-h-48 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-[13px] text-zinc-500 dark:text-zinc-400">
        <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
        Cargando {label}…
      </div>
    );
  }

  const isImage = blob.type.startsWith('image/');
  const title = label.charAt(0).toUpperCase() + label.slice(1);

  return (
    <div className="flex h-full flex-col gap-2">
      <div
        className={cn(
          'overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950',
          size === 'compact' ? 'h-64' : 'h-[70vh]',
        )}
      >
        {isImage ? (
          <img src={url} alt={`${title} escaneada`} width={800} height={1100} className="h-full w-full object-contain" />
        ) : (
          <iframe src={url} title={`${title} en PDF`} className="h-full w-full" />
        )}
      </div>
      {size === 'large' && (
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          onClick={() => window.open(url, '_blank', 'noopener')}
        >
          <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          Abrir en otra pestaña
        </Button>
      )}
    </div>
  );
}
