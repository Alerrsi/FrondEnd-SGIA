import { zodResolver } from '@hookform/resolvers/zod';
import { useChangePassword } from '@sgia/api-client';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Section } from '@/components/ui/section';
import { TextField } from '@/components/ui/text-field';
import { passwordSchema, type PasswordFormValues } from '@/features/cuenta/lib/password-schema';
import { requestErrorMessage } from '@/lib/request-error';

const FIELDS = [
  { name: 'current_password', label: 'Contraseña actual', hint: undefined },
  { name: 'password', label: 'Contraseña nueva', hint: 'Mínimo 8 caracteres, con letras y números.' },
  { name: 'password_confirmation', label: 'Repite la contraseña nueva', hint: undefined },
] as const;

const EMPTY: PasswordFormValues = { current_password: '', password: '', password_confirmation: '' };

export function PasswordForm() {
  const change = useChangePassword();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordFormValues>({ resolver: zodResolver(passwordSchema), defaultValues: EMPTY });

  const onSubmit = handleSubmit(async (values) => {
    setResult(null);
    try {
      await change.mutateAsync(values);
      reset(EMPTY);
      setResult({ ok: true, message: 'Contraseña actualizada. Se cerraron tus demás sesiones.' });
    } catch (error) {
      setResult({ ok: false, message: requestErrorMessage(error) });
    }
  });

  return (
    <Section title="Cambiar contraseña">
      {FIELDS.map(({ name, label, hint }) => (
        <Field key={name} label={label} hint={hint} error={errors[name]?.message}>
          <Controller
            control={control}
            name={name}
            render={({ field }) => (
              <TextField
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                invalid={Boolean(errors[name])}
                editable={!change.isPending}
                secureTextEntry
                autoCapitalize="none"
                autoComplete={name === 'current_password' ? 'current-password' : 'new-password'}
                accessibilityLabel={label}
              />
            )}
          />
        </Field>
      ))}
      {result && (
        <ThemedText variant="secondary" tone={result.ok ? 'ink' : 'danger'} accessibilityRole="alert">
          {result.message}
        </ThemedText>
      )}
      <Button title="Guardar contraseña" onPress={() => void onSubmit()} loading={change.isPending} />
    </Section>
  );
}
