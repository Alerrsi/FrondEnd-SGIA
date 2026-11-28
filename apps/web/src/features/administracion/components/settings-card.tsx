import { useSaveSystemSettings, useSystemSettings } from '@sgia/api-client';
import type { SystemSettings } from '@sgia/types';
import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { FILTER_CONTROL_CLASS } from '@/components/ui/form-control';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';

const FIELDS: { key: keyof SystemSettings; label: string; type: 'number' | 'time' }[] = [
  { key: 'stock_warning_margin', label: 'Unidades sobre el mínimo para advertir', type: 'number' },
  { key: 'weekday_open', label: 'Lunes a viernes: abre', type: 'time' },
  { key: 'weekday_close', label: 'Lunes a viernes: cierra', type: 'time' },
  { key: 'saturday_open', label: 'Sábado: abre', type: 'time' },
  { key: 'saturday_close', label: 'Sábado: cierra', type: 'time' },
];

/** Parámetros configurables por el administrador. */
export function SettingsCard() {
  const { data, isError } = useSystemSettings();
  const save = useSaveSystemSettings();
  // Solo guarda lo cambiado; el resto sale de lo que hay en el servidor.
  const [edits, setEdits] = useState<Partial<SystemSettings>>({});

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!data) return;
    try {
      await save.mutateAsync({ ...data, ...edits });
      setEdits({});
      toast.success('Parámetros guardados.');
    } catch (error) {
      toast.error(apiErrorToMessage(error));
    }
  };

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-sm font-medium">Parámetros</h2>
      <p className="mb-3 text-[13px] text-zinc-500 dark:text-zinc-400">
        El margen cambia las alertas de stock. El horario solo se muestra a quienes piden préstamos.
      </p>
      {isError && <p className="text-[13px] text-danger">No se pudieron cargar los parámetros.</p>}
      {data && (
        <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
          {FIELDS.map(({ key, label, type }) => (
            <label key={key} className="flex flex-col gap-1 text-[13px]">
              {label}
              <input
                type={type}
                min={type === 'number' ? 0 : undefined}
                required
                className={`${FILTER_CONTROL_CLASS} w-40`}
                value={edits[key] ?? data[key]}
                onChange={(e) => setEdits({ ...edits, [key]: type === 'number' ? Number(e.target.value) : e.target.value })}
              />
            </label>
          ))}
          <Button type="submit" size="sm" disabled={save.isPending || Object.keys(edits).length === 0}>
            Guardar parámetros
          </Button>
        </form>
      )}
    </section>
  );
}
