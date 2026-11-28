import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { FILTER_CONTROL_CLASS } from '@/components/ui/form-control';

import { IMPORT_FIELDS, type ImportMapping } from './import-mapping';
import { applyMapping, loadMappings, saveMapping } from './saved-mappings';

interface MappingStepProps {
  headers: string[];
  sample: string[];
  mapping: ImportMapping;
  onChange: (mapping: ImportMapping) => void;
}

/** Cruce de columnas del archivo con los campos del sistema. */
export function MappingStep({ headers, sample, mapping, onChange }: MappingStepProps) {
  const [saved, setSaved] = useState(loadMappings);
  const [name, setName] = useState('');

  const setColumn = (key: string, value: string) => {
    const columns = { ...mapping.columns };
    if (value === '') delete columns[key];
    else columns[key] = Number(value);
    onChange({ ...mapping, columns });
  };

  return (
    <div className="flex flex-col gap-3">
      {saved.length > 0 && (
        <label className="flex flex-col gap-1">
          <span className={FIELD_LABEL_CLASS}>Usar un cruce guardado</span>
          <select
            className={`${FILTER_CONTROL_CLASS} max-w-xs`}
            value=""
            onChange={(e) => {
              const found = saved.find((m) => m.name === e.target.value);
              if (found) onChange(applyMapping(found, headers));
            }}
          >
            <option value="">Selecciona…</option>
            {saved.map((m) => (
              <option key={m.name}>{m.name}</option>
            ))}
          </select>
        </label>
      )}

      <div className="flex flex-col gap-2">
        {IMPORT_FIELDS.map((field) => {
          const column = mapping.columns[field.key];
          return (
            <div key={field.key} className="grid items-center gap-1 sm:grid-cols-[1fr_1fr_1fr] sm:gap-2">
              <span className="text-[13px] text-zinc-800 dark:text-zinc-200">
                {field.label}
                {field.required ? ' *' : ''}
              </span>
              <select
                aria-label={`Columna para ${field.label}`}
                className={FILTER_CONTROL_CLASS}
                value={column ?? ''}
                onChange={(e) => setColumn(field.key, e.target.value)}
              >
                <option value="">Sin columna</option>
                {headers.map((header, index) => (
                  <option key={index} value={index}>
                    {header || `Columna ${index + 1}`}
                  </option>
                ))}
              </select>
              {column !== undefined ? (
                <span className="truncate text-[13px] text-zinc-500">Ej.: {sample[column] || '(vacío)'}</span>
              ) : field.fixed ? (
                <input
                  aria-label={`Valor fijo para ${field.label}`}
                  placeholder="Valor para todas las filas"
                  className={FILTER_CONTROL_CLASS}
                  value={mapping.fixed[field.key] ?? ''}
                  onChange={(e) => onChange({ ...mapping, fixed: { ...mapping.fixed, [field.key]: e.target.value } })}
                />
              ) : (
                <span />
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          aria-label="Nombre del cruce"
          placeholder="Nombre para guardar este cruce"
          className={`${FILTER_CONTROL_CLASS} max-w-xs`}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!name.trim()}
          onClick={() => {
            setSaved(saveMapping(name.trim(), headers, mapping));
            setName('');
          }}
        >
          Guardar cruce
        </Button>
      </div>
    </div>
  );
}
