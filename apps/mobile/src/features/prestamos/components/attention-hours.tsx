import { useSystemSettings } from '@sgia/api-client';

import { ThemedText } from '@/components/themed-text';

/** Horario de atención del pañol, solo informativo (HU-11). */
export function AttentionHours() {
  const { data } = useSystemSettings();
  if (!data) return null;

  return (
    <ThemedText variant="secondary">
      Atención del pañol: lunes a viernes de {data.weekday_open} a {data.weekday_close}; sábado de {data.saturday_open} a {data.saturday_close}.
    </ThemedText>
  );
}
