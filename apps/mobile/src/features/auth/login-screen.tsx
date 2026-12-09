import { useState } from 'react';
import { AlertCircle, Lock, Mail } from 'lucide-react-native';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiRequestError, apiErrorToMessage } from '@sgia/api-client';
import { Controller, useForm } from 'react-hook-form';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { PasswordField } from '@/components/ui/password-field';
import { TextField } from '@/components/ui/text-field';
import { useTheme } from '@/hooks/use-theme';
import { radius, spacing } from '@/theme';
import inacapLogo from '@/assets/images/inacap-logo.png';
import { OfflineNote } from '@/features/conexion/offline-note';
import { useOnline } from '@/features/conexion/use-online';
import { useAuth } from './auth-context';

interface LoginFormValues {
  email: string;
  password: string;
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.status === 401 || error.status === 422) return 'Correo o contraseña incorrectos.';
    if (error.status === 429) return 'Demasiados intentos. Espera un minuto.';
    if (error.status === 403) return error.body?.message ?? 'Tu cuenta no tiene acceso.';
    return apiErrorToMessage(error);
  }
  // Errores propios (p. ej. «Acceso restringido…» de auth-context); el resto, de red o internos, sin detalle.
  return error instanceof Error && error.constructor === Error ? error.message : 'No se pudo conectar con el servidor.';
}

export function LoginScreen() {
  const online = useOnline();
  const theme = useTheme();
  const { login } = useAuth();
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setAuthError(null);
    try {
      await login(email.trim(), password);
    } catch (error) {
      setAuthError(errorMessage(error));
    }
  });

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]}>
      <KeyboardAvoidingView
        style={styles.safeArea}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Marca como en el login web en pantallas chicas (sin la foto de la sede) */}
          <View style={styles.brand}>
            <Image source={inacapLogo} style={styles.logo} accessibilityLabel="INACAP" />
            <View style={styles.brandText}>
              <ThemedText variant="title">SGIA</ThemedText>
              <ThemedText variant="secondary">Sistema de Gestión de Inventario y Activos</ThemedText>
            </View>
          </View>

          <View style={styles.heading}>
            <ThemedText variant="hero" accessibilityRole="header">
              Iniciar sesión
            </ThemedText>
            <ThemedText variant="subtitle">Ingresa con tu correo institucional.</ThemedText>
          </View>

          {authError && (
            <View style={[styles.alert, { backgroundColor: theme.dangerBg, borderColor: theme.danger }]}>
              <AlertCircle size={16} color={theme.danger} aria-hidden />
              <ThemedText variant="secondary" tone="danger" accessibilityRole="alert" style={styles.alertText}>
                {authError}
              </ThemedText>
            </View>
          )}

          <View style={styles.form}>
            <Field
              label="Correo institucional"
              icon={<Mail size={14} color={theme.inkMuted} aria-hidden />}
              error={errors.email?.message}
            >
              <Controller
                control={control}
                name="email"
                rules={{
                  validate: (value) => {
                    const trimmed = value.trim();
                    if (!trimmed) return 'Ingresa tu correo.';
                    return EMAIL_PATTERN.test(trimmed) || 'Formato de correo inválido (ejemplo: nombre@inacap.cl).';
                  },
                }}
                render={({ field }) => (
                  <TextField
                    {...field}
                    onChangeText={field.onChange}
                    invalid={Boolean(errors.email)}
                    editable={!isSubmitting}
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                    textContentType="emailAddress"
                    placeholder="nombre@inacap.cl"
                    accessibilityLabel="Correo institucional"
                  />
                )}
              />
            </Field>

            <Field
              label="Contraseña"
              icon={<Lock size={14} color={theme.inkMuted} aria-hidden />}
              error={errors.password?.message}
            >
              <Controller
                control={control}
                name="password"
                rules={{ required: 'Ingresa tu contraseña.' }}
                render={({ field }) => (
                  <PasswordField
                    {...field}
                    onChangeText={field.onChange}
                    invalid={Boolean(errors.password)}
                    editable={!isSubmitting}
                    autoComplete="current-password"
                    textContentType="password"
                    placeholder="••••••••"
                    onSubmitEditing={() => void onSubmit()}
                    accessibilityLabel="Contraseña"
                  />
                )}
              />
            </Field>

            <Button
              title={isSubmitting ? 'Iniciando sesión…' : 'Acceder'}
              onPress={() => void onSubmit()}
              loading={isSubmitting}
              disabled={!online}
              style={styles.submit}
            />
            <OfflineNote action="entrar" />
          </View>

          <ThemedText variant="secondary" style={[styles.note, { borderTopColor: theme.line }]}>
            ¿Olvidaste tu contraseña? Contacta al administrador del sistema para restablecerla.
          </ThemedText>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xxl + spacing.sm },
  logo: { width: 40, height: 40 },
  brandText: { flex: 1, gap: spacing.xxs },
  heading: { gap: spacing.sm, marginBottom: spacing.xxl },
  alert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  alertText: { flex: 1 },
  form: { gap: spacing.xl - spacing.xs },
  submit: { marginTop: spacing.sm },
  note: { marginTop: spacing.xl, paddingTop: spacing.lg, borderTopWidth: 1 },
});
