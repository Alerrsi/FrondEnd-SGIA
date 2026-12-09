import { useEffect } from 'react';
import { PasswordInput } from '@/components/ui/password-input';
import { useForm } from 'react-hook-form';
import {
  useCareers,
  useCreateUsuario,
  useRoles,
  useStorerooms,
  useUpdateUsuario,
} from '@sgia/api-client';
import {
  ROLES,
  ROLE_LABELS,
  type CreateUsuarioPayload,
  type RoleCode,
  type UpdateUsuarioPayload,
  type UsuarioSinPassword,
} from '@sgia/types';
import { Loader2, Lock, Shield, User } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';
import { normalizeStoredRun, validateRun } from '../lib/run';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { FORM_CONTROL_CLASS } from '@/components/ui/form-control';

interface FormValues {
  run: string;
  nombre: string;
  email: string;
  rol: RoleCode;
  area: string;
  password: string;
  storeroom_id: string;
  career_ids: number[];
}

const inputClasses =
  FORM_CONTROL_CLASS;

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <span className="mt-1 block text-xs text-danger font-medium">{message}</span>;
}

function Label({ htmlFor, children }: { htmlFor: string; children: string }) {
  return (
    <label
      htmlFor={htmlFor}
      className={`mb-1 block ${FIELD_LABEL_CLASS}`}
    >
      {children}
    </label>
  );
}

