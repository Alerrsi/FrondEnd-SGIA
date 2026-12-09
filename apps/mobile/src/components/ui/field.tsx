import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { spacing } from '@/theme';

interface FieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  /** Icono pequeño antes de la etiqueta (login, como el web). */
  icon?: ReactNode;
  children: ReactNode;
}

/** Etiqueta de 13 px, control, ayuda y error en `danger` (como `FIELD_LABEL_CLASS` del web). */
export function Field({ label, required = false, hint, error, icon, children }: FieldProps) {
  return (
    <View style={styles.field}>
      <View style={styles.label}>
        {icon}
        <ThemedText variant="label" tone="inkMuted">
          {label}
          {required ? ' *' : ''}
        </ThemedText>
      </View>
      {children}
      {error ? (
        <ThemedText variant="secondary" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </ThemedText>
      ) : hint ? (
        <ThemedText variant="secondary">{hint}</ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs + 2 },
  label: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
});
