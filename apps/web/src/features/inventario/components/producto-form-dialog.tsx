import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  useCajones,
  useCareers,
  useCategories,
  useCreateProducto,
  useLocations,
  useUpdateProducto,
  useUploadProductPhoto,
} from '@sgia/api-client';
import type {
  CreateProductoPayload,
  LocationEntity,
  Producto,
  UpdateProductoPayload,
} from '@sgia/types';
import { Barcode, Loader2, MapPin, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { FilePicker } from '@/components/ui/file-picker';
import { apiErrorToMessage } from '@/lib/api-error';
import { cn } from '@/lib/cn';
import { toast } from '@/lib/toast';
import {
  isUnitTracked,
  productoFormSchema,
  toNullableNumber,
  toNumber,
  type ProductoFormValues,
} from '../lib/producto-form-schema';
import { AREAS_INACAP } from './inventario-table';
import { OracleCategorySelect } from './oracle-category-select';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { FORM_CONTROL_BASE_CLASS, FORM_CONTROL_CLASS } from '@/components/ui/form-control';

type FormValues = ProductoFormValues;

const EMPTY_VALUES: FormValues = {
  mode: 'create',
  type: 'insumo',
  name: '',
  description: '',
  category_id: Number.NaN,
  career_id: null,
  master_code: '',
  oracle_category_id: null,
  codigo_activo: '',
  area: 'Informática',
  quantity: 1,
  stock_minimo: 5,
  auto_barcode: true,
  barcode: '',
  location_id: null,
  cajon_id: null,
  sala: '',
  cajon: '',
};

const inputClasses =
  FORM_CONTROL_CLASS;

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <span className="mt-1 block text-xs font-medium text-danger">{message}</span>;
}

function Label({
  htmlFor,
  children,
  required,
}: {
  htmlFor: string;
  children: string;
  required?: boolean;
}) {
  return (
    <label htmlFor={htmlFor} className={`mb-1 block ${FIELD_LABEL_CLASS}`}>
      {children}
      {required && <span className="ml-0.5 text-danger">*</span>}
    </label>
  );
}

function extractLocationId(prod: Producto | null): number | null {
  if (!prod) return null;
  if (typeof prod.location_id === 'number') return prod.location_id;
  if (typeof prod.location === 'number') return prod.location;
  if (typeof prod.location === 'object' && prod.location !== null && 'id' in prod.location) {
    return Number((prod.location as LocationEntity).id) || null;
  }
  if (typeof prod.ubicacion === 'object' && prod.ubicacion !== null && prod.ubicacion.id) {
    return prod.ubicacion.id;
  }
  return null;
}