export function UsuarioFormDialog({
  open,
  onClose,
  usuario,
}: {
  open: boolean;
  onClose: () => void;
  usuario: UsuarioSinPassword | null;
}) {
  const esEdicion = usuario !== null;
  const createUsuario = useCreateUsuario();
  const updateUsuario = useUpdateUsuario();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    defaultValues: {
      run: '',
      nombre: '',
      email: '',
      rol: 'AD-01',
      area: '',
      password: '',
      storeroom_id: '',
      career_ids: [],
    },
  });

  const { data: roles } = useRoles();
  const { data: storerooms } = useStorerooms({ per_page: 100 });
  const { data: careers } = useCareers({ per_page: 100 });
  const roleOptions = roles?.length
    ? roles.map((r) => ({ code: r.code, label: ROLE_LABELS[r.code] ?? r.name }))
    : ROLES.map((code) => ({ code, label: ROLE_LABELS[code] }));

  useEffect(() => {
    if (open) {
      reset({
        run: usuario?.run ?? '',
        nombre: usuario?.nombre ?? usuario?.name ?? '',
        email: usuario?.email ?? '',
        rol: usuario?.rol ?? usuario?.role ?? 'AD-01',
        area: usuario?.area ?? '',
        password: '',
        storeroom_id:
          usuario?.storeroom_id === null || usuario?.storeroom_id === undefined
            ? ''
            : String(usuario.storeroom_id),
        career_ids: (usuario?.careers ?? []).map((c) => c.id),
      });
    }
  }, [open, usuario, reset]);

  const isPending = createUsuario.isPending || updateUsuario.isPending;
  const careerIds = watch('career_ids') ?? [];
  const isWarehouse = watch('rol') === 'PAN-01';
  const toggleCareer = (id: number, checked: boolean) =>
    setValue('career_ids', checked ? [...careerIds, id] : careerIds.filter((c) => c !== id), {
      shouldDirty: true,
    });

  /** Reenvía el id del pañol con su tipo original; vacío = sin pañol (`null`). */
  const resolveStoreroom = (value: string) =>
    value === '' ? null : (storerooms?.data.find((st) => String(st.id) === value)?.id ?? value);

  const onSubmit = handleSubmit(
    async (values) => {
      try {
        if (esEdicion && usuario) {
          const updatePayload: UpdateUsuarioPayload = {
            nombre: values.nombre.trim(),
            name: values.nombre.trim(),
            email: values.email.trim(),
            rol: values.rol,
            role: values.rol,
            area: values.area.trim() || null,
            storeroom_id: resolveStoreroom(values.storeroom_id),
            career_ids: values.career_ids,
          };
          if (values.password && values.password.trim()) {
            updatePayload.password = values.password;
            updatePayload.password_confirmation = values.password;
          }
          await updateUsuario.mutateAsync({
            id: usuario.id,
            payload: updatePayload,
          });
          toast.success('Usuario actualizado correctamente');
        } else {
          const payload: CreateUsuarioPayload = {
            run: normalizeStoredRun(values.run.trim()),
            nombre: values.nombre.trim(),
            name: values.nombre.trim(),
            email: values.email.trim(),
            rol: values.rol,
            role: values.rol,
            area: values.area.trim() || undefined,
            storeroom_id: resolveStoreroom(values.storeroom_id),
            career_ids: values.career_ids,
            password: values.password,
            password_confirmation: values.password,
          };
          await createUsuario.mutateAsync(payload);
          toast.success('Usuario creado correctamente');
        }
        onClose();
      } catch (error) {
        toast.error(apiErrorToMessage(error));
      }
    },
    (formErrors) => {
      const firstError = Object.values(formErrors)[0];
      if (firstError?.message) {
        toast.error(String(firstError.message));
      }
    },
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      hasUnsavedChanges={isDirty}
      title={esEdicion ? 'Editar usuario' : 'Nuevo usuario'}
      description={
        esEdicion
          ? 'Actualiza los datos del usuario. El RUN no se puede modificar.'
          : 'Crea una cuenta de acceso para el panel web o la app móvil.'
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4 text-zinc-900 dark:text-zinc-100" noValidate>
        {/* Fieldset: Identificación Personal */}
        <fieldset className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 space-y-3">
          <legend className="px-1 text-[13px] font-medium text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1.5">
            <User aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
            Identificación de usuario
          </legend>

          <div>
            <Label htmlFor="usuario-run">RUN</Label>
            <input
              id="usuario-run"
              type="text"
              inputMode="text"
              autoComplete="off"
              disabled={isPending || esEdicion}
              placeholder="12.345.678-9"
              className={inputClasses}
              {...register('run', {
                validate: (value) => {
                  if (esEdicion) return true;
                  const trimmed = (value ?? '').trim();
                  if (!trimmed) return 'El RUN es obligatorio';
                  return validateRun(trimmed) || 'Ingresa un RUN chileno válido, ej. 12.345.678-9';
                },
              })}
            />
            <FieldError message={errors.run?.message} />
            {esEdicion && (
              <span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400">
                El RUN se mantiene como identificación única del usuario.
              </span>
            )}
          </div>

          <div>
            <Label htmlFor="usuario-nombre">Nombre completo</Label>
            <input
              id="usuario-nombre"
              type="text"
              autoComplete="name"
              disabled={isPending}
              placeholder="Nombre Apellido"
              className={inputClasses}
              {...register('nombre', {
                required: 'El nombre es obligatorio',
                validate: (value) => {
                  const trimmed = (value ?? '').trim();
                  if (!trimmed) return 'El nombre es obligatorio';
                  if (trimmed.length < 2) return 'El nombre debe tener al menos 2 caracteres';
                  return true;
                },
              })}
            />
            <FieldError message={errors.nombre?.message} />
          </div>

          <div>
            <Label htmlFor="usuario-email">Correo institucional</Label>
            <input
              id="usuario-email"
              type="email"
              autoComplete="email"
              disabled={isPending}
              placeholder="usuario@inacap.cl"
              className={inputClasses}
              {...register('email', {
                required: 'El correo electrónico es obligatorio',
                validate: (value) => {
                  const trimmed = (value ?? '').trim();
                  if (!trimmed) return 'El correo electrónico es obligatorio';
                  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
                    return 'Formato de correo inválido (ejemplo: usuario@inacap.cl)';
                  }
                  return true;
                },
              })}
            />
            <FieldError message={errors.email?.message} />
          </div>
        </fieldset>

        {/* Fieldset: Rol y Dependencia */}
        <fieldset className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 space-y-3">
          <legend className="px-1 text-[13px] font-medium text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1.5">
            <Shield aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
            Rol y dependencia institucional
          </legend>

          <div>
            <Label htmlFor="usuario-rol">Rol</Label>
            <select
              id="usuario-rol"
              disabled={isPending}
              className={inputClasses}
              {...register('rol', { required: 'Selecciona un rol' })}
            >
              {roleOptions.map((rol) => (
                <option key={rol.code} value={rol.code}>
                  {rol.label}
                </option>
              ))}
            </select>
            <FieldError message={errors.rol?.message} />
          </div>

          <div>
            <Label htmlFor="usuario-area">Área o departamento (opcional)</Label>
            <input
              id="usuario-area"
              type="text"
              disabled={isPending}
              placeholder="Informática, telecomunicaciones, etc."
              className={inputClasses}
              {...register('area')}
            />
            <FieldError message={errors.area?.message} />
          </div>

          <div>
            <Label htmlFor="usuario-storeroom">{isWarehouse ? 'Pañol' : 'Pañol por defecto'}</Label>
            <select
              id="usuario-storeroom"
              disabled={isPending}
              className={inputClasses}
              aria-invalid={!!errors.storeroom_id}
              {...register('storeroom_id', {
                // El pañolero ve y opera solo su pañol (y las salas).
                validate: (value, form) => form.rol !== 'PAN-01' || value !== '' || 'Asigna el pañol del pañolero',
              })}
            >
              <option value="">{isWarehouse ? 'Selecciona el pañol…' : 'Sin pañol'}</option>
              {(storerooms?.data ?? []).map((st) => (
                <option key={String(st.id)} value={String(st.id)}>
                  {st.name} ({st.code})
                </option>
              ))}
            </select>
            {isWarehouse && <p className="mt-1 text-xs text-zinc-500">Solo verá el inventario de este pañol y el de las salas.</p>}
            <FieldError message={errors.storeroom_id?.message} />
          </div>

          <div>
            <span className="mb-1 block text-[13px] font-medium text-zinc-600 dark:text-zinc-300">
              Carreras asignadas
            </span>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {(careers?.data ?? []).map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    disabled={isPending}
                    checked={careerIds.includes(c.id)}
                    onChange={(e) => toggleCareer(c.id, e.target.checked)}
                  />
                  <span>
                    {c.code ? `${c.code} · ` : ''}
                    {c.name}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </fieldset>

        {/* Fieldset: Credenciales */}
        <fieldset className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 space-y-3">
          <legend className="px-1 text-[13px] font-medium text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1.5">
            <Lock aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
            Credenciales de acceso
          </legend>

          {esEdicion ? (
            <div>
              <Label htmlFor="usuario-password">Nueva contraseña (opcional)</Label>
              <PasswordInput
                id="usuario-password"
                autoComplete="new-password"
                disabled={isPending}
                placeholder="Dejar en blanco para mantener la actual"
                className={inputClasses}
                {...register('password', {
                  validate: (value) => {
                    if (!value) return true;
                    if (value.length < 8) return 'La nueva contraseña debe tener al menos 8 caracteres';
                    return true;
                  },
                })}
              />
              <FieldError message={errors.password?.message} />
            </div>
          ) : (
            <div>
              <Label htmlFor="usuario-password">Contraseña inicial</Label>
              <PasswordInput
                id="usuario-password"
                autoComplete="new-password"
                disabled={isPending}
                placeholder="Mínimo 8 caracteres"
                className={inputClasses}
                {...register('password', {
                  required: 'La contraseña es obligatoria',
                  minLength: { value: 8, message: 'La contraseña debe tener al menos 8 caracteres' },
                })}
              />
              <FieldError message={errors.password?.message} />
            </div>
          )}
        </fieldset>

        <DialogFooter>
          <DialogCloseButton disabled={isPending}>Cancelar</DialogCloseButton>
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            {esEdicion ? 'Guardar cambios' : 'Crear usuario'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
