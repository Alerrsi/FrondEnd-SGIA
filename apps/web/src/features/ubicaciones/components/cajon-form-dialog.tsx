import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Sparkles } from 'lucide-react';
import { useCreateCajon, useEstantes } from '@sgia/api-client';
import type { LocationEntity } from '@sgia/types';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { FORM_CONTROL_CLASS } from '@/components/ui/form-control';
import { cn } from '@/lib/cn';
import { CODE_CHIP_CLASS, FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { apiErrorToMessage, apiFieldErrors } from '@/lib/api-error';
import { toast } from '@/lib/toast';
import {
  CAJON_CODE_MAX,
  cajonFullCode,
  normalizeCajonCode,
} from '@/features/ubicaciones/lib/location-code';

const cajonFormSchema = z
  .object({
    /** Automático: el backend asigna el siguiente libre (`A1-3` en el estante EST-A1, `CAJ-2` sin estante). */
    auto: z.boolean(),
    codigo: z.string().trim(),
    descripcion: z.string(),
    /** REQ-22: estante del mapa de la sala (opcional). */
    estante_id: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.auto) return;
    const normalized = normalizeCajonCode(values.codigo);
    const message =
      values.codigo === ''
        ? 'El código del cajón es obligatorio'
        : normalized === ''
          ? 'El código debe tener letras o números'
          : normalized.length > CAJON_CODE_MAX
            ? `El código del cajón no puede pasar de ${CAJON_CODE_MAX} caracteres`
            : null;
    if (message) ctx.addIssue({ code: 'custom', path: ['codigo'], message });
  });

type CajonFormValues = z.infer<typeof cajonFormSchema>;

const EMPTY: CajonFormValues = { auto: true, codigo: '', descripcion: '', estante_id: '' };

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <span className="text-xs font-medium text-danger">{message}</span>;
}

/** Alta de un cajón o gaveta en la sala, con la vista previa del código que irá en su etiqueta. */
export function CajonFormDialog({
  open,
  onClose,
  location,
}: {
  open: boolean;
  onClose: () => void;
  location: LocationEntity;
}) {
  const createCajon = useCreateCajon();
  const estantes = useEstantes({ location_id: location.id, per_page: 200 }, open);
  const isPending = createCajon.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    clearErrors,
    setError,
    formState: { errors, isDirty },
  } = useForm<CajonFormValues>({
    resolver: zodResolver(cajonFormSchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (open) reset(EMPTY);
  }, [open, reset]);

  const [auto, codigo, estanteId] = useWatch({ control, name: ['auto', 'codigo', 'estante_id'] });
  const normalized = normalizeCajonCode(codigo);
  const tooLong = !auto && normalized.length > CAJON_CODE_MAX;
  // Mismo prefijo que `Cajon::nextCode` del backend; el número lo asigna la API al guardar.
  const estanteCodigo = estantes.data?.data.find((estante) => String(estante.id) === estanteId)?.codigo ?? '';
  const autoPrefix = normalizeCajonCode(estanteCodigo).replace(/^EST-/, '').slice(0, 9).replace(/-+$/, '') || 'CAJ';
  const preview = auto ? `${location.code}-${autoPrefix}-#` : normalized !== '' ? cajonFullCode(location.code, codigo) : null;

  const onSubmit = handleSubmit(async (values) => {
    try {
      const cajon = await createCajon.mutateAsync({
        location_id: location.id,
        codigo: values.auto ? undefined : values.codigo,
        descripcion: values.descripcion.trim() || undefined,
        estante_id: values.estante_id ? Number(values.estante_id) : undefined,
      });
      toast.success(`Cajón ${cajon.barcode} agregado`);
      onClose();
    } catch (error) {
      const fieldErrors = apiFieldErrors(error);
      if (fieldErrors.codigo) setError('codigo', { message: fieldErrors.codigo });
      if (fieldErrors.estante_id) setError('estante_id', { message: fieldErrors.estante_id });
      toast.error(apiErrorToMessage(error));
    }
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      hasUnsavedChanges={isDirty}
      title="Nuevo cajón / gaveta"
      description={`Añade un compartimiento a ${location.nombre}.`}
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <label htmlFor="cajon-codigo" className={FIELD_LABEL_CLASS}>
              Código / identificador del cajón {!auto && '*'}
            </label>
            <button
              type="button"
              onClick={() => {
                setValue('auto', !auto);
                setValue('codigo', '');
                clearErrors('codigo');
              }}
              className="flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <Sparkles aria-hidden="true" className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
              <span>{auto ? 'Manual' : 'Autogenerar'}</span>
            </button>
          </div>
          <input
            id="cajon-codigo"
            disabled={auto || isPending}
            placeholder={auto ? `${autoPrefix}-# (automático, siguiente libre)` : 'Ej. rack R1, gaveta B-4…'}
            autoComplete="off"
            className={cn(FORM_CONTROL_CLASS, auto && 'opacity-60')}
            aria-invalid={errors.codigo || tooLong ? true : undefined}
            aria-describedby="cajon-codigo-preview"
            {...register('codigo')}
          />
          <div id="cajon-codigo-preview" className="flex flex-col gap-1" aria-live="polite">
            {preview && (
              <span className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                Código:
                <span className={CODE_CHIP_CLASS} data-testid="cajon-code-preview">
                  {preview}
                </span>
                {auto && <span>(# = siguiente número libre)</span>}
              </span>
            )}
            {tooLong ? (
              <span className="text-xs font-medium text-danger" role="alert">
                El código del cajón tiene {normalized.length} caracteres; el máximo es {CAJON_CODE_MAX}{' '}
                para que quepa en la etiqueta.
              </span>
            ) : (
              <FieldError message={errors.codigo?.message} />
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="cajon-descripcion" className={FIELD_LABEL_CLASS}>
            Descripción (opcional)
          </label>
          <input
            id="cajon-descripcion"
            placeholder="Ej. cables HDMI y adaptadores VGA"
            className={FORM_CONTROL_CLASS}
            {...register('descripcion')}
          />
        </div>

        {(estantes.data?.data.length ?? 0) > 0 && (
          <div className="flex flex-col gap-1">
            <label htmlFor="cajon-estante" className={FIELD_LABEL_CLASS}>
              Estante del mapa (opcional)
            </label>
            <select id="cajon-estante" className={FORM_CONTROL_CLASS} {...register('estante_id')}>
              <option value="">Sin estante</option>
              {estantes.data?.data.map((estante) => (
                <option key={estante.id} value={estante.id}>
                  {estante.nombre ? `${estante.codigo} · ${estante.nombre}` : estante.codigo}
                </option>
              ))}
            </select>
            <FieldError message={errors.estante_id?.message} />
          </div>
        )}

        <DialogFooter>
          <DialogCloseButton disabled={isPending}>Cancelar</DialogCloseButton>
          <Button type="submit" size="sm" disabled={isPending || tooLong}>
            {isPending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            Guardar cajón
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
