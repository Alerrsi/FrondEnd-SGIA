import { ROLE_LABELS } from '@sgia/types';
import { LogOut } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Section } from '@/components/ui/section';
import { SheetHeader } from '@/components/ui/sheet-header';
import { useAuth } from '@/features/auth/auth-context';
import { PasswordForm } from '@/features/cuenta/components/password-form';
import { SessionList } from '@/features/cuenta/components/session-list';
import { useTheme } from '@/hooks/use-theme';
import { MAX_CONTENT_WIDTH, spacing } from '@/theme';

export function AccountSheet({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const { user, logout } = useAuth();
  const [leaving, setLeaving] = useState(false);

  const signOut = async () => {
    setLeaving(true);
    // `logout` limpia la sesión local aunque el servidor no responda.
    await logout().catch(() => undefined);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <SheetHeader title="Mi cuenta" onClose={onClose} />
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {user && (
            <Section title={user.nombre}>
              <ThemedText variant="body">{user.email}</ThemedText>
              <ThemedText variant="secondary">{ROLE_LABELS[user.rol]}</ThemedText>
              <ThemedText variant="secondary">Para cambiar tu nombre o correo, pídelo al administrador.</ThemedText>
            </Section>
          )}
          <PasswordForm />
          <SessionList />
          <Button
            title="Cerrar sesión"
            variant="secondary"
            loading={leaving}
            onPress={() => void signOut()}
            icon={(color) => <LogOut size={16} color={color} aria-hidden />}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    gap: spacing.lg,
    padding: spacing.lg,
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
});
