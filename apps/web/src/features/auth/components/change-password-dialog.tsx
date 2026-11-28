import { useEffect } from 'react';
import { PasswordInput } from '@/components/ui/password-input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useChangePassword } from '@sgia/api-client';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { FORM_CONTROL_CLASS } from '@/components/ui/form-control';

const schema = z
  .object({
    current_password: z.string().min(1, 'Ingresa tu contraseña actual.'),
    password: z
      .string()
      .min(8, 'Mínimo 8 caracteres.')
      .regex(/[A-Za-z]/, 'Debe incluir letras.')
      .regex(/\d/, 'Debe incluir números.'),
    password_confirmation: z.string(),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ['password_confirmation'],
    message: 'La confirmación no coincide.',
  });

type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = { current_password: '', password: '', password_confirmation: '' };

const inputClasses =
  FORM_CONTROL_CLASS;

const FIELDS: Array<{ name: keyof FormValues; label: string; autoComplete: string }> = [
  { name: 'current_password', label: 'Contraseña actual', autoComplete: 'current-password' },
  { name: 'password', label: 'Contraseña nueva', autoComplete: 'new-password' },
  { name: 'password_confirmation', label: 'Confirmar contraseña nueva', autoComplete: 'new-password' },
];

export function ChangePasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const changePassword = useChangePassword();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  useEffect(() => {
    if (open) reset(EMPTY);
  }, [open, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await changePassword.mutateAsync(values);
      toast.success('Contraseña actualizada. Se cerraron tus otras sesiones.');
      onClose();
    } catch (error) {
      const message = apiErrorToMessage(error);
      setError('current_password', { message });
      toast.error(message);
    }
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      hasUnsavedChanges={isDirty}
      title="Cambiar contraseña"
      description="Mínimo 8 caracteres con letras y números. Se cerrarán tus sesiones en otros dispositivos."
      size="sm"
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4 text-zinc-900 dark:text-zinc-100" noValidate>
        {FIELDS.map(({ name, label, autoComplete }) => (
          <div key={name}>
            <label
              htmlFor={`pw-${name}`}
              className={`mb-1 block ${FIELD_LABEL_CLASS}`}
            >
              {label}
            </label>
            <PasswordInput
              id={`pw-${name}`}
              autoComplete={autoComplete}
              disabled={changePassword.isPending}
              aria-invalid={Boolean(errors[name])}
              className={inputClasses}
              {...register(name)}
            />
            {errors[name]?.message && (
              <span className="mt-1 block text-xs font-medium text-danger" role="alert">
                {errors[name]?.message}
              </span>
            )}
          </div>
        ))}

        <DialogFooter>
          <DialogCloseButton disabled={changePassword.isPending}>Cancelar</DialogCloseButton>
          <Button type="submit" size="sm" disabled={changePassword.isPending}>
            {changePassword.isPending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            Cambiar contraseña
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
