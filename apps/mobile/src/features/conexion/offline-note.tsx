import { ThemedText } from '@/components/themed-text';
import { useOnline } from './use-online';

/** Va bajo un botón de envío deshabilitado sin red: dice por qué no se puede enviar. */
export function OfflineNote({ action = 'enviar' }: { action?: string }) {
  if (useOnline()) return null;
  return (
    <ThemedText variant="secondary" tone="warn" accessibilityLiveRegion="polite">
      Sin conexión. Podrás {action} cuando vuelva la señal.
    </ThemedText>
  );
}
