import { useRef } from 'react';
import { FileText, FileUp, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { acceptAttribute } from '@/features/solicitudes-compra/lib/quotation-upload-schema';
import { ICON_BUTTON_CLASS } from '@/components/ui/table-styles';
import { cn } from '@/lib/cn';

interface FileFieldProps {
  label: string;
  file: File | null;
  onChange: (file: File | null) => void;
  /** Extensiones aceptadas, sin punto. */
  extensions: string[];
  /** Texto de ayuda con los formatos y el tamaño máximo. */
  hint: string;
  disabled?: boolean;
  invalid?: boolean;
  /** Permite elegir varios: el primero va a `onChange` y el resto aquí. */
  onExtraFiles?: (files: File[]) => void;
}

/** Selector de un archivo (PDF/imagen); la validación de tipo y tamaño la hace el esquema Zod. */
export function FileField({
  label,
  file,
  onChange,
  extensions,
  hint,
  disabled,
  invalid,
  onExtraFiles,
}: FileFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const clear = () => {
    onChange(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-2 rounded-md border border-dashed px-3 py-2 text-[13px]',
        invalid ? 'border-danger' : 'border-zinc-300 dark:border-zinc-700',
        'bg-zinc-50 dark:bg-zinc-950/40',
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={acceptAttribute(extensions)}
        aria-label={label}
        className="hidden"
        disabled={disabled}
        multiple={Boolean(onExtraFiles)}
        onChange={(e) => {
          const [first, ...rest] = Array.from(e.target.files ?? []);
          onExtraFiles?.(rest);
          onChange(first ?? null);
        }}
      />
      {file ? (
        <>
          <FileText aria-hidden="true" className="h-4 w-4 shrink-0 text-zinc-400" />
          <span className="min-w-0 flex-1 truncate text-zinc-800 dark:text-zinc-200">
            {file.name}
          </span>
          <span className="font-mono text-zinc-500 dark:text-zinc-400">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
          <button
            type="button"
            aria-label="Quitar archivo"
            onClick={clear}
            disabled={disabled}
            className={ICON_BUTTON_CLASS}
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </>
      ) : (
        <>
          <span className="min-w-0 flex-1 text-xs text-zinc-500 dark:text-zinc-400">
            {hint}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            <FileUp aria-hidden="true" className="h-3.5 w-3.5" />
            Seleccionar archivo
          </Button>
        </>
      )}
    </div>
  );
}