export function ProductoFormDialog({
  open,
  onClose,
  producto,
}: {
  open: boolean;
  onClose: () => void;
  producto: Producto | null;
}) {
  const esEdicion = producto !== null;
  const createProducto = useCreateProducto();
  const updateProducto = useUpdateProducto();
  const uploadPhoto = useUploadProductPhoto();
  // Foto opcional (insumos, equipos y maquetas): se sube después de guardar el producto.
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [manualLocationMode, setManualLocationMode] = useState(false);

  const { data: locationsData } = useLocations({ per_page: 50 });
  const locations: LocationEntity[] = Array.isArray(locationsData?.data)
    ? locationsData.data.filter((l): l is LocationEntity => Boolean(l && typeof l === 'object'))
    : [];
  const categories = useCategories({ per_page: 100 }).data?.data ?? [];
  const careers = useCareers({ per_page: 100 }).data?.data ?? [];

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(productoFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  const selectedLocationId = watch('location_id');
  const selectedType = watch('type');
  const autoBarcode = watch('auto_barcode');
  const unitTracked = isUnitTracked(selectedType);
  // La cantidad de un equipo/maqueta existente se deriva de sus unidades (PATCH con quantity → 422).
  const quantityReadOnly = esEdicion && unitTracked;

  const { data: cajonesData } = useCajones(
    selectedLocationId
      ? { location_id: selectedLocationId, per_page: 50 }
      : undefined,
  );
  const cajones = Array.isArray(cajonesData?.data)
    ? cajonesData.data.filter((c) => Boolean(c && typeof c === 'object'))
    : [];

  useEffect(() => {
    if (open) {
      setPhoto(null);
      setPhotoError(null);
      if (producto) {
        const locId = extractLocationId(producto);
        const cajId =
          producto.cajon_id ??
          (typeof producto.cajon === 'object' && producto.cajon !== null ? producto.cajon.id : null);

        reset({
          mode: 'edit',
          type: producto.type ?? 'insumo',
          category_id: producto.category_id ?? Number.NaN,
          career_id: producto.career_id ?? null,
          master_code: producto.master_code ?? '',
          oracle_category_id: producto.oracle_category_id ?? null,
          codigo_activo: producto.codigo_activo ?? '',
          auto_barcode: false,
          name: producto.nombre || producto.name || '',
          description: producto.description || '',
          area: producto.area || producto.categoria || 'Informática',
          quantity: producto.stock ?? producto.quantity ?? 0,
          stock_minimo: producto.stockCritico ?? producto.stock_minimo ?? 5,
          barcode: producto.codigoBarras || producto.barcode || '',
          location_id: locId,
          cajon_id: cajId,
          sala: producto.ubicacion?.sala || '',
          cajon: producto.ubicacion?.cajon || '',
        });
        setManualLocationMode(!locId && !!producto.ubicacion?.sala);
      } else {
        reset(EMPTY_VALUES);
        setManualLocationMode(false);
      }
    }
  }, [open, producto, reset]);

  const handleSelectLocation = (locIdStr: string) => {
    if (locIdStr === 'manual') {
      setManualLocationMode(true);
      setValue('location_id', null);
      setValue('cajon_id', null);
      return;
    }

    setManualLocationMode(false);
    const id = Number(locIdStr) || null;
    setValue('location_id', id);
    setValue('cajon_id', null);

    const loc = locations.find((l) => l.id === id);
    if (loc) {
      setValue('sala', loc.nombre || loc.sala);
    }
  };

  const handleSelectCajon = (cajIdStr: string) => {
    const id = Number(cajIdStr) || null;
    setValue('cajon_id', id);
    const caj = cajones.find((c) => c.id === id);
    if (caj) {
      setValue('cajon', caj.codigo);
    }
  };

  const isPending = createProducto.isPending || updateProducto.isPending || uploadPhoto.isPending;

  const pickPhoto = (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('La foto debe ser jpg, png o webp.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('La foto no puede superar los 5 MB.');
      return;
    }
    setPhotoError(null);
    setPhoto(file);
  };

  /** El producto ya quedó guardado: si la foto falla, se avisa sin perder el resto. */
  const savePhoto = async (id: number) => {
    if (!photo) return;
    try {
      await uploadPhoto.mutateAsync({ id, file: photo });
    } catch (error) {
      toast.error(`El producto se guardó, pero la foto no: ${apiErrorToMessage(error)}`);
    }
  };

  const onSubmit = handleSubmit(
    async (values) => {
      try {
        if (esEdicion && producto) {
          const payload: UpdateProductoPayload = {
            type: values.type,
            category_id: values.category_id,
            career_id: values.career_id ?? undefined,
            // Opcionales: `null` los borra en el backend.
            master_code: values.master_code.trim().toUpperCase() || null,
            oracle_category_id: values.oracle_category_id,
            // En equipos y maquetas va en cada unidad.
            codigo_activo: isUnitTracked(values.type)
              ? null
              : values.codigo_activo.trim().toUpperCase() || null,
            name: values.name.trim(),
            description: values.description?.trim() || undefined,
            area: values.area || undefined,
            // equipo/maqueta: la cantidad es de solo lectura (insumo → equipo genera las
            // unidades desde los contadores actuales).
            ...(isUnitTracked(values.type) ? {} : { quantity: Number(values.quantity) }),
            stock_minimo: Number(values.stock_minimo),
            barcode: values.barcode?.trim() || undefined,
            location_id: values.location_id || undefined,
            cajon_id: values.cajon_id || undefined,
            sala: values.sala?.trim() || undefined,
            cajon: values.cajon?.trim() || undefined,
          };
          await updateProducto.mutateAsync({ id: producto.id, payload });
          await savePhoto(Number(producto.id));
          toast.success('Producto actualizado correctamente');
        } else {
          const payload: CreateProductoPayload = {
            type: values.type,
            category_id: values.category_id,
            career_id: values.career_id ?? undefined,
            master_code: values.master_code.trim().toUpperCase() || undefined,
            oracle_category_id: values.oracle_category_id ?? undefined,
            codigo_activo: isUnitTracked(values.type)
              ? undefined
              : values.codigo_activo.trim().toUpperCase() || undefined,
            name: values.name.trim(),
            description: values.description?.trim() || undefined,
            area: values.area || undefined,
            quantity: Number(values.quantity),
            stock_minimo: Number(values.stock_minimo),
            barcode: values.auto_barcode ? undefined : values.barcode?.trim() || undefined,
            location_id: values.location_id || undefined,
            cajon_id: values.cajon_id || undefined,
            sala: values.sala?.trim() || undefined,
            cajon: values.cajon?.trim() || undefined,
          };
          const created = await createProducto.mutateAsync(payload);
          await savePhoto(Number(created.id));
          toast.success('Producto dado de alta en inventario');
        }
        onClose();
      } catch (error) {
        toast.error(apiErrorToMessage(error));
      }
    },
    (formErrors) => {
      const first = Object.values(formErrors)[0];
      if (first?.message) {
        toast.error(String(first.message));
      }
    },
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      hasUnsavedChanges={isDirty}
      title={esEdicion ? 'Editar producto' : 'Nuevo producto en pañol'}
      description={
        esEdicion
          ? 'Actualiza los datos de stock, ubicación física o especificaciones técnicas del activo.'
          : 'Registra un nuevo activo o insumo para el control de inventario y préstamos.'
      }
      size="lg"
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4 text-zinc-900 dark:text-zinc-100" noValidate>
        {/* Fieldset: Identificación de hardware */}
        <fieldset className="flex flex-col gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40 p-3.5">
          <legend className="px-1 text-[13px] font-medium text-zinc-600 dark:text-zinc-400">
            Identificación de hardware
          </legend>

          <div>
            <Label htmlFor="prod-name" required>
              Nombre del producto
            </Label>
            <input
              id="prod-name"
              type="text"
              disabled={isPending}
              placeholder="Ej. Multímetro Digital True RMS Fluke 115"
              className={cn(inputClasses, 'font-sans text-xs')}
              {...register('name')}
            />
            <FieldError message={errors.name?.message} />
          </div>

          <div>
            <Label htmlFor="prod-desc">Descripción o especificación técnica</Label>
            <textarea
              id="prod-desc"
              rows={2}
              disabled={isPending}
              placeholder="Detalles sobre modelo, rango de medición, conectores incluidos…"
              className={`${FORM_CONTROL_BASE_CLASS} py-2`}
              {...register('description')}
            />
          </div>

          <div>
            <FilePicker
              id="prod-photo"
              kind="photo"
              label={esEdicion && producto?.has_photo ? 'Reemplazar foto (opcional)' : 'Foto (opcional)'}
              buttonText={photo ? 'Cambiar foto' : 'Elegir foto'}
              hint="Para reconocer el elemento · jpg, png o webp · máx. 5 MB"
              accept="image/jpeg,image/png,image/webp"
              file={photo}
              onClear={() => setPhoto(null)}
              disabled={isPending}
              invalid={Boolean(photoError)}
              onFiles={(files) => pickPhoto(files[0])}
            />
            <FieldError message={photoError ?? undefined} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="prod-type" required>
                Tipo
              </Label>
              <select id="prod-type" disabled={isPending} className={inputClasses} {...register('type')}>
                <option value="insumo">Insumo</option>
                <option value="equipo">Equipo</option>
                <option value="maqueta">Maqueta</option>
              </select>
            </div>

            <div>
              <Label htmlFor="prod-category" required>
                Categoría
              </Label>
              <select
                id="prod-category"
                disabled={isPending}
                aria-invalid={Boolean(errors.category_id) || undefined}
                className={cn(inputClasses, 'font-sans')}
                {...register('category_id', { setValueAs: toNumber })}
              >
                <option value="">Selecciona…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <FieldError message={errors.category_id?.message} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="prod-career" required={unitTracked}>
                Carrera
              </Label>
              <select
                id="prod-career"
                disabled={isPending}
                aria-invalid={Boolean(errors.career_id) || undefined}
                className={cn(inputClasses, 'font-sans')}
                {...register('career_id', { setValueAs: toNullableNumber })}
              >
                <option value="">{unitTracked ? 'Selecciona…' : 'Sin carrera'}</option>
                {careers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code ? `${c.code} · ${c.name}` : c.name}
                  </option>
                ))}
              </select>
              <FieldError message={errors.career_id?.message} />
            </div>

            <div>
              <Label htmlFor="prod-area">Área académica / especialidad</Label>
              <select id="prod-area" disabled={isPending} className={inputClasses} {...register('area')}>
                {AREAS_INACAP.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="prod-barcode">Código de barra / Code128</Label>
                {!esEdicion && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = !autoBarcode;
                      setValue('auto_barcode', next);
                      if (next) setValue('barcode', '');
                    }}
                    className="mb-1 flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    <Sparkles aria-hidden="true" className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
                    <span>{autoBarcode ? 'Manual' : 'Autogenerar'}</span>
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="prod-barcode"
                  type="text"
                  disabled={isPending || autoBarcode}
                  placeholder={autoBarcode ? 'SGIA-XXXXXXXX (Automático)' : 'Ej. 7801234567890'}
                  className={cn(inputClasses, autoBarcode && 'opacity-60 text-zinc-400')}
                  {...register('barcode')}
                />
                <Barcode aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              </div>
              <FieldError message={errors.barcode?.message} />
            </div>
          </div>
        </fieldset>

        {!unitTracked && (
          <div>
            <Label htmlFor="prod-codigo-activo">Código de activo (opcional)</Label>
            <input
              id="prod-codigo-activo"
              type="text"
              maxLength={30}
              disabled={isPending}
              aria-invalid={Boolean(errors.codigo_activo) || undefined}
              className={inputClasses}
              {...register('codigo_activo')}
            />
            <FieldError message={errors.codigo_activo?.message} />
          </div>
        )}

        {/* Fieldset: Maestro de artículos de Oracle (opcional) */}
        <fieldset className="flex flex-col gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40 p-3.5">
          <legend className="px-1 text-[13px] font-medium text-zinc-600 dark:text-zinc-400">
            Maestro Oracle (opcional)
          </legend>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="prod-master-code">Código maestro</Label>
              <input
                id="prod-master-code"
                type="text"
                maxLength={30}
                disabled={isPending}
                placeholder="Ej. OF33075"
                aria-invalid={Boolean(errors.master_code) || undefined}
                className={cn(inputClasses, '')}
                {...register('master_code')}
              />
              <FieldError message={errors.master_code?.message} />
            </div>

            <div>
              <Label htmlFor="prod-oracle-category">Descripción de categoría</Label>
              <OracleCategorySelect
                id="prod-oracle-category"
                value={watch('oracle_category_id')}
                onChange={(id) => setValue('oracle_category_id', id, { shouldDirty: true })}
                disabled={isPending}
                className="font-sans"
              />
            </div>
          </div>
        </fieldset>

        {/* Fieldset: Parámetros de Stock */}
        <fieldset className="flex flex-col gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40 p-3.5">
          <legend className="px-1 text-[13px] font-medium text-zinc-600 dark:text-zinc-400">
            Parámetros de stock y alertas
          </legend>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="prod-quantity" required={!quantityReadOnly}>
                {unitTracked && !esEdicion ? 'Unidades a crear' : 'Cantidad en stock'}
              </Label>
              <input
                id="prod-quantity"
                type="number"
                min={0}
                disabled={isPending}
                readOnly={quantityReadOnly}
                className={cn(inputClasses, quantityReadOnly && 'opacity-60')}
                {...register('quantity', { setValueAs: toNumber })}
              />
              {quantityReadOnly ? (
                <span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400">
                  Se calcula desde las unidades del equipo.
                </span>
              ) : (
                unitTracked && (
                  <span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400">
                    Cada unidad recibe su código; requiere carrera y cajón.
                  </span>
                )
              )}
              <FieldError message={errors.quantity?.message} />
            </div>

            <div>
              <Label htmlFor="prod-stock-min" required>
                Stock mínimo (umbral crítico)
              </Label>
              <input
                id="prod-stock-min"
                type="number"
                min={0}
                disabled={isPending}
                className={inputClasses}
                {...register('stock_minimo', { setValueAs: toNumber })}
              />
              <FieldError message={errors.stock_minimo?.message} />
            </div>
          </div>
        </fieldset>

        {/* Fieldset: Ubicación en pañol */}
        <fieldset className="flex flex-col gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40 p-3.5">
          <legend className="px-1 text-[13px] font-medium text-zinc-600 dark:text-zinc-400 flex items-center gap-1">
            <MapPin aria-hidden="true" className="h-3 w-3 text-zinc-400" />
            <span>Ubicación en pañol</span>
          </legend>

          {manualLocationMode ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="prod-sala">Sala o almacén</Label>
                <input
                  id="prod-sala"
                  type="text"
                  disabled={isPending}
                  placeholder="Ej. pañol central"
                  className={inputClasses}
                  {...register('sala')}
                />
              </div>
              <div>
                <Label htmlFor="prod-cajon">Cajón o gaveta</Label>
                <input
                  id="prod-cajon"
                  type="text"
                  disabled={isPending}
                  placeholder="Ej. cajón 05"
                  className={inputClasses}
                  {...register('cajon')}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="prod-loc-select">Sala / ubicación</Label>
                <select
                  id="prod-loc-select"
                  disabled={isPending}
                  value={selectedLocationId ?? ''}
                  onChange={(e) => handleSelectLocation(e.target.value)}
                  className={inputClasses}
                >
                  <option value="">Selecciona sala…</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.nombre || loc.sala}
                    </option>
                  ))}
                  <option value="manual">Otro (ingreso manual)…</option>
                </select>
              </div>

              <div>
                <Label htmlFor="prod-cajon-select">Cajón / gaveta</Label>
                <select
                  id="prod-cajon-select"
                  disabled={isPending || !selectedLocationId}
                  value={watch('cajon_id') ?? ''}
                  onChange={(e) => handleSelectCajon(e.target.value)}
                  className={inputClasses}
                >
                  <option value="">
                    {selectedLocationId ? 'Selecciona gaveta…' : 'Primero selecciona sala'}
                  </option>
                  {cajones.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.codigo}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
          <FieldError message={errors.cajon_id?.message} />
        </fieldset>

        <DialogFooter>
          <DialogCloseButton disabled={isPending}>Cancelar</DialogCloseButton>
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            {esEdicion ? 'Guardar cambios' : 'Dar de alta'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
