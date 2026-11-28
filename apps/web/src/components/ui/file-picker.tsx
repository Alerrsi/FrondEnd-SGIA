import { FileText, FileUp, ImagePlus, Loader2, X } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent } from 'react';

import { Button } from '@/components/ui/button';
import { ICON_BUTTON_CLASS } from '@/components/ui/table-styles';
import { cn } from '@/lib/cn';

interface FilePickerProps {
  /** Nombre accesible del campo. */
  label: string;
  /** Formatos y tamaño máximo, en palabras. */
  hint: string;
  accept: string;
  onFiles: (files: File[]) => void;
  /** `photo` cambia el icono y los textos. */
  kind?: 'photo' | 'file';
  /** Texto del botón; por defecto «Elegir foto» o «Elegir archivo». */
  buttonText?: string;
  /** Archivo elegido cuando lo controla el formulario; sin la prop, el selector lo recuerda solo. */
  file?: File | null;
  /** Sin esta función y con `file` controlado no se ofrece quitar. */
  onClear?: () => void;
  multiple?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  loading?: boolean;
  loadingText?: string;
  id?: string;
}

const formatSize = (bytes: number) =>
  bytes < 102_400 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Selector de archivos y fotos de toda la web: arrastrar o elegir, con miniatura y opción de quitar. */
export function FilePicker({
  label,
  hint,
  accept,
  onFiles,
  kind = 'file',
  buttonText,
  file,
  onClear,
  multiple = false,
  disabled = false,
  invalid = false,
  loading = false,
  loadingText = 'Subiendo…',
  id,
}: FilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [own, setOwn] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const selected = file === undefined ? own : file;
  const blocked = disabled || loading;
  const Icon = kind === 'photo' ? ImagePlus : FileUp;
  const chooseText = buttonText ?? (kind === 'photo' ? 'Elegir foto' : 'Elegir archivo');

  useEffect(() => {
    if (!selected?.type.startsWith('image/')) return;
    const url = URL.createObjectURL(selected);
    setPreview(url);
    return () => {
      URL.revokeObjectURL(url);
      setPreview(null);
    };
  }, [selected]);

  const take = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (!files.length) return;
    setOwn(files[0]!);
    onFiles(multiple ? files : files.slice(0, 1));
    // Permite volver a elegir el mismo archivo (p. ej. tras un error).
    if (inputRef.current) inputRef.current.value = '';
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    if (!blocked) take(event.dataTransfer.files);
  };

  const clear = file === undefined || onClear
    ? () => {
        setOwn(null);
        onClear?.();
      }
    : undefined;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!blocked) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={drop}
      className={cn(
        'rounded-lg border border-dashed p-3 transition-colors',
        invalid ? 'border-danger' : 'border-zinc-300 dark:border-zinc-700',
        dragging ? 'border-accent bg-accent-soft' : 'bg-zinc-50 dark:bg-zinc-950/40',
        blocked && 'opacity-60',
      )}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={blocked}
        aria-label={label}
        aria-invalid={invalid || undefined}
        tabIndex={-1}
        className="sr-only"
        onChange={(e) => take(e.target.files)}
      />
      {loading ? (
        <p className="flex min-h-11 items-center justify-center gap-2 text-[13px]" role="status">
          <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin text-zinc-500" />
          {loadingText}
        </p>
      ) : selected ? (
        <div className="flex flex-wrap items-center gap-3">
          {preview ? (
            <img src={preview} alt="" className="h-16 w-16 shrink-0 rounded-md border border-zinc-200 object-cover dark:border-zinc-800" />
          ) : (
            <FileText aria-hidden="true" className="h-8 w-8 shrink-0 text-zinc-500 dark:text-zinc-400" />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-zinc-900 dark:text-zinc-100">{selected.name}</p>
            <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">{formatSize(selected.size)}</p>
          </div>
          <Button type="button" variant="secondary" size="sm" disabled={blocked} onClick={() => inputRef.current?.click()}>
            Cambiar
          </Button>
          {clear && (
            <button type="button" aria-label="Quitar archivo" disabled={blocked} onClick={clear} className={ICON_BUTTON_CLASS}>
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1.5 py-1 text-center">
          <Icon aria-hidden="true" className="h-7 w-7 text-zinc-500 dark:text-zinc-400" />
          <Button type="button" variant="secondary" size="sm" disabled={blocked} onClick={() => inputRef.current?.click()}>
            {chooseText}
          </Button>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            <span className="hidden sm:inline">{kind === 'photo' ? 'o arrástrala aquí' : 'o arrástralo aquí'} · </span>
            {hint}
          </p>
        </div>
      )}
    </div>
  );
}
