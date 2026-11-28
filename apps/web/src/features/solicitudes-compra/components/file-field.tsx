import { FilePicker } from '@/components/ui/file-picker';
import { acceptAttribute } from '@/features/solicitudes-compra/lib/quotation-upload-schema';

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

/** Archivo de cotización u orden; la validación de tipo y tamaño la hace el esquema Zod. */
export function FileField({ label, file, onChange, extensions, hint, disabled, invalid, onExtraFiles }: FileFieldProps) {
  return (
    <FilePicker
      label={label}
      hint={hint}
      accept={acceptAttribute(extensions)}
      multiple={Boolean(onExtraFiles)}
      file={file}
      disabled={disabled}
      invalid={invalid}
      onFiles={([first, ...rest]) => {
        onExtraFiles?.(rest);
        onChange(first ?? null);
      }}
      onClear={() => onChange(null)}
    />
  );
}
