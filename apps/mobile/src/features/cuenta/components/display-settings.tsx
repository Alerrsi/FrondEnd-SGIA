import { StyleSheet, Switch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Field } from '@/components/ui/field';
import { Section } from '@/components/ui/section';
import { SegmentedField } from '@/components/ui/segmented-field';
import { TEXT_SCALES, useDisplayPrefs, type ThemeMode } from '@/features/ajustes/display-prefs';
import { useTheme } from '@/hooks/use-theme';
import { spacing, TOUCH } from '@/theme';

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
];

/** «Visualización» en Mi cuenta: tema, tamaño de texto y animaciones. Se guardan en este dispositivo. */
export function DisplaySettings() {
  const { themeMode, textScale, reduceMotion, update } = useDisplayPrefs();
  const theme = useTheme();

  return (
    <Section title="Visualización" description="Se guarda en este dispositivo.">
      <Field label="Tema">
        <SegmentedField label="Tema" options={THEME_OPTIONS} value={themeMode} onChange={(value) => update({ themeMode: value })} />
      </Field>
      <Field label="Tamaño de texto">
        <SegmentedField
          label="Tamaño de texto"
          options={TEXT_SCALES.map((scale) => ({ value: scale.value, label: scale.label }))}
          value={textScale}
          onChange={(value) => update({ textScale: value })}
        />
      </Field>
      <View style={styles.switchRow}>
        <View style={styles.switchText}>
          <ThemedText variant="bodyMedium">Reducir animaciones</ThemedText>
          <ThemedText variant="secondary">Quita el saludo animado y los desplazamientos del menú.</ThemedText>
        </View>
        <Switch
          accessibilityLabel="Reducir animaciones"
          value={reduceMotion}
          onValueChange={(value) => update({ reduceMotion: value })}
          trackColor={{ false: theme.line, true: theme.accent }}
          thumbColor={theme.surface}
        />
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: TOUCH },
  switchText: { flex: 1, gap: spacing.xxs },
});
