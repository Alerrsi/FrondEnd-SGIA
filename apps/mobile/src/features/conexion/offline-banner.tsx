import { WifiOff } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { radius, spacing } from '@/theme';
import { useOnline } from './use-online';

/** Aviso fijo arriba mientras no hay internet: no tapa la pantalla ni bloquea toques. */
export function OfflineBanner() {
  const theme = useTheme();
  const online = useOnline();
  const { top } = useSafeAreaInsets();
  if (online) return null;

  return (
    <View pointerEvents="none" style={[styles.wrap, { top: top + spacing.xs }]}>
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[styles.pill, { backgroundColor: theme.warnBg, borderColor: theme.warn }]}
      >
        <WifiOff size={14} color={theme.warn} aria-hidden />
        <ThemedText variant="caption" tone="warn">
          Sin conexión a internet — Reintentando…
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 999 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.full,
  },
});
