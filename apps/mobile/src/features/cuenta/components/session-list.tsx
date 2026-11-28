import { useRevokeOtherTokens, useTokens } from '@sgia/api-client';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Section } from '@/components/ui/section';
import { StateMessage } from '@/components/ui/state-message';
import { formatIsoDate } from '@/lib/dates';
import { requestErrorMessage } from '@/lib/request-error';
import { spacing } from '@/theme';

const DEVICE_LABELS: Record<string, string> = { mobile: 'Aplicación móvil', web: 'Navegador web' };

// Con muchas sesiones la lista empujaría «Cerrar sesión» fuera de la vista.
const VISIBLE = 3;

export function SessionList() {
  const sessions = useTokens();
  const revoke = useRevokeOtherTokens();
  const list = sessions.data ?? [];

  return (
    <Section title="Sesiones abiertas">
      {sessions.isLoading ? (
        <StateMessage kind="loading" />
      ) : sessions.isError ? (
        <StateMessage
          kind="error"
          title="No se pudieron cargar las sesiones."
          actionLabel="Reintentar"
          onAction={() => void sessions.refetch()}
        />
      ) : (
        list.slice(0, VISIBLE).map((session) => {
          const name = session.device_name ?? session.name;
          const used = session.last_used_at ?? session.created_at;
          return (
            <View key={session.id} style={styles.item}>
              <ThemedText variant="body">{DEVICE_LABELS[name] ?? name}</ThemedText>
              {used && <ThemedText variant="secondary">Último uso: {formatIsoDate(used.slice(0, 10))}</ThemedText>}
            </View>
          );
        })
      )}
      {list.length > VISIBLE && <ThemedText variant="secondary">Y {list.length - VISIBLE} sesiones más.</ThemedText>}
      {revoke.isError && (
        <ThemedText variant="secondary" tone="danger" accessibilityRole="alert">
          {requestErrorMessage(revoke.error)}
        </ThemedText>
      )}
      {list.length > 1 && (
        <Button title="Cerrar las demás sesiones" variant="secondary" size="sm" onPress={() => revoke.mutate()} loading={revoke.isPending} />
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  item: { gap: spacing.xxs },
});
