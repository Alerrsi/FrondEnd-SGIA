import { useSystemSettings } from '@sgia/api-client';

/** Horario de atención del pañol, solo informativo (HU-11). */
export function AttentionHours() {
  const { data } = useSystemSettings();
  if (!data) return null;

  return (
    <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
      Atención del pañol: lunes a viernes de {data.weekday_open} a {data.weekday_close}; sábado de {data.saturday_open} a {data.saturday_close}.
    </p>
  );
}
