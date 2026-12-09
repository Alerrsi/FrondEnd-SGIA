import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { radius, spacing, TOUCH } from '@/theme';

interface SegmentedFieldProps<T extends string | number> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Selector segmentado: todas las opciones a la vista (son tres), la elegida con borde de tinta. */
export function SegmentedField<T extends string | number>({ label, options, value, onChange }: SegmentedFieldProps<T>) {
  const theme = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.choice}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.option,
              {
                borderColor: selected ? theme.ink : theme.line,
                backgroundColor: selected ? theme.surfaceAlt : pressed ? theme.surfaceAlt : theme.surface,
              },
            ]}
          >
            <ThemedText variant={selected ? 'bodyMedium' : 'body'} tone={selected ? 'ink' : 'inkMuted'}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  choice: { flexDirection: 'row', gap: spacing.sm },
  option: {
    flex: 1,
    minHeight: TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
});
