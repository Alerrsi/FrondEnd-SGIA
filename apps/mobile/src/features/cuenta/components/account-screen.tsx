import { ROLE_LABELS } from '@sgia/types';
import { LogOut } from 'lucide-react-native';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Section } from '@/components/ui/section';
import { useAuth } from '@/features/auth/auth-context';
import { DisplaySettings } from '@/features/cuenta/components/display-settings';
import { PasswordForm } from '@/features/cuenta/components/password-form';
import { SessionList } from '@/features/cuenta/components/session-list';

/** Pestaña «Cuenta» del docente y del director. «Cerrar sesión» va arriba, visible sin desplazar. */
export function AccountScreen() {
  const { user, logout } = useAuth();
  const [leaving, setLeaving] = useState(false);

  const signOut = async () => {
    setLeaving(true);
    // `logout` limpia la sesión local aunque el servidor no responda.
    await logout().catch(() => undefined);
  };

  if (!user) return null;

  return (
    <Screen>
      <ScreenHeader title="Mi cuenta" description="Tus datos, visualización, contraseña y sesiones." />
      <Section title={user.nombre}>
        <ThemedText variant="body">{user.email}</ThemedText>
        <ThemedText variant="secondary">{ROLE_LABELS[user.rol]}</ThemedText>
        <ThemedText variant="secondary">Para cambiar tu nombre o correo, pídelo al administrador.</ThemedText>
        <Button
          title="Cerrar sesión"
          variant="secondary"
          loading={leaving}
          onPress={() => void signOut()}
          icon={(color) => <LogOut size={16} color={color} aria-hidden />}
        />
      </Section>
      <DisplaySettings />
      <PasswordForm />
      <SessionList />
    </Screen>
  );
}
