import { z } from 'zod';

/** Espejo de `ChangePasswordRequest` del backend; la contraseña actual la comprueba el servidor. */
export const passwordSchema = z
  .object({
    current_password: z.string().min(1, 'Ingresa tu contraseña actual.'),
    password: z
      .string()
      .min(8, 'Debe tener al menos 8 caracteres.')
      .regex(/\p{L}/u, 'Debe incluir letras.')
      .regex(/\p{N}/u, 'Debe incluir números.'),
    password_confirmation: z.string().min(1, 'Repite la contraseña nueva.'),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ['password_confirmation'],
    message: 'Las contraseñas no coinciden.',
  })
  .refine((v) => v.password !== v.current_password, {
    path: ['password'],
    message: 'Debe ser distinta de la actual.',
  });

export type PasswordFormValues = z.infer<typeof passwordSchema>;
